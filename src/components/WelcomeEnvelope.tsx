import { useState } from 'react';

interface WelcomeEnvelopeProps {
  onEnter: () => void;
}

export function WelcomeEnvelope({ onEnter }: WelcomeEnvelopeProps) {
  const [unfolded, setUnfolded] = useState(false);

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
      aria-label="Tarjeta de bienvenida de Navidad 2026"
    >
      <div className={`envelope-shell ${unfolded ? 'is-unfolded' : ''}`}>
        <div className="welcome-kicker">24 de diciembre · Navidad 2026</div>

        <div
          className={`wax-envelope ${unfolded ? 'is-open' : ''}`}
          onClick={!unfolded ? handleOpen : undefined}
          role={!unfolded ? 'button' : undefined}
          tabIndex={!unfolded ? 0 : undefined}
          aria-label={!unfolded ? 'Abrir sobre de Navidad para Gonza y Anita' : undefined}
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
              <p className="letter-to">Para Gonza y Anita · Navidad 2026</p>
              <h1 className="letter-heading">Nuestro Plan 2027</h1>
              <p className="letter-body">
                Un espacio para repasar lo mejor del 2026 y ordenar juntos
                nuestras metas, viajes y planes del 2027.
              </p>
              <p className="letter-note">
                Guardado automático local · Exportable a Notion y GitHub.
              </p>
              <div className="letter-actions">
                <button
                  type="button"
                  className="btn-gold btn-lg"
                  onClick={onEnter}
                >
                  Comenzar
                </button>
                <button
                  type="button"
                  className="btn-ghost-dark"
                  onClick={onEnter}
                >
                  Entrar directo →
                </button>
              </div>
            </div>
          </div>

          <div className="envelope-front" aria-hidden={unfolded}>
            <div className="envelope-front-label">
              <span className="envelope-badge">Navidad 2026</span>
              <h2>Para Gonza y Anita · Navidad 2026</h2>
              <p>Toca el sello para abrir</p>
            </div>
            <button
              type="button"
              className="wax-seal"
              onClick={(e) => {
                e.stopPropagation();
                handleOpen();
              }}
              aria-label="Abrir sello de lacre G y A"
            >
              <span className="wax-seal-monogram">G &amp; A</span>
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
