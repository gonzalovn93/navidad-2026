import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { formatCoupleSlug } from '../data/defaultData';
import { PlanState } from '../types/plan';
import {
  downloadTextFile,
  generatePlanMarkdown,
  parseBackupJson,
  serializeBackupJson,
} from '../utils/exportMarkdown';

interface ExportModalProps {
  isOpen: boolean;
  state: PlanState;
  onClose: () => void;
  onImportState: (restored: PlanState) => void;
}

export function ExportModal({
  isOpen,
  state,
  onClose,
  onImportState,
}: ExportModalProps) {
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const markdown = useMemo(() => generatePlanMarkdown(state), [state]);
  const slug = useMemo(
    () => formatCoupleSlug(state.coupleNames),
    [state.coupleNames]
  );
  const mdFilename = `${slug}.md`;
  const jsonFilename = `${slug}-backup.json`;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyMarkdown = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(markdown);
      } else {
        const ta = document.createElement('textarea');
        ta.value = markdown;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setStatusMessage({
        type: 'ok',
        text: 'Markdown copiado al portapapeles.',
      });
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setStatusMessage({
        type: 'err',
        text: 'No se pudo copiar automáticamente. Descarga el archivo .md abajo.',
      });
    }
  };

  const handleDownloadMd = () => {
    downloadTextFile(mdFilename, markdown, 'text/markdown;charset=utf-8');
    setStatusMessage({
      type: 'ok',
      text: `Archivo ${mdFilename} descargado.`,
    });
  };

  const handleExportJson = () => {
    const json = serializeBackupJson(state);
    downloadTextFile(
      jsonFilename,
      json,
      'application/json;charset=utf-8'
    );
    setStatusMessage({
      type: 'ok',
      text: 'Respaldo .json exportado.',
    });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseBackupJson(text);
      onImportState(restored);
      setStatusMessage({
        type: 'ok',
        text: 'Respaldo importado con éxito.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'No pudimos leer ese archivo .json.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <div>
            <span className="section-pill dark-pill">📤 Notion &amp; GitHub</span>
            <h2 id="export-modal-title">Exportar Plan 2027</h2>
            <p className="card-subtitle">
              Vista previa en Markdown para Notion o GitHub y respaldo completo en JSON.
            </p>
          </div>
          <button
            type="button"
            className="btn-icon-soft"
            onClick={onClose}
            aria-label="Cerrar ventana de exportación"
          >
            ✕
          </button>
        </div>

        {/* 3 Primary Export / Backup Actions */}
        <div className="export-actions-grid">
          <button
            type="button"
            className="btn-gold"
            onClick={handleCopyMarkdown}
            data-testid="copy-md-btn"
          >
            {copied ? '✅ ¡Copiado para Notion!' : '📋 Copiar Markdown'}
          </button>

          <button
            type="button"
            className="btn-pine"
            onClick={handleDownloadMd}
            data-testid="download-md-btn"
          >
            ⬇️ Descargar {mdFilename}
          </button>

          <div className="json-pair-btns">
            <button
              type="button"
              className="btn-ghost-dark"
              onClick={handleExportJson}
              data-testid="export-json-btn"
            >
              💾 Exportar .json
            </button>
            <button
              type="button"
              className="btn-ghost-dark"
              onClick={() => fileInputRef.current?.click()}
              data-testid="import-json-btn"
            >
              📂 Importar .json
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={handleImportFile}
            />
          </div>
        </div>

        {statusMessage && (
          <div
            className={`export-toast ${
              statusMessage.type === 'err' ? 'is-error' : 'is-ok'
            }`}
            role="status"
          >
            {statusMessage.text}
          </div>
        )}

        <div className="markdown-preview-wrap">
          <div className="preview-label-bar">
            <span>Vista previa · {mdFilename}</span>
            <span>{markdown.split('\n').length} líneas</span>
          </div>
          <pre className="markdown-preview" data-testid="markdown-preview">
            {markdown}
          </pre>
        </div>
      </div>
    </div>
  );
}
