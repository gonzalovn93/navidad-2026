import { FormEvent, useState } from 'react';
import {
  DEFAULT_COUPLE_NAMES,
  formatCoupleLabel,
  formatCoupleMonogram,
} from '../data/defaultData';

interface WelcomeEnvelopeProps {
  coupleNames?: [string, string];
  isReopening?: boolean;
  onCoupleNamesChange: (next: [string, string]) => void;
  onEnter: () => void;
}

export function WelcomeEnvelope({
  coupleNames,
  isReopening = false,
  onCoupleNamesChange,
  onEnter,
}: WelcomeEnvelopeProps) {
  const isDefaultSamplePair =
    !isReopening &&
    coupleNames?.[0] === DEFAULT_COUPLE_NAMES[0] &&
    coupleNames?.[1] === DEFAULT_COUPLE_NAMES[1];

  const [step, setStep] = useState<'names' | 'envelope'>('names');
  const [unfolded, setUnfolded] = useState(false);
  const [draft1, setDraft1] = useState(() =>
    isDefaultSamplePair
      ? ''
      : coupleNames?.[0] && coupleNames[0] !== 'Persona 1'
        ? coupleNames[0]
        : ''
  );
  const [draft2, setDraft2] = useState(() =>
    isDefaultSamplePair
      ? ''
      : coupleNames?.[1] && coupleNames[1] !== 'Persona 2'
        ? coupleNames[1]
        : ''
  );

  const commitNamesAndShowEnvelope = (e: FormEvent) => {
    e.preventDefault();
    const clean1 = draft1.trim() || DEFAULT_COUPLE_NAMES[0];
    const clean2 = draft2.trim() || DEFAULT_COUPLE_NAMES[1];
    onCoupleNamesChange([clean1, clean2]);
    setUnfolded(false);
    setStep('envelope');
  };

  const handleSkipDirect = () => {
    const clean1 = draft1.trim() || coupleNames?.[0] || DEFAULT_COUPLE_NAMES[0];
    const clean2 = draft2.trim() || coupleNames?.[1] || DEFAULT_COUPLE_NAMES[1];
    onCoupleNamesChange([clean1, clean2]);
    onEnter();
  };

  const handleOpenSeal = () => {
    if (!unfolded) {
      setUnfolded(true);
    }
  };

  const activeNames: [string, string] = [
    draft1.trim() || coupleNames?.[0] || DEFAULT_COUPLE_NAMES[0],
    draft2.trim() || coupleNames?.[1] || DEFAULT_COUPLE_NAMES[1],
  ];
  const recipientLine = `Para ${formatCoupleLabel(activeNames)}`;

  return (
    <div
      className="welcome-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenida Recap 2026 y Plan 2027"
    >
      <div className={`envelope-shell ${unfolded ? 'is-unfolded' : ''}`}>
        {step === 'names' ? (
          <>
            <form
              className="names-step-card"
              onSubmit={commitNamesAndShowEnvelope}
              data-testid="welcome-names-step"
            >
              <h1 className="names-step-heading">Recap 2026 · Plan 2027</h1>
              <p className="names-step-sub">
                Escriban sus nombres para preparar su sobre
              </p>

              <div className="names-step-inputs">
                <input
                  type="text"
                  className="input-paper"
                  placeholder="Tu nombre"
                  aria-label="Nombre de la persona 1"
                  autoFocus
                  value={draft1}
                  onChange={(e) => setDraft1(e.target.value)}
                  data-testid="welcome-name-1"
                />
                <span className="names-amp" aria-hidden="true">
                  &amp;
                </span>
                <input
                  type="text"
                  className="input-paper"
                  placeholder="Nombre de tu pareja"
                  aria-label="Nombre de la persona 2"
                  value={draft2}
                  onChange={(e) => setDraft2(e.target.value)}
                  data-testid="welcome-name-2"
                />
              </div>

              <button
                type="submit"
                className="btn-gold btn-lg names-continue-btn"
                data-testid="welcome-names-continue"
              >
                Continuar
              </button>
            </form>

            <div className="welcome-footer-skip">
              <button
                type="button"
                className="btn-link-cream"
                onClick={handleSkipDirect}
              >
                {isReopening ? 'Volver al cuaderno →' : 'Entrar directo →'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div
              className={`wax-envelope ${unfolded ? 'is-open' : ''}`}
              onClick={!unfolded ? handleOpenSeal : undefined}
              role={!unfolded ? 'button' : undefined}
              tabIndex={!unfolded ? 0 : undefined}
              aria-label={!unfolded ? 'Abrir sobre' : undefined}
              onKeyDown={(e) => {
                if (!unfolded && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleOpenSeal();
                }
              }}
              data-testid="welcome-wax-envelope"
            >
              <div className="envelope-back" aria-hidden="true" />
              <div className="envelope-flap" aria-hidden="true" />

              <div className="envelope-letter">
                <div className="letter-inner">
                  <p className="letter-to">{recipientLine}</p>
                  <h1 className="letter-heading">Recap 2026 · Plan 2027</h1>
                  <p className="letter-body">
                    Un espacio para guardar lo mejor del 2026 y diseñar juntos
                    sus metas, viajes, deseos y planes del 2027.
                  </p>
                  <p className="letter-note">
                    Guardado privado en tu navegador · Descargable en láminas y PDF.
                  </p>
                  <div className="letter-actions">
                    <button
                      type="button"
                      className="btn-gold btn-lg btn-open-cta"
                      onClick={onEnter}
                      data-testid="welcome-open-cta"
                    >
                      ABRIR
                    </button>
                  </div>
                </div>
              </div>

              <div className="envelope-front" aria-hidden={unfolded}>
                <div className="envelope-front-label">
                  <h2>{recipientLine}</h2>
                  <p>Toca el sello para abrir</p>
                </div>
                <button
                  type="button"
                  className="wax-seal"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenSeal();
                  }}
                  aria-label="Abrir sello"
                  data-testid="welcome-wax-seal"
                >
                  <span className="wax-seal-monogram">
                    {formatCoupleMonogram(activeNames)}
                  </span>
                  <span className="wax-seal-sub">ABRIR</span>
                </button>
              </div>
            </div>

            <div className="welcome-footer-skip">
              <button
                type="button"
                className="btn-link-cream"
                onClick={() => {
                  setUnfolded(false);
                  setStep('names');
                }}
              >
                ← Cambiar nombres
              </button>
              {!unfolded && (
                <button
                  type="button"
                  className="btn-link-cream"
                  onClick={onEnter}
                >
                  Entrar directo →
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
