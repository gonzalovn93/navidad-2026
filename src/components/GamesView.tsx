import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_RULETA_DECKS,
  displayPerson,
  formatCoupleMonogram,
  generateId,
} from '../data/defaultData';
import { holidayAudio } from '../engine/holidayAudio';
import {
  RuletaDeck,
  RuletaDeckKey,
  TriviaAnswerRecord,
  TriviaOutcome,
  TriviaQuestion,
  TriviaSessionState,
} from '../types/plan';
import { AutoTextarea } from './AutoTextarea';

interface GamesViewProps {
  ruletaDecks: Record<RuletaDeckKey, RuletaDeck>;
  triviaQuestions: TriviaQuestion[];
  triviaSession: TriviaSessionState;
  coupleNames?: [string, string];
  isEditMode: boolean;
  onDecksChange: (next: Record<RuletaDeckKey, RuletaDeck>) => void;
  onQuestionsChange: (next: TriviaQuestion[]) => void;
  onTriviaSessionChange: (next: TriviaSessionState) => void;
}

const SLICE_PALETTE = [
  { bg: '#163B32', text: '#FDF7EC' },
  { bg: '#A63434', text: '#FDF7EC' },
  { bg: '#DFB15B', text: '#132C25' },
  { bg: '#214F43', text: '#FDF7EC' },
  { bg: '#F4E8D1', text: '#163B32' },
  { bg: '#842828', text: '#FDF7EC' },
];

const DECK_ORDER: RuletaDeckKey[] = [
  'pelicula',
  'bebida_piqueo',
  'plan_navidad',
  'pregunta',
];

