import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { GamesView } from './components/GamesView';
import { Goals2027View } from './components/Goals2027View';
import { PrintableKeepsake } from './components/PrintableKeepsake';
import { Recap2026View } from './components/Recap2026View';
import { Trips2027View } from './components/Trips2027View';
import { VaultModal } from './components/VaultModal';
import { WelcomeEnvelope } from './components/WelcomeEnvelope';
import { WishesJarView } from './components/WishesJarView';
import {
  clearSampleData,
  createDefaultPlanState,
  formatCoupleLabel,
  hasCustomCoupleNames,
  hasSampleData,
  INITIAL_TOMBSTONES,
  LAN_STORAGE_KEY,
  TEMPLATE_STORAGE_KEY,
  VAULT_STORAGE_KEY,
} from './data/defaultData';
import { holidayAudio } from './engine/holidayAudio';
import { SnowCanvasEngine } from './engine/snowCanvas';
import { AmbienteSettings, NavTab, PlanState } from './types/plan';
import { extractSharedPlan, mergeStatesCRDT } from './utils/crdtMerge';
import { parseBackupJson } from './utils/exportMarkdown';
import {
  mergeSharedPlan,
  SharedPlanData,
  useLanSync,
} from './utils/lanSync';

export type ViewMode = 'read' | 'edit';

const NAV_TABS: Array<{
  key: NavTab;
  step: number;
  emoji: string;
  label: string;
}> = [
  { key: 'recap', step: 1, emoji: '✨', label: 'Recap 2026' },
  { key: 'goals', step: 2, emoji: '🎯', label: 'Metas 2027' },
  { key: 'trips', step: 3, emoji: '✈️', label: 'Viajes 2027' },
  { key: 'wishes', step: 4, emoji: '🌟', label: 'Deseos' },
  { key: 'games', step: 5, emoji: '🎡', label: 'Ruleta & Trivia' },
];

const FOGATA_QUOTES = [
  '2026 en retrospectiva. 2027 por delante.',
  'Un momento tranquilo para planificar el año juntos.',
  'Lo mejor del año que cierra y todo lo que viene.',
];

function isSecretVaultHash(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hash.trim().toLowerCase();
  return h === '#nuestro' || h === '#vault';
}

function isTemplatePreviewQuery(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('template') === '1';
}

