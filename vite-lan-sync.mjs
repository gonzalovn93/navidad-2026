import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const STATE_FILE = '.local-plan-state.json';

function getLanUrls(port) {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, list] of Object.entries(interfaces)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family !== 'IPv4' || info.internal) continue;
      const lower = name.toLowerCase();
      const isVirtual =
        lower.includes('vethernet') ||
        lower.includes('wsl') ||
        lower.includes('docker') ||
        lower.includes('vmware') ||
        lower.includes('virtual') ||
        lower.includes('tailscale');
      const isWifi =
        lower.includes('wi-fi') ||
        lower.includes('wifi') ||
        lower.includes('wlan');
      const score =
        (isWifi ? 3 : 1) +
        (isVirtual ? -10 : 0) +
        (info.address.startsWith('192.168.') ? 2 : 0);
      candidates.push({ url: `http://${info.address}:${port}`, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return [...new Set(candidates.map((c) => c.url))];
}

function readPersistedState(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return { revision: 0, state: null, tombstones: {} };
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.state) {
      return {
        revision: Number(parsed.revision) || 1,
        state: parsed.state,
        tombstones:
          parsed.tombstones && typeof parsed.tombstones === 'object'
            ? parsed.tombstones
            : {},
      };
    }
  } catch {
    // Try rolling backup if main file got interrupted mid-write
    try {
      const bakPath = `${filePath}.bak`;
      if (fs.existsSync(bakPath)) {
        const parsed = JSON.parse(fs.readFileSync(bakPath, 'utf8'));
        if (parsed && parsed.state) {
          return {
            revision: Number(parsed.revision) || 1,
            state: parsed.state,
            tombstones: parsed.tombstones || {},
          };
        }
      }
    } catch {
      // Ignore
    }
  }
  return { revision: 0, state: null, tombstones: {} };
}

