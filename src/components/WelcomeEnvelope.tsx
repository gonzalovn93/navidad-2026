import { useState } from 'react';
import {
  formatCoupleLabel,
  formatCoupleMonogram,
  hasCustomCoupleNames,
} from '../data/defaultData';

interface WelcomeEnvelopeProps {
  coupleNames?: [string, string];
  onCoupleNamesChange: (next: [string, string]) => void;
  onEnter: () => void;
}

export function WelcomeEnvelope({
  coupleNames,
  onCoupleNamesChange,
  onEnter,
}: WelcomeEnvelopeProps) {
  const [unfolded, setUnfolded] = useState(false);

  const isCustom = hasCustomCoupleNames(coupleNames);
  const name1 =
    coupleNames?.[0] && coupleNames[0] !== 'Persona 1' ? coupleNames[0] : '';
  const name2 =
    coupleNames?.[1] && coupleNames[1] !== 'Persona 2' ? coupleNames[1] : '';

  const coupleTitle = isCustom
    ? `Para ${formatCoupleLabel(coupleNames)}`
    : 'Cuaderno en Pareja';

  const handleOpen = () => {
    if (!unfolded) {
      setUnfolded(true);
    }
  };

  return (
    <div
      className="welcome-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Tarjeta de bienvenida Recap 2026 y Plan 2027"
    >
      <div className={`envelope-shell ${unfolded ? 'is-unfolded' : ''}`}>
        <div className="welcome-kicker">Cierre de año · En pareja</div>

        <div
          className={`wax-envelope ${unfolded ? 'is-open' : ''}`}
          onClick={!unfolded ? handleOpen : undefined}
          role={!unfolded ? 'button' : undefined}
          tabIndex={!unfolded ? 0 : undefined}
          aria-label={!unfolded ? 'Abrir sobre de bienvenida' : undefined}
          onKeyDown={(e) => {
            if (!unfolded && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              handleOpen();
            }
          }}
        >
          <div className="envelope-back" aria-hidden="true" />
          <div className="envelope-flap" aria-hidden="true" />

          <div className="envelope-letter">
            <div className="letter-inner">
              <div className="letter-ornament">✦</div>
              <p className="letter-to">{coupleTitle}</p>
              <h1 className="letter-heading">Recap 2026 · Plan 2027</h1>
              <p className="letter-body">
                Un espacio para guardar lo mejor del 2026 y diseñar juntos
                sus metas, viajes, deseos y planes del 2027.
              </p>

              <div
                className="envelope-names-box"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="envelope-names-label">
                  ✨ Personalicen sus nombres
                </span>
                <div className="envelope-names-inputs">
                  <input
                    type="text"
                    className="input-paper input-compact"
                    placeholder="Nombre 1 (ej. Nico)"
                    aria-label="Nombre de la persona 1"
                    value={name1}
                    onChange={(e) =>
                      onCoupleNamesChange([
                        e.target.value || 'Persona 1',
                        coupleNames?.[1] || 'Persona 2',
                      ])
                    }
                  />
                  <span className="names-amp">&amp;</span>
                  <input
                    type="text"
                    className="input-paper input-compact"
                    placeholder="Nombre 2 (ej. Sofi)"
                    aria-label="Nombre de la persona 2"
                    value={name2}
                    onChange={(e) =>
                      onCoupleNamesChange([
                        coupleNames?.[0] || 'Persona 1',
                        e.target.value || 'Persona 2',
                      ])
                    }
                  />
                </div>
              </div>

              <p className="letter-note">
                Guardado privado en tu navegador · Exportable a Notion y Markdown.
              </p>
              <div className="letter-actions">
                <button
                  type="button"
                  className="btn-gold btn-lg"
                  onClick={onEnter}
                >
                  Comenzar
                </button>
              </div>
            </div>
          </div>

          <div className="envelope-front" aria-hidden={unfolded}>
            <div className="envelope-front-label">
              <span className="envelope-badge">2026 → 2027</span>
              <h2>{coupleTitle}</h2>
              <p>Toca el sello de lacre para abrir</p>
            </div>
            <button
              type="button"
              className="wax-seal"
              onClick={(e) => {
                e.stopPropagation();
                handleOpen();
              }}
              aria-label="Abrir sello de lacre"
            >
              <span className="wax-seal-monogram">
                {formatCoupleMonogram(coupleNames)}
              </span>
              <span className="wax-seal-sub">Abrir</span>
            </button>
          </div>
        </div>

        {!unfolded && (
          <div className="welcome-footer-skip">
            <button type="button" className="btn-link-cream" onClick={onEnter}>
              Entrar directo →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
