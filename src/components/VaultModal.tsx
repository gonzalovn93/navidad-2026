import { FormEvent, useEffect, useState } from 'react';
import { PlanState } from '../types/plan';
import { unlockEncryptedVault } from '../utils/vaultCrypto';

interface VaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlocked: (decrypted: PlanState) => void;
}

export function VaultModal({ isOpen, onClose, onUnlocked }: VaultModalProps) {
  const [passcode, setPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPasscode('');
      setErrorMsg(null);
      setBusy(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const decrypted = await unlockEncryptedVault(passcode);
      onUnlocked(decrypted);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo abrir el cuaderno.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vault-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet vault-modal-sheet" data-testid="vault-modal">
        <div className="modal-header">
          <div>
            <span className="section-pill dark-pill">🔑 Acceso privado</span>
            <h2 id="vault-modal-title">Abrir nuestro plan guardado</h2>
            <p className="card-subtitle">
              Ingresa tu clave para cargar el cuaderno en este dispositivo.
            </p>
          </div>
          <button
            type="button"
            className="btn-icon-soft"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            ✕
          </button>
        </div>

        <form className="vault-form" onSubmit={handleSubmit}>
          <div className="vault-input-row">
            <input
              type={showPass ? 'text' : 'password'}
              className="input-paper"
              autoFocus
              autoComplete="off"
              placeholder="Ingresa tu clave..."
              aria-label="Clave de acceso"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              data-testid="vault-passcode-input"
            />
            <button
              type="button"
              className="btn-ghost-dark btn-sm"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Ocultar clave' : 'Mostrar clave'}
            >
              {showPass ? '🙈' : '👁️'}
            </button>
          </div>

          {errorMsg && (
            <div className="export-toast is-error" role="alert">
              {errorMsg}
            </div>
          )}

          <div className="vault-actions-row">
            <button type="button" className="btn-ghost-dark" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-gold"
              disabled={busy || !passcode.trim()}
              data-testid="vault-submit-btn"
            >
              {busy ? 'Abriendo...' : 'ABRIR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
