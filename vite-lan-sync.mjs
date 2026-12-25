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
      return { revision: 0, state: null };
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.state) {
      return {
        revision: Number(parsed.revision) || 1,
        state: parsed.state,
      };
    }
  } catch {
    // Ignore corrupted local sync file
  }
  return { revision: 0, state: null };
}

function writePersistedState(filePath, payload) {
  const json = JSON.stringify(payload, null, 2);
  const tmpPath = `${filePath}.tmp`;
  try {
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

function mergeListByDiff(serverArr, incomingArr, modifiedSet, deletedSet) {
  const safeServer = Array.isArray(serverArr) ? serverArr : [];
  const safeIncoming = Array.isArray(incomingArr) ? incomingArr : [];
  const hasDiffInfo = modifiedSet !== null;

  const map = new Map();
  for (const item of safeServer) {
    if (item && item.id && !deletedSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  for (const item of safeIncoming) {
    if (!item || !item.id) continue;
    if (!map.has(item.id) || !hasDiffInfo || modifiedSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

/**
 * 3-way field-level concurrent merge when two devices edit simultaneously.
 * Only fields/items actually modified by the incoming client overwrite server
 * values, preserving concurrent edits made by the other partner on any page.
 */
function mergeConcurrentStates(serverState, incomingState, diff) {
  if (!serverState) return incomingState;

  const deletedSet = new Set(Array.isArray(diff?.deletedIds) ? diff.deletedIds : []);
  const modifiedItemSet = Array.isArray(diff?.modifiedItemIds)
    ? new Set(diff.modifiedItemIds)
    : null;
  const modifiedAwards = Array.isArray(diff?.modifiedAwards)
    ? new Set(diff.modifiedAwards)
    : null;
  const modifiedReflections = Array.isArray(diff?.modifiedReflections)
    ? new Set(diff.modifiedReflections)
    : null;
  const modifiedAnchorMonths = Array.isArray(diff?.modifiedAnchorMonths)
    ? new Set(diff.modifiedAnchorMonths)
    : null;
  const modifiedDecks = Array.isArray(diff?.modifiedDecks)
    ? new Set(diff.modifiedDecks)
    : null;

  // 1. Awards (per award slot)
  const mergedAwards = { ...(serverState.recap?.awards || {}) };
  for (const [k, v] of Object.entries(incomingState.recap?.awards || {})) {
    if (!modifiedAwards || modifiedAwards.has(k)) {
      mergedAwards[k] = v;
    }
  }

  // 2. Reflections (per prompt field)
  const mergedReflections = { ...(serverState.recap?.reflections || {}) };
  for (const field of ['grateful', 'learned', 'leaveBehind', 'isSample']) {
    if (
      incomingState.recap?.reflections &&
      (!modifiedReflections || modifiedReflections.has(field))
    ) {
      mergedReflections[field] = incomingState.recap.reflections[field];
    }
  }

  // 3. Month anchors (per month 0..11)
  const mergedAnchors = { ...(serverState.monthAnchors || {}) };
  for (const [m, v] of Object.entries(incomingState.monthAnchors || {})) {
    if (!modifiedAnchorMonths || modifiedAnchorMonths.has(String(m))) {
      mergedAnchors[m] = v;
    }
  }

  // 4. Ruleta decks (per deck key)
  const mergedDecks = { ...(serverState.ruletaDecks || {}) };
  for (const [k, v] of Object.entries(incomingState.ruletaDecks || {})) {
    if (!modifiedDecks || modifiedDecks.has(k)) {
      mergedDecks[k] = v;
    }
  }

  // 5. Trivia records (per question, preserving both partners' locks)
  const mergedRecords = {
    ...(serverState.triviaSession?.records || {}),
  };
  const incomingRecords = incomingState.triviaSession?.records || {};
  for (const [qId, incRec] of Object.entries(incomingRecords)) {
    const srvRec = mergedRecords[qId];
    if (!srvRec) {
      mergedRecords[qId] = incRec;
    } else {
      mergedRecords[qId] = {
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

  return {
    ...serverState,
    ...incomingState,
    recap: {
      awards: mergedAwards,
      moments: mergeListByDiff(
        serverState.recap?.moments,
        incomingState.recap?.moments,
        modifiedItemSet,
        deletedSet
      ),
      reflections: mergedReflections,
    },
    goals: mergeListByDiff(
      serverState.goals,
      incomingState.goals,
      modifiedItemSet,
      deletedSet
    ),
    trips: mergeListByDiff(
      serverState.trips,
      incomingState.trips,
      modifiedItemSet,
      deletedSet
    ),
    monthAnchors: mergedAnchors,
    wishes: mergeListByDiff(
      serverState.wishes,
      incomingState.wishes,
      modifiedItemSet,
      deletedSet
    ),
    ruletaDecks: mergedDecks,
    triviaQuestions: mergeListByDiff(
      serverState.triviaQuestions,
      incomingState.triviaQuestions,
      modifiedItemSet,
      deletedSet
    ),
    triviaSession: {
      ...(serverState.triviaSession || {}),
      ...(incomingState.triviaSession || {}),
      records: mergedRecords,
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
      let { revision, state: sharedState } = readPersistedState(stateFilePath);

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
          res.end(JSON.stringify({ revision, state: sharedState }));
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
            const baseRevision =
              typeof body.baseRevision === 'number'
                ? body.baseRevision
                : revision;
            const isConcurrent = sharedState !== null && baseRevision < revision;

            const nextState = isConcurrent
              ? mergeConcurrentStates(sharedState, body.state, body.diff || { deletedIds: body.deletedIds })
              : body.state;

            revision += 1;
            sharedState = nextState;
            writePersistedState(stateFilePath, {
              revision,
              updatedAt: new Date().toISOString(),
              state: sharedState,
            });

            broadcast(
              'state',
              { revision, senderId, state: sharedState },
              senderId
            );

            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                ok: true,
                revision,
                merged: isConcurrent,
                state: isConcurrent ? sharedState : undefined,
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