function writePersistedState(filePath, payload) {
  const json = JSON.stringify(payload, null, 2);
  const tmpPath = `${filePath}.tmp`;
  const bakPath = `${filePath}.bak`;
  try {
    if (fs.existsSync(filePath)) {
      try {
        fs.copyFileSync(filePath, bakPath);
      } catch {
        // Ignore backup copy lock
      }
    }
    fs.writeFileSync(tmpPath, json, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    try {
      fs.writeFileSync(filePath, json, 'utf8');
    } catch {
      // Ignore transient lock
    }
  }
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

/**
 * Append-safe LWW-Element-Set CRDT merge on the server.
 * An item is ONLY ever deleted if explicitly recorded in `tombstones`!
 * Stale/reconnecting/out-of-order clients can NEVER drop another device's items.
 */
function mergeListServerCRDT(serverArr, incomingArr, tombstones) {
  const map = new Map();
  for (const item of Array.isArray(serverArr) ? serverArr : []) {
    if (!item?.id) continue;
    const deletedAt = tombstones[item.id];
    if (deletedAt && deletedAt >= (item.updatedAt || 0)) continue;
    map.set(item.id, item);
  }
  for (const item of Array.isArray(incomingArr) ? incomingArr : []) {
    if (!item?.id) continue;
    const deletedAt = tombstones[item.id];
    if (deletedAt && deletedAt >= (item.updatedAt || 0)) continue;

    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      const existingTs = Number(existing.updatedAt) || 0;
      const incomingTs = Number(item.updatedAt) || 0;
      if (incomingTs > existingTs) {
        map.set(item.id, item);
      } else if (incomingTs === existingTs) {
        // Equal/legacy timestamp: keep whichever isn't sample or has newer content
        if (existing.isSample && !item.isSample) {
          map.set(item.id, item);
        } else if (
          JSON.stringify(item).length > JSON.stringify(existing).length
        ) {
          map.set(item.id, item);
        }
      }
    }
  }
  return Array.from(map.values());
}

function mergeServerStatesCRDT(serverState, incomingState, tombstones, isFullReplace = false) {
  if (!serverState || isFullReplace) {
    return incomingState;
  }

  // 1. Awards (per-slot LWW)
  const mergedAwards = { ...(serverState.recap?.awards || {}) };
  for (const [k, incVal] of Object.entries(incomingState.recap?.awards || {})) {
    const srvVal = mergedAwards[k];
    if (!srvVal) {
      mergedAwards[k] = incVal;
    } else {
      const srvTs = Number(srvVal.updatedAt) || 0;
      const incTs = Number(incVal?.updatedAt) || 0;
      if (incTs > srvTs || (incTs === srvTs && srvVal.isSample && !incVal?.isSample)) {
        mergedAwards[k] = incVal;
      }
    }
  }

  // 2. Reflections (per-field LWW)
  const srvRefl = serverState.recap?.reflections || {
    grateful: '',
    learned: '',
    leaveBehind: '',
  };
  const incRefl = incomingState.recap?.reflections || srvRefl;
  const pickRefl = (field, tsField) => {
    const st = Number(srvRefl[tsField]) || 0;
    const it = Number(incRefl[tsField]) || 0;
    if (it > st) return { val: incRefl[field] ?? '', ts: it };
    if (st > it) return { val: srvRefl[field] ?? '', ts: st };
    if (srvRefl.isSample && !incRefl.isSample) {
      return { val: incRefl[field] ?? '', ts: it };
    }
    const sv = srvRefl[field] ?? '';
    const iv = incRefl[field] ?? '';
    return iv.length > sv.length ? { val: iv, ts: it } : { val: sv, ts: st };
  };
  const rg = pickRefl('grateful', 'gratefulUpdatedAt');
  const rl = pickRefl('learned', 'learnedUpdatedAt');
  const rlb = pickRefl('leaveBehind', 'leaveBehindUpdatedAt');

  // 3. Month anchors (per-month LWW)
  const mergedAnchors = { ...(serverState.monthAnchors || {}) };
  for (const [m, incA] of Object.entries(incomingState.monthAnchors || {})) {
    const srvA = mergedAnchors[m];
    if (!srvA) {
      mergedAnchors[m] = incA;
    } else {
      const st = Number(srvA.updatedAt) || 0;
      const it = Number(incA?.updatedAt) || 0;
      if (it > st || (it === st && srvA.isSample && !incA?.isSample)) {
        mergedAnchors[m] = incA;
      }
    }
  }

  // 4. Ruleta decks (prefer incoming if incoming is strictly newer timestamp)
  const srvUpdatedMs = Date.parse(serverState.updatedAt || '') || 0;
  const incUpdatedMs = Date.parse(incomingState.updatedAt || '') || 0;
  const mergedDecks =
    incUpdatedMs >= srvUpdatedMs
      ? { ...(serverState.ruletaDecks || {}), ...(incomingState.ruletaDecks || {}) }
      : { ...(incomingState.ruletaDecks || {}), ...(serverState.ruletaDecks || {}) };

  // 5. Trivia records (union locks & answers per question, unless reset)
  const mergedRecords = { ...(serverState.triviaSession?.records || {}) };
  const incRecords = incomingState.triviaSession?.records || {};
  const isReset =
    incUpdatedMs > srvUpdatedMs &&
    Object.keys(incRecords).length === 0 &&
    incomingState.triviaSession?.currentIndex === 0 &&
    incomingState.triviaSession?.finished === false &&
    Object.keys(mergedRecords).length > 0 &&
    Boolean(incomingState._triviaReset);

  const finalRecords = isReset ? {} : mergedRecords;
  if (!isReset) {
    for (const [qId, incRec] of Object.entries(incRecords)) {
      const srvRec = finalRecords[qId];
      if (!srvRec) {
        finalRecords[qId] = incRec;
      } else {
        finalRecords[qId] = {
          ...srvRec,
          ...incRec,
          gonzaAnswer: incRec.gonzaAnswer || srvRec.gonzaAnswer,
          anitaAnswer: incRec.anitaAnswer || srvRec.anitaAnswer,
          gonzaLocked: Boolean(incRec.gonzaLocked || srvRec.gonzaLocked),
          anitaLocked: Boolean(incRec.anitaLocked || srvRec.anitaLocked),
          revealed: Boolean(incRec.revealed || srvRec.revealed),
          outcome: incRec.outcome ?? srvRec.outcome,
        };
      }
    }
  }

  const isDefaultPair = (names) =>
    !Array.isArray(names) || (names[0] === 'Nico' && names[1] === 'Sofi');
  const mergedCoupleNames = !isDefaultPair(incomingState.coupleNames)
    ? incomingState.coupleNames
    : !isDefaultPair(serverState.coupleNames)
      ? serverState.coupleNames
      : incomingState.coupleNames || serverState.coupleNames;

  return {
    updatedAt:
      incUpdatedMs >= srvUpdatedMs
        ? incomingState.updatedAt
        : serverState.updatedAt,
    coupleNames: mergedCoupleNames,
    recap: {
      awards: mergedAwards,
      moments: mergeListServerCRDT(
        serverState.recap?.moments,
        incomingState.recap?.moments,
        tombstones
      ),
      reflections: {
        grateful: rg.val,
        gratefulUpdatedAt: rg.ts || undefined,
        learned: rl.val,
        learnedUpdatedAt: rl.ts || undefined,
        leaveBehind: rlb.val,
        leaveBehindUpdatedAt: rlb.ts || undefined,
        isSample: Boolean(srvRefl.isSample && incRefl.isSample),
      },
    },
    goals: mergeListServerCRDT(serverState.goals, incomingState.goals, tombstones),
    trips: mergeListServerCRDT(serverState.trips, incomingState.trips, tombstones),
    monthAnchors: mergedAnchors,
    wishes: mergeListServerCRDT(serverState.wishes, incomingState.wishes, tombstones),
    ruletaDecks: mergedDecks,
    triviaQuestions: mergeListServerCRDT(
      serverState.triviaQuestions,
      incomingState.triviaQuestions,
      tombstones
    ),
    triviaSession: {
      ...(incUpdatedMs >= srvUpdatedMs
        ? incomingState.triviaSession
        : serverState.triviaSession),
      records: finalRecords,
    },
  };
}

export function lanSyncPlugin() {
  return {
    name: 'vite-lan-sync',
    apply: 'serve',
    configureServer(server) {
      const stateFilePath = path.resolve(
        process.cwd(),
        process.env.PLAN_STATE_FILE || STATE_FILE
      );
      let { revision, state: sharedState, tombstones } =
        readPersistedState(stateFilePath);

      /** @type {Map<string, import('node:http').ServerResponse>} */
      const clients = new Map();

      const sendEvent = (res, eventName, data) => {
        try {
          res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
        } catch {
          // Broken pipe cleaned up on close
        }
      };

      const broadcast = (eventName, data, excludeClientId = null) => {
        for (const [id, res] of clients.entries()) {
          if (excludeClientId && id === excludeClientId) continue;
          sendEvent(res, eventName, data);
        }
      };

      const getActivePort = () => {
        const addr = server.httpServer?.address();
        if (addr && typeof addr === 'object' && addr.port) {
          return addr.port;
        }
        return server.config.server.port || 5173;
      };

      server.httpServer?.once('listening', () => {
        const port = getActivePort();
        const urls = getLanUrls(port);
        if (urls.length > 0 && server.config.server.host) {
          console.log(
            `\n  📶 Wi-Fi Sync activo → Abrir en otro dispositivo: ${urls[0]}\n`
          );
        }
      });

      server.middlewares.use(async (req, res, next) => {
        const urlObj = new URL(req.url || '/', 'http://localhost');
        const pathname = urlObj.pathname;

        if (!pathname.startsWith('/api/sync/')) {
          return next();
        }

        if (pathname === '/api/sync/info' && req.method === 'GET') {
          const port = getActivePort();
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(
            JSON.stringify({
              enabled: true,
              urls: getLanUrls(port),
              clients: clients.size,
              revision,
            })
          );
          return;
        }

        if (pathname === '/api/sync/state' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify({ revision, state: sharedState, tombstones }));
          return;
        }

        if (pathname === '/api/sync/state' && req.method === 'PUT') {
          try {
            const body = await readJsonBody(req);
            if (
              !body ||
              typeof body !== 'object' ||
              !body.state ||
              typeof body.state !== 'object'
            ) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ error: 'Estado inválido' }));
              return;
            }
            const senderId =
              typeof body.clientId === 'string' ? body.clientId : null;
            const isFullReplace = Boolean(body.replaceAll);

            if (isFullReplace) {
              tombstones = {};
            } else if (body.tombstones && typeof body.tombstones === 'object') {
              for (const [id, ts] of Object.entries(body.tombstones)) {
                const numTs = Number(ts) || Date.now();
                if (!tombstones[id] || numTs > tombstones[id]) {
                  tombstones[id] = numTs;
                }
              }
            }

            // ALWAYS CRDT-merge on the server (never blindly drop non-tombstoned items!)
            const nextState = mergeServerStatesCRDT(
              sharedState,
              body.state,
              tombstones,
              isFullReplace
            );

            revision += 1;
            sharedState = nextState;
            writePersistedState(stateFilePath, {
              revision,
              updatedAt: new Date().toISOString(),
              tombstones,
              state: sharedState,
            });

            broadcast(
              'state',
              { revision, senderId, state: sharedState, tombstones },
              senderId
            );

            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                ok: true,
                revision,
                tombstones,
                state: sharedState,
              })
            );
          } catch {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'No se pudo procesar el JSON' }));
          }
          return;
        }

        if (pathname === '/api/sync/events' && req.method === 'GET') {
          const clientId =
            urlObj.searchParams.get('clientId') ||
            `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
          });

          clients.set(clientId, res);
          sendEvent(res, 'connected', { revision, clients: clients.size });
          broadcast('clients', { clients: clients.size }, clientId);

          const heartbeat = setInterval(() => {
            try {
              res.write(': ping\n\n');
            } catch {
              clearInterval(heartbeat);
            }
          }, 25000);

          req.on('close', () => {
            clearInterval(heartbeat);
            clients.delete(clientId);
            broadcast('clients', { clients: clients.size });
          });
          return;
        }

        res.statusCode = 404;
        res.end('Not Found');
      });
    },
  };
}