function clearUrlHash() {
  if (typeof window === 'undefined') return;
  if (window.location.hash) {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`
    );
  }
}

function loadInitialSession(): {
  state: PlanState;
  unlocked: boolean;
  storageBaseKey: string;
} {
  const preview = isTemplatePreviewQuery();
  const isLanBuild =
    typeof __LAN_SYNC_AVAILABLE__ !== 'undefined' &&
    Boolean(__LAN_SYNC_AVAILABLE__) &&
    !preview;

  try {
    if (!preview && !isLanBuild) {
      const vaultRaw = window.localStorage.getItem(VAULT_STORAGE_KEY);
      if (vaultRaw) {
        const parsed = parseBackupJson(vaultRaw);
        return {
          state: { ...parsed, envelopeOpened: true },
          unlocked: true,
          storageBaseKey: VAULT_STORAGE_KEY,
        };
      }
    }

    const baseKey = preview
      ? `${TEMPLATE_STORAGE_KEY}-preview`
      : isLanBuild
        ? LAN_STORAGE_KEY
        : TEMPLATE_STORAGE_KEY;
    const raw = window.localStorage.getItem(baseKey);
    if (raw) {
      return {
        state: parseBackupJson(raw),
        unlocked: false,
        storageBaseKey: baseKey,
      };
    }
    return {
      state: createDefaultPlanState(),
      unlocked: false,
      storageBaseKey: baseKey,
    };
  } catch {
    return {
      state: createDefaultPlanState(),
      unlocked: false,
      storageBaseKey: TEMPLATE_STORAGE_KEY,
    };
  }
}

export default function App() {
  const [initialSession] = useState(loadInitialSession);
  const [state, setState] = useState<PlanState>(initialSession.state);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(
    initialSession.unlocked
  );
  const [vaultModalOpen, setVaultModalOpen] = useState<boolean>(() =>
    isSecretVaultHash() && !initialSession.unlocked
  );
  const [activeTab, setActiveTab] = useState<NavTab>('recap');
  const [viewMode, setViewMode] = useState<ViewMode>('read');
  const [exportOpen, setExportOpen] = useState(false);
  const [reopeningEnvelope, setReopeningEnvelope] = useState(false);
  const [hideBudgetInPrint, setHideBudgetInPrint] = useState(true);
  const [ambienteOpen, setAmbienteOpen] = useState(false);
  const [wifiOpen, setWifiOpen] = useState(false);
  const [wifiCopied, setWifiCopied] = useState(false);
  const [sampleNotice, setSampleNotice] = useState<string | null>(null);
  const [clockText, setClockText] = useState('');

  const stateRef = useRef<PlanState>(state);
  stateRef.current = state;

  const reopeningRef = useRef<boolean>(reopeningEnvelope);
  reopeningRef.current = reopeningEnvelope;

  const snowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const snowEngineRef = useRef<SnowCanvasEngine | null>(null);

  const handleRemotePlan = useCallback((remote: SharedPlanData) => {
    setState((prev) => {
      const remoteHasRealItems =
        (remote.goals ?? []).some((g) => !g.isSample) ||
        (remote.trips ?? []).some((t) => !t.isSample) ||
        (remote.recap?.moments ?? []).some((m) => !m.isSample);
      const base = remoteHasRealItems ? clearSampleData(prev) : prev;
      const merged = mergeSharedPlan(base, remote);
      const next: PlanState =
        remoteHasRealItems && !reopeningRef.current
          ? { ...merged, envelopeOpened: true }
          : merged;
      stateRef.current = next;
      return next;
    });
  }, []);

  const lanSync = useLanSync(stateRef, handleRemotePlan);

  const showSampleBanner = useMemo(() => hasSampleData(state), [state]);
  const isEditMode = viewMode === 'edit';
  const coupleDisplayLabel = formatCoupleLabel(state.coupleNames);

  // Secret #nuestro URL hash listener (invisible to regular visitors)
  useEffect(() => {
    if (isSecretVaultHash() && initialSession.unlocked) {
      clearUrlHash();
    }
    const onHashChange = () => {
      if (isSecretVaultHash()) {
        if (isVaultUnlocked) {
          clearUrlHash();
        } else {
          setVaultModalOpen(true);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [initialSession.unlocked, isVaultUnlocked]);

  // Sync browser tab title
  useEffect(() => {
    document.title = hasCustomCoupleNames(state.coupleNames)
      ? `Recap 2026 · Plan 2027 (${coupleDisplayLabel})`
      : 'Recap 2026 · Plan 2027';
  }, [state.coupleNames, coupleDisplayLabel]);

  // Automatic localStorage persistence
  useEffect(() => {
    try {
      const toStore: PlanState = {
        ...state,
        ambiente: {
          ...state.ambiente,
          fogataMode: false,
        },
      };
      const activeKey = isVaultUnlocked
        ? VAULT_STORAGE_KEY
        : initialSession.storageBaseKey;
      window.localStorage.setItem(activeKey, JSON.stringify(toStore));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state, isVaultUnlocked, initialSession.storageBaseKey]);

  // Keyboard shortcut Ctrl/Cmd + E to toggle Reading / Editing mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        setViewMode((prev) => (prev === 'read' ? 'edit' : 'read'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Snow + Bokeh + Fogata Canvas Engine
  useEffect(() => {
    const canvas = snowCanvasRef.current;
    if (!canvas) return;
    const engine = new SnowCanvasEngine(canvas, {
      enabled: state.ambiente.snowEnabled,
      fogataMode: state.ambiente.fogataMode,
    });
    snowEngineRef.current = engine;
    return () => {
      engine.destroy();
      snowEngineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    snowEngineRef.current?.setOptions({
      enabled: state.ambiente.snowEnabled,
      fogataMode: state.ambiente.fogataMode,
    });
  }, [state.ambiente.snowEnabled, state.ambiente.fogataMode]);

  // Procedural Holiday Audio sync
  useEffect(() => {
    holidayAudio.sync({
      fireplaceEnabled: state.ambiente.fireplaceEnabled,
      chimesEnabled: state.ambiente.chimesEnabled,
      volume: state.ambiente.volume,
      muted: state.ambiente.muted,
    });
  }, [
    state.ambiente.fireplaceEnabled,
    state.ambiente.chimesEnabled,
    state.ambiente.volume,
    state.ambiente.muted,
  ]);

  useEffect(() => {
    return () => {
      holidayAudio.destroy();
    };
  }, []);

  // Modo Fogata clock + Escape shortcut
  useEffect(() => {
    if (!state.ambiente.fogataMode) return;
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('es-PE', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        updateAmbiente({ fogataMode: false });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [state.ambiente.fogataMode]);

  const collectAllIds = (s: PlanState): Set<string> => {
    const ids = new Set<string>();
    s.goals.forEach((g) => ids.add(g.id));
    s.trips.forEach((t) => ids.add(t.id));
    s.wishes.forEach((w) => ids.add(w.id));
    s.recap.moments.forEach((m) => ids.add(m.id));
    s.triviaQuestions.forEach((q) => ids.add(q.id));
    return ids;
  };

  const updateState = (
    updater: (prev: PlanState) => PlanState,
    syncToLan = true,
    replaceAll = false
  ) => {
    const prev = stateRef.current;
    const next: PlanState = {
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    };
    stateRef.current = next;
    setState(next);

    if (syncToLan) {
      let deletedIds: string[] | undefined;
      if (!replaceAll) {
        const prevIds = collectAllIds(prev);
        const nextIds = collectAllIds(next);
        const removed: string[] = [];
        for (const id of prevIds) {
          if (!nextIds.has(id)) removed.push(id);
        }
        if (removed.length > 0) deletedIds = removed;
      }
      lanSync.pushUpdate(next, { deletedIds, replaceAll });
    }
  };

  const updateAmbiente = (patch: Partial<AmbienteSettings>) => {
    updateState(
      (prev) => ({
        ...prev,
        ambiente: { ...prev.ambiente, ...patch },
      }),
      false
    );
  };

  const handleVaultUnlocked = (decrypted: PlanState) => {
    let nextVaultState = decrypted;
    try {
      const existingRaw = window.localStorage.getItem(VAULT_STORAGE_KEY);
      if (existingRaw) {
        const existingParsed = clearSampleData(parseBackupJson(existingRaw));
        const mergedShared = mergeStatesCRDT(
          extractSharedPlan(decrypted),
          extractSharedPlan(existingParsed),
          INITIAL_TOMBSTONES
        );
        nextVaultState = {
          ...mergeSharedPlan(decrypted, mergedShared),
          envelopeOpened: true,
        };
      }
    } catch {
      // use freshly decrypted state
    }

    clearUrlHash();
    setIsVaultUnlocked(true);
    setReopeningEnvelope(false);
    stateRef.current = nextVaultState;
    setState(nextVaultState);
    setViewMode('read');
    setSampleNotice('🔓 Cuaderno cargado en este dispositivo.');
    window.setTimeout(() => setSampleNotice(null), 3000);
  };

  const handleLockVault = () => {
    try {
      window.localStorage.removeItem(VAULT_STORAGE_KEY);
    } catch {
      // ignore
    }
    clearUrlHash();
    let templateState = createDefaultPlanState();
    try {
      const existingTemplate = window.localStorage.getItem(TEMPLATE_STORAGE_KEY);
      if (existingTemplate) {
        templateState = parseBackupJson(existingTemplate);
      }
    } catch {
      // ignore
    }
    setIsVaultUnlocked(false);
    setReopeningEnvelope(false);
    stateRef.current = templateState;
    setState(templateState);
    setViewMode('read');
  };

  const handleCopyWifiUrl = async (url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setWifiCopied(true);
      window.setTimeout(() => setWifiCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleClearSamples = () => {
    updateState((prev) => clearSampleData(prev));
    setSampleNotice('Ejemplos eliminados. Ya pueden armar su propio plan.');
    window.setTimeout(() => setSampleNotice(null), 3500);
  };

  const handleRestoreTemplateSamples = () => {
    if (lanSync.available || isVaultUnlocked) return;
    const ok = window.confirm(
      '¿Cargar nuevamente los ejemplos de muestra? Esto reemplazará los datos actuales en este navegador.'
    );
    if (!ok) return;
    const fresh = createDefaultPlanState();
    updateState(
      (prev) => ({
        ...fresh,
        coupleNames: prev.coupleNames,
        envelopeOpened: true,
        ambiente: prev.ambiente,
      }),
      false,
      true
    );
    setSampleNotice('Ejemplos de muestra cargados.');
    window.setTimeout(() => setSampleNotice(null), 3000);
  };

  const fogataQuote =
    FOGATA_QUOTES[new Date().getMinutes() % FOGATA_QUOTES.length];

  const currentTabIndex = NAV_TABS.findIndex((t) => t.key === activeTab);
  const prevTab = currentTabIndex > 0 ? NAV_TABS[currentTabIndex - 1] : null;
  const nextTab =
    currentTabIndex < NAV_TABS.length - 1
      ? NAV_TABS[currentTabIndex + 1]
      : null;

  const goToTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`app-root ${state.ambiente.fogataMode ? 'is-fogata' : ''}`}>
      {/* Fixed ambient canvas: 60 FPS snow, golden bokeh lights & fogata embers */}
      <canvas
        ref={snowCanvasRef}
        className="snow-canvas-layer"
        aria-hidden="true"
      />

      {/* Two-step welcome flow: mandatory couple names first, then personalized wax-sealed envelope */}
      {!state.envelopeOpened && !vaultModalOpen && (
        <WelcomeEnvelope
          coupleNames={state.coupleNames}
          isReopening={reopeningEnvelope}
          onCoupleNamesChange={(nextNames) =>
            updateState((prev) => ({ ...prev, coupleNames: nextNames }))
          }
          onEnter={() => {
            setReopeningEnvelope(false);
            updateState((prev) => ({ ...prev, envelopeOpened: true }), false);
          }}
        />
      )}

      {/* Top Navigation Bar */}
      <header className="top-nav-shell">
        <div className="top-nav-inner">
          <div className="brand-cluster">
            <button
              type="button"
              className="brand-seal-btn"
              onClick={() => {
                setReopeningEnvelope(true);
                updateState((prev) => ({ ...prev, envelopeOpened: false }), false);
              }}
              title="Ver sobre de bienvenida o cambiar nombres"
              aria-label="Abrir tarjeta de bienvenida"
            >
              🎄
            </button>
            <div className="brand-copy">
              <h1 className="brand-title">Recap 2026 · Plan 2027</h1>
              <button
                type="button"
                className="brand-sub-btn"
                onClick={() => {
                  setReopeningEnvelope(true);
                  updateState(
                    (prev) => ({ ...prev, envelopeOpened: false }),
                    false
                  );
                }}
                title="Personalizar nombres de la pareja"
              >
                <span>{coupleDisplayLabel}</span>
                <span aria-hidden="true">✎</span>
              </button>
            </div>
          </div>

          <div className="nav-actions-right">
            <div
              className="mode-toggle-group"
              role="group"
              aria-label="Modo de lectura o edición"
              data-testid="view-mode-toggle"
            >
              <button
                type="button"
                className={`mode-toggle-btn ${viewMode === 'read' ? 'is-active' : ''}`}
                aria-pressed={viewMode === 'read'}
                onClick={() => setViewMode('read')}
                title="Modo lectura limpia (Ctrl+E)"
                data-testid="mode-read-btn"
              >
                <span aria-hidden="true">📖</span>
                <span>Lectura</span>
              </button>
              <button
                type="button"
                className={`mode-toggle-btn ${viewMode === 'edit' ? 'is-active' : ''}`}
                aria-pressed={viewMode === 'edit'}
                onClick={() => setViewMode('edit')}
                title="Modo edición completa (Ctrl+E)"
                data-testid="mode-edit-btn"
              >
                <span aria-hidden="true">✏️</span>
                <span>Editar</span>
              </button>
            </div>

            {lanSync.available && (
              <div className="wifi-pill-wrap">
                <button
                  type="button"
                  className={`btn-ghost-cream wifi-pill-btn ${
                    lanSync.connected ? 'is-live' : ''
                  }`}
                  onClick={() => setWifiOpen((v) => !v)}
                  aria-expanded={wifiOpen}
                  data-testid="wifi-sync-btn"
                >
                  <span
                    className={`wifi-dot ${lanSync.connected ? 'is-on' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    Wi-Fi · {Math.max(1, lanSync.clientsCount)}{' '}
                    {Math.max(1, lanSync.clientsCount) === 1
                      ? 'equipo'
                      : 'equipos'}{' '}
                    ·{' '}
                    {lanSync.syncHealth === 'retrying'
                      ? 'Reintentando...'
                      : lanSync.syncHealth === 'saving'
                        ? 'Guardando...'
                        : '✓ Guardado'}
                  </span>
                </button>

                {wifiOpen && (
                  <div
                    className="wifi-popover"
                    role="region"
                    aria-label="Sincronización local por Wi-Fi"
                    data-testid="wifi-popover"
                  >
                    <div className="wifi-popover-head">
                      <strong>📶 Sync Wi-Fi local</strong>
                      <button
                        type="button"
                        className="btn-icon-cream"
                        onClick={() => setWifiOpen(false)}
                        aria-label="Cerrar panel Wi-Fi"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="wifi-popover-copy">
                      Abre este link en el otro dispositivo (mismo Wi-Fi) para
                      editar juntos en tiempo real:
                    </p>
                    {lanSync.urls.length > 0 ? (
                      <div className="wifi-url-row">
                        <code data-testid="wifi-lan-url">
                          {lanSync.urls[0]}
                        </code>
                        <button
                          type="button"
                          className="btn-gold btn-sm"
                          onClick={() => handleCopyWifiUrl(lanSync.urls[0])}
                        >
                          {wifiCopied ? 'Copiado' : 'Copiar'}
                        </button>
                      </div>
                    ) : (
                      <p className="wifi-popover-copy">
                        Corre <code>npm run dev:wifi</code> para compartir en tu
                        red local.
                      </p>
                    )}
                    <span className="wifi-popover-meta">
                      Estado:{' '}
                      {lanSync.connected
                        ? `Conectado (${lanSync.clientsCount} ${
                            lanSync.clientsCount === 1
                              ? 'dispositivo'
                              : 'dispositivos'
                          })`
                        : 'Reconectando...'}
                    </span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              className="btn-gold export-cta-btn"
              onClick={() => setExportOpen(true)}
              data-testid="open-export-btn"
            >
              ✨ Guardar Recuerdo
            </button>
          </div>
        </div>

        <nav className="tabs-rail" aria-label="Etapas del Plan 2027">
          <div className="tabs-rail-inner">
            {NAV_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`nav-tab-btn ${activeTab === tab.key ? 'is-active' : ''}`}
                aria-current={activeTab === tab.key ? 'page' : undefined}
                onClick={() => goToTab(tab.key)}
                data-testid={`nav-tab-${tab.key}`}
              >
                <span className="nav-step-num">{tab.step}</span>
                <span aria-hidden="true">{tab.emoji}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </nav>
      </header>

      {/* Main Content Workspace */}
      <main className="workspace-main">
        {showSampleBanner && (
          <div className="sample-banner" role="region" aria-label="Ejemplos iniciales">
            <span>
              Ejemplos de muestra activos. Límpialos en un clic para empezar de cero o edítalos directo.
            </span>
            <button
              type="button"
              className="btn-ghost-cream btn-sm"
              onClick={handleClearSamples}
              data-testid="clear-samples-btn"
            >
              Limpiar ejemplos
            </button>
          </div>
        )}

        {sampleNotice && (
          <div className="inline-notice-banner" role="status">
            {sampleNotice}
          </div>
        )}

        {activeTab === 'recap' && (
          <Recap2026View
            recap={state.recap}
            coupleNames={state.coupleNames}
            isEditMode={isEditMode}
            onChange={(nextRecap) =>
              updateState((prev) => ({ ...prev, recap: nextRecap }))
            }
          />
        )}

        {activeTab === 'goals' && (
          <Goals2027View
            goals={state.goals}
            coupleNames={state.coupleNames}
            isEditMode={isEditMode}
            onChange={(nextGoals) =>
              updateState((prev) => ({ ...prev, goals: nextGoals }))
            }
          />
        )}

        {activeTab === 'trips' && (
          <Trips2027View
            trips={state.trips}
            monthAnchors={state.monthAnchors}
            coupleNames={state.coupleNames}
            isEditMode={isEditMode}
            onTripsChange={(nextTrips) =>
              updateState((prev) => ({ ...prev, trips: nextTrips }))
            }
            onAnchorsChange={(nextAnchors) =>
              updateState((prev) => ({ ...prev, monthAnchors: nextAnchors }))
            }
          />
        )}

        {activeTab === 'wishes' && (
          <WishesJarView
            wishes={state.wishes}
            coupleNames={state.coupleNames}
            isEditMode={isEditMode}
            onChange={(nextWishes) =>
              updateState((prev) => ({ ...prev, wishes: nextWishes }))
            }
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            ruletaDecks={state.ruletaDecks}
            triviaQuestions={state.triviaQuestions}
            triviaSession={state.triviaSession}
            coupleNames={state.coupleNames}
            isEditMode={isEditMode}
            onDecksChange={(nextDecks) =>
              updateState((prev) => ({ ...prev, ruletaDecks: nextDecks }))
            }
            onQuestionsChange={(nextQuestions) =>
              updateState((prev) => ({
                ...prev,
                triviaQuestions: nextQuestions,
              }))
            }
            onTriviaSessionChange={(nextSession) =>
              updateState((prev) => ({ ...prev, triviaSession: nextSession }))
            }
          />
        )}

        {/* Stage-by-stage progression bar */}
        <nav className="stage-nav-bar" aria-label="Avance entre etapas">
          {prevTab ? (
            <button
              type="button"
              className="btn-ghost-cream"
              onClick={() => goToTab(prevTab.key)}
              data-testid="stage-prev-btn"
            >
              ← {prevTab.step}. {prevTab.label}
            </button>
          ) : (
            <span className="stage-nav-spacer" aria-hidden="true" />
          )}

          <span className="stage-nav-counter">
            Etapa {currentTabIndex + 1} de {NAV_TABS.length}
          </span>

          {nextTab ? (
            <button
              type="button"
              className="btn-gold"
              onClick={() => goToTab(nextTab.key)}
              data-testid="stage-next-btn"
            >
              Siguiente: {nextTab.step}. {nextTab.label} →
            </button>
          ) : (
            <button
              type="button"
              className="btn-gold"
              onClick={() => setExportOpen(true)}
              data-testid="stage-export-btn"
            >
              ✨ Guardar Nuestro Recuerdo →
            </button>
          )}
        </nav>

        <footer className="workspace-footer">
          <span>Recap 2026 · Plan 2027 · {coupleDisplayLabel}</span>
          <div className="footer-links">
            <button
              type="button"
              className="btn-link-cream"
              onClick={() => {
                setReopeningEnvelope(true);
                updateState((prev) => ({ ...prev, envelopeOpened: false }), false);
              }}
            >
              Cambiar nombres
            </button>
            <button
              type="button"
              className="btn-link-cream"
              onClick={() =>
                setViewMode((prev) => (prev === 'read' ? 'edit' : 'read'))
              }
            >
              {isEditMode ? 'Modo lectura' : 'Modo edición'}
            </button>
            {!lanSync.available && !isVaultUnlocked && !showSampleBanner && (
              <button
                type="button"
                className="btn-link-cream"
                onClick={handleRestoreTemplateSamples}
              >
                Cargar ejemplos
              </button>
            )}
            {!lanSync.available && isVaultUnlocked && (
              <button
                type="button"
                className="btn-link-cream"
                onClick={handleLockVault}
                data-testid="lock-vault-btn"
              >
                🔒 Cerrar sesión
              </button>
            )}
          </div>
        </footer>
      </main>

      {/* Subtle Floating Ambiente Pill */}
      <div className={`ambiente-dock ${ambienteOpen ? 'is-open' : ''}`}>
        {ambienteOpen && (
          <div
            className="ambiente-popover"
            role="region"
            aria-label="Controles de ambiente"
          >
            <div className="ambiente-pop-head">
              <strong>🕯️ Ambiente</strong>
              <button
                type="button"
                className="btn-icon-cream"
                onClick={() => setAmbienteOpen(false)}
                aria-label="Cerrar panel de ambiente"
              >
                ✕
              </button>
            </div>

            <div className="ambiente-toggles">
              <button
                type="button"
                className={`amb-toggle-btn ${
                  state.ambiente.snowEnabled ? 'is-on' : ''
                }`}
                onClick={() =>
                  updateAmbiente({ snowEnabled: !state.ambiente.snowEnabled })
                }
                aria-pressed={state.ambiente.snowEnabled}
              >
                <span>❄️ Nieve &amp; luces</span>
                <span>{state.ambiente.snowEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                className={`amb-toggle-btn ${
                  state.ambiente.fireplaceEnabled ? 'is-on' : ''
                }`}
                onClick={() =>
                  updateAmbiente({
                    fireplaceEnabled: !state.ambiente.fireplaceEnabled,
                    muted: false,
                  })
                }
                aria-pressed={state.ambiente.fireplaceEnabled}
              >
                <span>🔥 Chimenea</span>
                <span>{state.ambiente.fireplaceEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                className={`amb-toggle-btn ${
                  state.ambiente.chimesEnabled ? 'is-on' : ''
                }`}
                onClick={() =>
                  updateAmbiente({
                    chimesEnabled: !state.ambiente.chimesEnabled,
                    muted: false,
                  })
                }
                aria-pressed={state.ambiente.chimesEnabled}
              >
                <span>🔔 Campanitas suaves</span>
                <span>{state.ambiente.chimesEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                className={`amb-toggle-btn ${
                  state.ambiente.fogataMode ? 'is-on' : ''
                }`}
                onClick={() => {
                  updateAmbiente({ fogataMode: true, fireplaceEnabled: true });
                  setAmbienteOpen(false);
                }}
              >
                <span>🪵 Modo Fogata</span>
                <span>Abrir</span>
              </button>
            </div>

            <div className="ambiente-volume-row">
              <button
                type="button"
                className="btn-icon-cream"
                onClick={() =>
                  updateAmbiente({ muted: !state.ambiente.muted })
                }
                aria-label={
                  state.ambiente.muted ? 'Activar sonido' : 'Silenciar sonido'
                }
                title={state.ambiente.muted ? 'Activar sonido' : 'Silenciar'}
              >
                {state.ambiente.muted ? '🔇' : '🔊'}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={state.ambiente.muted ? 0 : state.ambiente.volume}
                aria-label="Volumen del audio de ambiente"
                onChange={(e) =>
                  updateAmbiente({
                    volume: Number(e.target.value),
                    muted: Number(e.target.value) === 0,
                  })
                }
              />
              <span className="vol-pct">
                {state.ambiente.muted
                  ? '0%'
                  : `${Math.round(state.ambiente.volume * 100)}%`}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          className="ambiente-pill-trigger"
          onClick={() => setAmbienteOpen((o) => !o)}
          aria-expanded={ambienteOpen}
          data-testid="ambiente-pill-btn"
        >
          <span>🕯️ Ambiente</span>
          <span className="ambiente-dots" aria-hidden="true">
            {state.ambiente.snowEnabled && <i className="dot-snow" />}
            {(state.ambiente.fireplaceEnabled || state.ambiente.chimesEnabled) &&
              !state.ambiente.muted && <i className="dot-fire" />}
          </span>
        </button>
      </div>

      {/* Modo Fogata Screensaver Overlay */}
      {state.ambiente.fogataMode && (
        <div
          className="fogata-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Modo Fogata"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              updateAmbiente({ fogataMode: false });
            }
          }}
        >
          <div className="fogata-card">
            <span className="section-pill">🪵 Modo Fogata · 2026 → 2027</span>
            <div className="fogata-clock">{clockText || '2027'}</div>
            <h2>{coupleDisplayLabel}</h2>
            <p className="fogata-quote">{fogataQuote}</p>
            <div className="fogata-controls">
              <button
                type="button"
                className="btn-ghost-cream"
                onClick={() =>
                  updateAmbiente({
                    fireplaceEnabled: !state.ambiente.fireplaceEnabled,
                  })
                }
              >
                {state.ambiente.fireplaceEnabled
                  ? '🔥 Chimenea: On'
                  : '🔥 Chimenea: Off'}
              </button>
              <button
                type="button"
                className="btn-ghost-cream"
                onClick={() =>
                  updateAmbiente({
                    chimesEnabled: !state.ambiente.chimesEnabled,
                  })
                }
              >
                {state.ambiente.chimesEnabled
                  ? '🔔 Campanitas: On'
                  : '🔔 Campanitas: Off'}
              </button>
              <button
                type="button"
                className="btn-gold"
                onClick={() => updateAmbiente({ fogataMode: false })}
              >
                ← Volver
              </button>
            </div>
            <span className="fogata-hint">Esc para salir</span>
          </div>
        </div>
      )}

      {/* Invisible Hash-Triggered Vault Modal (#nuestro) */}
      <VaultModal
        isOpen={vaultModalOpen}
        onClose={() => {
          setVaultModalOpen(false);
          clearUrlHash();
        }}
        onUnlocked={handleVaultUnlocked}
      />

      {/* Aesthetic Keepsake & Notion Export Studio */}
      <ExportModal
        isOpen={exportOpen}
        state={state}
        hideBudgetInPrint={hideBudgetInPrint}
        onHideBudgetChange={setHideBudgetInPrint}
        onPrintKeepsake={() => {
          window.setTimeout(() => window.print(), 80);
        }}
        onClose={() => setExportOpen(false)}
        onImportState={(restored) => {
          updateState(
            () => ({
              ...restored,
              envelopeOpened: true,
            }),
            true,
            true
          );
        }}
      />

      {/* Hidden Editorial Layout Used Exclusively for Print / Save as PDF */}
      <PrintableKeepsake state={state} hideBudget={hideBudgetInPrint} />
    </div>
  );
}