function getWinnerIndex(angle: number, count: number): number {
  if (count <= 0) return 0;
  const sliceAngle = (Math.PI * 2) / count;
  const pointerAngle = -Math.PI / 2;
  const normalized =
    (((pointerAngle - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.floor(normalized / sliceAngle) % count;
}

export function GamesView({
  ruletaDecks,
  triviaQuestions,
  triviaSession,
  coupleNames,
  isEditMode,
  onDecksChange,
  onQuestionsChange,
  onTriviaSessionChange,
}: GamesViewProps) {
  const [subTab, setSubTab] = useState<'ruleta' | 'trivia'>('ruleta');
  const [editingDeck, setEditingDeck] = useState(false);

  const p1Name = displayPerson('Gonza', coupleNames);
  const p2Name = displayPerson('Anita', coupleNames);
  const hubMonogram = formatCoupleMonogram(coupleNames).replace(/\s+/g, '');

  useEffect(() => {
    if (isEditMode) {
      setEditingDeck(false);
    }
  }, [isEditMode]);

  // --- Ruleta State ---
  const [activeDeckKey, setActiveDeckKey] = useState<RuletaDeckKey>('pelicula');
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const angleRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const pointerKickRef = useRef<number>(0);
  const lastSliceRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);

  const activeDeck = ruletaDecks[activeDeckKey];

  const drawWheel = (items: string[], angle: number, pointerKick: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2 + 6;
    const radius = 148;
    const n = Math.max(1, items.length);
    const sliceAngle = (Math.PI * 2) / n;

    // Outer subtle drop halo
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
    ctx.fillStyle = '#0D2620';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#DFB15B';
    ctx.stroke();
    ctx.restore();

    // Draw slices
    for (let i = 0; i < n; i++) {
      const start = angle + i * sliceAngle;
      const end = start + sliceAngle;
      const colors = SLICE_PALETTE[i % SLICE_PALETTE.length];

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = colors.bg;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(223, 177, 91, 0.55)';
      ctx.stroke();

      // Label inside slice (measured so it never overlaps the center G&A hub)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = colors.text;
      ctx.font =
        n > 9
          ? '600 10.5px "Plus Jakarta Sans", "Segoe UI", sans-serif'
          : '600 11.5px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      const maxLabelWidth = radius - 46;
      let label = items[i] || 'Opción';
      if (ctx.measureText(label).width > maxLabelWidth) {
        while (label.length > 3 && ctx.measureText(`${label}…`).width > maxLabelWidth) {
          label = label.slice(0, -1).trimEnd();
        }
        label = `${label}…`;
      }
      ctx.fillText(label, radius - 14, 0);
      ctx.restore();
    }

    // Gold perimeter pegs
    for (let i = 0; i < n; i++) {
      const pegAngle = angle + i * sliceAngle;
      const px = cx + Math.cos(pegAngle) * (radius + 3);
      const py = cy + Math.sin(pegAngle) * (radius + 3);
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFE39D';
      ctx.fill();
    }

    // Center golden wax-style hub
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#DFB15B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FDF7EC';
    ctx.stroke();

    ctx.fillStyle = '#122C25';
    ctx.font = 'bold 13px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hubMonogram, cx, cy + 0.5);

    // Top pointer with subtle peg-hit deflection
    ctx.save();
    ctx.translate(cx, cy - radius - 12);
    ctx.rotate(-pointerKick);
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(-12, -2);
    ctx.lineTo(12, -2);
    ctx.closePath();
    ctx.fillStyle = '#A63434';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FFE39D';
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    if (subTab === 'ruleta') {
      drawWheel(activeDeck.items, angleRef.current, pointerKickRef.current);
    }
  }, [activeDeck.items, subTab, hubMonogram]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const spinWheel = () => {
    if (isSpinning || activeDeck.items.length < 2) return;
    setIsSpinning(true);
    setWinner(null);

    velocityRef.current = 15 + Math.random() * 6.5;
    lastSliceRef.current = getWinnerIndex(angleRef.current, activeDeck.items.length);
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      angleRef.current += velocityRef.current * dt;
      // Smooth exponential damping (~3.2s settle)
      velocityRef.current *= Math.exp(-1.45 * dt);
      pointerKickRef.current *= Math.exp(-16 * dt);

      const currentSlice = getWinnerIndex(
        angleRef.current,
        activeDeck.items.length
      );
      if (currentSlice !== lastSliceRef.current) {
        lastSliceRef.current = currentSlice;
        pointerKickRef.current = Math.min(0.42, 0.14 + velocityRef.current * 0.02);
        holidayAudio.playWheelTick(Math.min(1, velocityRef.current / 10));
      }

      drawWheel(activeDeck.items, angleRef.current, pointerKickRef.current);

      if (velocityRef.current > 0.16) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        velocityRef.current = 0;
        pointerKickRef.current = 0;
        drawWheel(activeDeck.items, angleRef.current, 0);
        const winningIdx = getWinnerIndex(
          angleRef.current,
          activeDeck.items.length
        );
        setWinner(activeDeck.items[winningIdx] ?? null);
        setIsSpinning(false);
        holidayAudio.playWheelWin();
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const handleEditSlice = (idx: number, value: string) => {
    const nextItems = [...activeDeck.items];
    nextItems[idx] = value;
    onDecksChange({
      ...ruletaDecks,
      [activeDeckKey]: {
        ...activeDeck,
        items: nextItems,
      },
    });
  };

  const handlePromoteNewSlice = (initialValue: string) => {
    onDecksChange({
      ...ruletaDecks,
      [activeDeckKey]: {
        ...activeDeck,
        items: [...activeDeck.items, initialValue],
      },
    });
  };

  const handleRemoveSlice = (idx: number) => {
    if (activeDeck.items.length <= 2) return;
    onDecksChange({
      ...ruletaDecks,
      [activeDeckKey]: {
        ...activeDeck,
        items: activeDeck.items.filter((_, i) => i !== idx),
      },
    });
  };

  const handleResetDeck = () => {
    onDecksChange({
      ...ruletaDecks,
      [activeDeckKey]: {
        ...DEFAULT_RULETA_DECKS[activeDeckKey],
        items: [...DEFAULT_RULETA_DECKS[activeDeckKey].items],
      },
    });
    setWinner(null);
  };

  // --- Trivia State & Helpers ---
  const [showEditor, setShowEditor] = useState(false);
  const [newQuestionSlotId, setNewQuestionSlotId] = useState(() =>
    generateId('triv')
  );
  const [draftGonza, setDraftGonza] = useState('');
  const [draftAnita, setDraftAnita] = useState('');

  const safeIndex = Math.min(
    triviaSession.currentIndex,
    Math.max(0, triviaQuestions.length - 1)
  );
  const currentQuestion = triviaQuestions[safeIndex];

  const getRecord = (qId: string): TriviaAnswerRecord =>
    triviaSession.records[qId] ?? {
      questionId: qId,
      gonzaAnswer: '',
      anitaAnswer: '',
      gonzaLocked: false,
      anitaLocked: false,
      revealed: false,
    };

  const currentRecord = currentQuestion ? getRecord(currentQuestion.id) : null;

  // Persist private local drafts in sessionStorage so switching tabs never loses them
  useEffect(() => {
    if (!currentQuestion) return;
    try {
      setDraftGonza(
        window.sessionStorage.getItem(`triv-g-${currentQuestion.id}`) ?? ''
      );
      setDraftAnita(
        window.sessionStorage.getItem(`triv-a-${currentQuestion.id}`) ?? ''
      );
    } catch {
      setDraftGonza('');
      setDraftAnita('');
    }
  }, [currentQuestion?.id, triviaSession.finished]);

  const setDraftGonzaSafe = (val: string) => {
    setDraftGonza(val);
    if (currentQuestion) {
      try {
        window.sessionStorage.setItem(`triv-g-${currentQuestion.id}`, val);
      } catch {
        // ignore
      }
    }
  };

  const setDraftAnitaSafe = (val: string) => {
    setDraftAnita(val);
    if (currentQuestion) {
      try {
        window.sessionStorage.setItem(`triv-a-${currentQuestion.id}`, val);
      } catch {
        // ignore
      }
    }
  };

  const updateCurrentRecord = (patch: Partial<TriviaAnswerRecord>) => {
    if (!currentQuestion) return;
    const prev = getRecord(currentQuestion.id);
    onTriviaSessionChange({
      ...triviaSession,
      records: {
        ...triviaSession.records,
        [currentQuestion.id]: { ...prev, ...patch },
      },
    });
  };

  const awardOutcome = (outcome: TriviaOutcome) => {
    if (!currentQuestion) return;
    const prev = getRecord(currentQuestion.id);
    onTriviaSessionChange({
      ...triviaSession,
      records: {
        ...triviaSession.records,
        [currentQuestion.id]: { ...prev, revealed: true, outcome },
      },
    });
  };

  const goNextQuestion = () => {
    if (safeIndex + 1 >= triviaQuestions.length) {
      onTriviaSessionChange({
        ...triviaSession,
        finished: true,
      });
      holidayAudio.playWheelWin();
    } else {
      onTriviaSessionChange({
        ...triviaSession,
        currentIndex: safeIndex + 1,
      });
    }
  };

  const goPrevQuestion = () => {
    if (safeIndex > 0) {
      onTriviaSessionChange({
        ...triviaSession,
        currentIndex: safeIndex - 1,
        finished: false,
      });
    }
  };

  const resetTriviaSession = () => {
    setDraftGonzaSafe('');
    setDraftAnitaSafe('');
    try {
      triviaQuestions.forEach((q) => {
        window.sessionStorage.removeItem(`triv-g-${q.id}`);
        window.sessionStorage.removeItem(`triv-a-${q.id}`);
      });
    } catch {
      // ignore
    }
    onTriviaSessionChange({
      currentIndex: 0,
      records: {},
      finished: false,
    });
  };

  const handlePromoteQuestion = (initialPrompt: string) => {
    onQuestionsChange([
      ...triviaQuestions,
      {
        id: newQuestionSlotId,
        prompt: initialPrompt,
        isSample: false,
        updatedAt: Date.now(),
      },
    ]);
    setNewQuestionSlotId(generateId('triv'));
  };

  const handleEditQuestion = (id: string, prompt: string) => {
    const now = Date.now();
    onQuestionsChange(
      triviaQuestions.map((q) =>
        q.id === id ? { ...q, prompt, isSample: false, updatedAt: now } : q
      )
    );
  };

  const handleDeleteQuestion = (id: string) => {
    if (triviaQuestions.length <= 1) return;
    const next = triviaQuestions.filter((q) => q.id !== id);
    onQuestionsChange(next);
    if (triviaSession.currentIndex >= next.length) {
      onTriviaSessionChange({
        ...triviaSession,
        currentIndex: Math.max(0, next.length - 1),
      });
    }
  };

  // Tally scores
  const allRecords = Object.values(triviaSession.records);
  const matchCount = allRecords.filter((r) => r.outcome === 'match').length;
  const gonzaScore =
    matchCount + allRecords.filter((r) => r.outcome === 'gonza').length;
  const anitaScore =
    matchCount + allRecords.filter((r) => r.outcome === 'anita').length;
  const answeredCount = allRecords.filter((r) => r.revealed).length;

  const getCoupleTitle = () => {
    const ratio =
      triviaQuestions.length > 0
        ? (matchCount + Math.min(gonzaScore, anitaScore) * 0.5) /
          Math.max(1, answeredCount || triviaQuestions.length)
        : 0;
    if (ratio >= 0.85) return 'Sincronía total · 2027';
    if (ratio >= 0.5) return 'Muy buena sintonía';
    return 'Buen equipo y buenas risas';
  };

  return (
    <div className="section-stack">
      <header className="section-intro">
        <span className="section-pill">Etapa 5 · Sobremesa</span>
        <h2>Ruleta de Planes &amp; Trivia de Pareja</h2>
        <p>
          Gira la ruleta para decidir el plan de hoy o jueguen una partida rápida en pareja.
        </p>
      </header>

      {/* Sub-tab Switcher */}
      <div className="games-subtabs" role="tablist" aria-label="Elegir juego">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ruleta'}
          className={`games-tab-btn ${subTab === 'ruleta' ? 'is-active' : ''}`}
          onClick={() => setSubTab('ruleta')}
        >
          🎡 Ruleta de Planes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'trivia'}
          className={`games-tab-btn ${subTab === 'trivia' ? 'is-active' : ''}`}
          onClick={() => setSubTab('trivia')}
        >
          🎲 Trivia de Pareja ({triviaQuestions.length})
        </button>
      </div>

      {subTab === 'ruleta' ? (
        <div className="ruleta-layout">
          {/* Wheel Stage */}
          <section className="notebook-card ruleta-stage">
            <div className="deck-pills-row">
              {DECK_ORDER.map((key) => {
                const deck = ruletaDecks[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className={`filter-pill-sm ${
                      activeDeckKey === key ? 'is-active' : ''
                    }`}
                    disabled={isSpinning}
                    onClick={() => {
                      setActiveDeckKey(key);
                      setWinner(null);
                    }}
                  >
                    {deck.emoji} {deck.label}
                  </button>
                );
              })}
            </div>

            <div className="wheel-canvas-wrap">
              <canvas
                ref={canvasRef}
                width={340}
                height={340}
                className={`wheel-canvas ${isSpinning ? 'is-spinning' : ''}`}
                onClick={spinWheel}
                aria-label="Ruleta navideña interactiva"
              />
            </div>

            <button
              type="button"
              className="btn-gold btn-lg"
              onClick={spinWheel}
              disabled={isSpinning || activeDeck.items.length < 2}
              data-testid="ruleta-spin-btn"
            >
              {isSpinning ? '🎡 Girando...' : '🎡 Girar ruleta'}
            </button>

            {winner && (
              <div className="ruleta-winner-card" data-testid="ruleta-winner">
                <span className="winner-kicker">
                  Resultado · {activeDeck.emoji} {activeDeck.label}
                </span>
                <strong className="winner-text">{winner}</strong>
              </div>
            )}
          </section>

          {/* Editable Deck Panel */}
          <section className="notebook-card ruleta-editor">
            <div className="card-header-row">
              <div>
                <h3>
                  {activeDeck.emoji} {activeDeck.label}
                </h3>
                <p className="card-subtitle">
                  {isEditMode || editingDeck
                    ? 'Suma o cambia opciones para personalizar este mazo.'
                    : `${activeDeck.items.length} opciones listas para girar.`}
                </p>
              </div>
              <div className="inline-btn-group">
                {!isEditMode && (
                  <button
                    type="button"
                    className={
                      editingDeck ? 'btn-done-inline' : 'btn-quick-edit'
                    }
                    onClick={() => setEditingDeck((v) => !v)}
                  >
                    {editingDeck ? '✓ Listo' : '✏️ Editar opciones'}
                  </button>
                )}
                {(isEditMode || editingDeck) && (
                  <button
                    type="button"
                    className="btn-ghost-dark btn-sm"
                    onClick={handleResetDeck}
                  >
                    Restaurar mazo
                  </button>
                )}
              </div>
            </div>

            {!isEditMode && !editingDeck ? (
              <ol className="slice-read-list">
                {activeDeck.items.map((item, idx) => (
                  <li
                    key={`${activeDeckKey}-read-${idx}`}
                    className={`slice-read-item ${
                      winner === item ? 'is-winner' : ''
                    }`}
                  >
                    <span
                      className="slice-dot"
                      style={{
                        backgroundColor:
                          SLICE_PALETTE[idx % SLICE_PALETTE.length].bg,
                        marginTop: '6px',
                      }}
                    />
                    <span className="slice-read-num">{idx + 1}.</span>
                    <span className="slice-read-text pretty-copy">{item}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <ul className="slice-list">
                {[...activeDeck.items, null].map((item, idx) => {
                  const isNew = item === null;
                  return (
                    <li
                      key={`${activeDeckKey}-${idx}`}
                      className={`slice-item ${isNew ? 'slice-item-new' : ''}`}
                    >
                      <span
                        className="slice-dot"
                        style={{
                          backgroundColor:
                            SLICE_PALETTE[idx % SLICE_PALETTE.length].bg,
                        }}
                      />
                      <AutoTextarea
                        rows={1}
                        wrapperClassName="field-grow"
                        aria-label={
                          isNew
                            ? 'Agregar nueva opción a la ruleta'
                            : `Opción ${idx + 1}`
                        }
                        placeholder={
                          isNew
                            ? '+ Agregar nueva opción... (se guarda al escribir)'
                            : 'Opción...'
                        }
                        value={isNew ? '' : item}
                        onChange={(e) => {
                          if (isNew) {
                            if (e.target.value) {
                              handlePromoteNewSlice(e.target.value);
                            }
                          } else {
                            handleEditSlice(idx, e.target.value);
                          }
                        }}
                      />
                      {!isNew && (
                        <button
                          type="button"
                          className="btn-icon-soft btn-danger-soft"
                          disabled={activeDeck.items.length <= 2}
                          onClick={() => handleRemoveSlice(idx)}
                          aria-label={`Quitar opción ${item}`}
                          title={
                            activeDeck.items.length <= 2
                              ? 'Deja al menos 2 opciones en la ruleta'
                              : 'Quitar opción'
                          }
                        >
                          ✕
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : (
        /* Trivia de Pareja */
        <div className="trivia-container">
          {/* Scoreboard bar */}
          <section className="summary-strip" aria-label="Marcador de Trivia de Pareja">
            <div className="summary-stat">
              <span className="summary-label">Progreso</span>
              <strong className="summary-value">
                Pregunta {Math.min(safeIndex + 1, triviaQuestions.length)} de{' '}
                {triviaQuestions.length}
              </strong>
              <span className="summary-hint">{answeredCount} reveladas</span>
            </div>
            <div className="summary-stat">
              <span className="summary-label">Marcador en vivo</span>
              <strong className="summary-value" data-testid="trivia-score">
                💖 Matches: {matchCount} · {p1Name}: {gonzaScore} · {p2Name}:{' '}
                {anitaScore}
              </strong>
              <span className="summary-hint">Un match suma +1 para cada uno</span>
            </div>
            <div className="summary-stat summary-actions-col">
              <button
                type="button"
                className="btn-ghost-cream btn-sm"
                onClick={() => setShowEditor((v) => !v)}
              >
                {showEditor ? 'Cerrar editor' : '✏️ Editar / agregar preguntas'}
              </button>
              <button
                type="button"
                className="btn-ghost-cream btn-sm"
                onClick={resetTriviaSession}
              >
                🔄 Reiniciar partida
              </button>
            </div>
          </section>

          {(showEditor || isEditMode) && (
            <section className="notebook-card">
              <h3>📝 Banco de preguntas ({triviaQuestions.length})</h3>
              <p className="card-subtitle">
                Suma sus propias preguntas para jugar juntos.
              </p>
              <ul className="trivia-bank-list">
                {[
                  ...triviaQuestions.map((q, i) => ({
                    isNew: false as const,
                    id: q.id,
                    q,
                    num: i + 1,
                  })),
                  {
                    isNew: true as const,
                    id: newQuestionSlotId,
                    num: triviaQuestions.length + 1,
                  },
                ].map((row) => (
                  <li key={row.id} className="trivia-bank-row">
                    <span className="trivia-bank-num">{row.num}.</span>
                    <AutoTextarea
                      rows={1}
                      wrapperClassName="field-grow"
                      value={row.isNew ? '' : row.q.prompt}
                      placeholder={
                        row.isNew
                          ? '+ Escribe una pregunta nueva... (se guarda al escribir)'
                          : 'Pregunta...'
                      }
                      aria-label={
                        row.isNew ? 'Nueva pregunta' : `Pregunta ${row.num}`
                      }
                      onChange={(e) => {
                        if (row.isNew) {
                          if (e.target.value) {
                            handlePromoteQuestion(e.target.value);
                          }
                        } else {
                          handleEditQuestion(row.q.id, e.target.value);
                        }
                      }}
                    />
                    {!row.isNew && (
                      <button
                        type="button"
                        className="btn-icon-soft btn-danger-soft"
                        disabled={triviaQuestions.length <= 1}
                        onClick={() => handleDeleteQuestion(row.q.id)}
                        aria-label={`Eliminar pregunta ${row.num}`}
                      >
                        🗑️
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {triviaSession.finished ? (
            /* Holiday Trophy Screen */
            <section className="notebook-card trophy-card" data-testid="trivia-trophy">
              <div className="trophy-badge" aria-hidden="true">
                🏆
              </div>
              <span className="section-pill dark-pill">
                ✨ Cierre 2026 · Plan 2027
              </span>
              <h3>{getCoupleTitle()}</h3>
              <p className="trophy-sub">Resumen de la partida.</p>

              <div className="trophy-scores-grid">
                <div className="trophy-score-tile">
                  <span>💖 Matches juntos</span>
                  <strong>{matchCount}</strong>
                </div>
                <div className="trophy-score-tile">
                  <span>🙋 Puntos {p1Name}</span>
                  <strong>{gonzaScore}</strong>
                </div>
                <div className="trophy-score-tile">
                  <span>🙋‍♀️ Puntos {p2Name}</span>
                  <strong>{anitaScore}</strong>
                </div>
              </div>

              {allRecords.filter((r) => r.revealed).length > 0 && (
                <div className="trophy-recap-list">
                  <h4>✨ Respuestas reveladas</h4>
                  {triviaQuestions.map((q) => {
                    const rec = triviaSession.records[q.id];
                    if (!rec?.revealed) return null;
                    return (
                      <div key={q.id} className="trophy-recap-row">
                        <p className="trophy-q">{q.prompt}</p>
                        <div className="trophy-a-pair">
                          <span>
                            <strong>{p1Name}:</strong>{' '}
                            {rec.gonzaAnswer || 'Sin respuesta'}
                          </span>
                          <span>
                            <strong>{p2Name}:</strong>{' '}
                            {rec.anitaAnswer || 'Sin respuesta'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="trophy-actions">
                <button
                  type="button"
                  className="btn-gold btn-lg"
                  onClick={resetTriviaSession}
                >
                  🔄 Jugar de nuevo
                </button>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  onClick={() =>
                    onTriviaSessionChange({ ...triviaSession, finished: false })
                  }
                >
                  ← Volver a las preguntas
                </button>
              </div>
            </section>
          ) : currentQuestion && currentRecord ? (
            <section className="notebook-card trivia-stage">
              <div className="trivia-q-header">
                <span className="counter-chip">
                  Pregunta {safeIndex + 1} / {triviaQuestions.length}
                </span>
                <div className="inline-btn-group">
                  <button
                    type="button"
                    className="btn-ghost-dark btn-sm"
                    disabled={safeIndex === 0}
                    onClick={goPrevQuestion}
                  >
                    ← Anterior
                  </button>
                  {answeredCount > 0 && (
                    <button
                      type="button"
                      className="btn-ghost-dark btn-sm"
                      onClick={() => {
                        onTriviaSessionChange({
                          ...triviaSession,
                          finished: true,
                        });
                        holidayAudio.playWheelWin();
                      }}
                    >
                      🏆 Ver trofeo
                    </button>
                  )}
                </div>
              </div>

              <h3 className="trivia-prompt-text">{currentQuestion.prompt}</h3>

              {/* Side-by-side Answer Cards */}
              <div className="trivia-pair-grid">
                {/* Player 1 Card */}
                <div className="trivia-player-card">
                  <div className="player-card-head">
                    <span className="person-pill person-gonza">{p1Name}</span>
                    {currentRecord.gonzaLocked && !currentRecord.revealed && (
                      <span className="locked-tag">🔒 Bloqueada</span>
                    )}
                  </div>

                  {currentRecord.revealed ? (
                    <div className="revealed-answer" data-testid="trivia-gonza-revealed">
                      {currentRecord.gonzaAnswer.trim() || (
                        <em>Sin respuesta escrita</em>
                      )}
                    </div>
                  ) : currentRecord.gonzaLocked ? (
                    <div className="secret-veil">
                      <p>🔒 Respuesta guardada en secreto</p>
                      <button
                        type="button"
                        className="btn-ghost-dark btn-sm"
                        onClick={() => {
                          setDraftGonzaSafe(currentRecord.gonzaAnswer);
                          updateCurrentRecord({
                            gonzaLocked: false,
                            gonzaAnswer: '',
                          });
                        }}
                      >
                        Editar respuesta
                      </button>
                    </div>
                  ) : (
                    <>
                      <textarea
                        rows={3}
                        className="textarea-paper"
                        aria-label={`Respuesta de ${p1Name}`}
                        placeholder="Escribe tu respuesta aquí..."
                        value={draftGonza}
                        onChange={(e) => setDraftGonzaSafe(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-pine btn-sm"
                        disabled={!draftGonza.trim()}
                        onClick={() =>
                          updateCurrentRecord({
                            gonzaAnswer: draftGonza.trim(),
                            gonzaLocked: true,
                          })
                        }
                      >
                        🔒 Bloquear respuesta de {p1Name}
                      </button>
                    </>
                  )}
                </div>

                {/* Player 2 Card */}
                <div className="trivia-player-card">
                  <div className="player-card-head">
                    <span className="person-pill person-anita">{p2Name}</span>
                    {currentRecord.anitaLocked && !currentRecord.revealed && (
                      <span className="locked-tag">🔒 Bloqueada</span>
                    )}
                  </div>

                  {currentRecord.revealed ? (
                    <div className="revealed-answer" data-testid="trivia-anita-revealed">
                      {currentRecord.anitaAnswer.trim() || (
                        <em>Sin respuesta escrita</em>
                      )}
                    </div>
                  ) : currentRecord.anitaLocked ? (
                    <div className="secret-veil">
                      <p>🔒 Respuesta guardada en secreto</p>
                      <button
                        type="button"
                        className="btn-ghost-dark btn-sm"
                        onClick={() => {
                          setDraftAnitaSafe(currentRecord.anitaAnswer);
                          updateCurrentRecord({
                            anitaLocked: false,
                            anitaAnswer: '',
                          });
                        }}
                      >
                        Editar respuesta
                      </button>
                    </div>
                  ) : (
                    <>
                      <textarea
                        rows={3}
                        className="textarea-paper"
                        aria-label={`Respuesta de ${p2Name}`}
                        placeholder="Escribe tu respuesta aquí..."
                        value={draftAnita}
                        onChange={(e) => setDraftAnitaSafe(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-pine btn-sm"
                        disabled={!draftAnita.trim()}
                        onClick={() =>
                          updateCurrentRecord({
                            anitaAnswer: draftAnita.trim(),
                            anitaLocked: true,
                          })
                        }
                      >
                        🔒 Bloquear respuesta de {p2Name}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Reveal or Score Controls */}
              {!currentRecord.revealed ? (
                <div className="trivia-reveal-cta">
                  <button
                    type="button"
                    className="btn-gold btn-lg"
                    onClick={() =>
                      updateCurrentRecord({
                        gonzaAnswer: currentRecord.gonzaLocked
                          ? currentRecord.gonzaAnswer
                          : draftGonza.trim() || currentRecord.gonzaAnswer,
                        anitaAnswer: currentRecord.anitaLocked
                          ? currentRecord.anitaAnswer
                          : draftAnita.trim() || currentRecord.anitaAnswer,
                        gonzaLocked: true,
                        anitaLocked: true,
                        revealed: true,
                      })
                    }
                    data-testid="trivia-reveal-btn"
                  >
                    👀 Revelar respuestas
                  </button>
                  <p className="trivia-tip">
                    Cada uno bloquea su respuesta antes de revelar.
                  </p>
                </div>
              ) : (
                <div className="trivia-score-controls">
                  <p className="score-prompt">¿Cómo quedó esta ronda?</p>
                  <div className="outcome-pills-row">
                    <button
                      type="button"
                      className={`outcome-btn ${
                        currentRecord.outcome === 'match' ? 'is-selected' : ''
                      }`}
                      onClick={() => awardOutcome('match')}
                    >
                      💖 ¡Match! (+1 c/u)
                    </button>
                    <button
                      type="button"
                      className={`outcome-btn ${
                        currentRecord.outcome === 'gonza' ? 'is-selected' : ''
                      }`}
                      onClick={() => awardOutcome('gonza')}
                    >
                      🙋 Punto {p1Name}
                    </button>
                    <button
                      type="button"
                      className={`outcome-btn ${
                        currentRecord.outcome === 'anita' ? 'is-selected' : ''
                      }`}
                      onClick={() => awardOutcome('anita')}
                    >
                      🙋‍♀️ Punto {p2Name}
                    </button>
                    <button
                      type="button"
                      className={`outcome-btn ${
                        currentRecord.outcome === 'laugh' ? 'is-selected' : ''
                      }`}
                      onClick={() => awardOutcome('laugh')}
                    >
                      😂 Risa gratis (0 pts)
                    </button>
                  </div>

                  <div className="trivia-next-row">
                    <button
                      type="button"
                      className="btn-pine btn-lg"
                      onClick={goNextQuestion}
                    >
                      {safeIndex + 1 >= triviaQuestions.length
                        ? '🏆 Ver trofeo final'
                        : 'Siguiente pregunta →'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
