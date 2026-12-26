import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { formatCoupleSlug } from '../data/defaultData';
import { PlanState } from '../types/plan';
import {
  downloadTextFile,
  generatePlanMarkdown,
  parseBackupJson,
  serializeBackupJson,
} from '../utils/exportMarkdown';
import {
  canvasToPngBlob,
  KeepsakeAspect,
  KeepsakeKind,
  KeepsakeTheme,
  renderKeepsakeCanvas,
} from '../utils/keepsakeCanvas';

interface ExportModalProps {
  isOpen: boolean;
  state: PlanState;
  hideBudgetInPrint: boolean;
  onHideBudgetChange: (next: boolean) => void;
  onPrintKeepsake: () => void;
  onClose: () => void;
  onImportState: (restored: PlanState) => void;
}

const SLIDE_META: Array<{
  key: KeepsakeKind;
  emoji: string;
  label: string;
  sub: string;
}> = [
  {
    key: 'recap',
    emoji: '✨',
    label: 'Nuestro 2026',
    sub: 'Top 4 y recuerdos',
  },
  {
    key: 'plan2027',
    emoji: '🗺️',
    label: 'Plan & Viajes 2027',
    sub: 'Metas y destinos',
  },
  {
    key: 'wishes',
    emoji: '⭐',
    label: 'Deseos 2027',
    sub: 'Frasco de estrellas',
  },
];

export function ExportModal({
  isOpen,
  state,
  hideBudgetInPrint,
  onHideBudgetChange,
  onPrintKeepsake,
  onClose,
  onImportState,
}: ExportModalProps) {
  const [kind, setKind] = useState<KeepsakeKind>('recap');
  const [theme, setTheme] = useState<KeepsakeTheme>('cream');
  const [aspect, setAspect] = useState<KeepsakeAspect>('story');
  const [busyDownload, setBusyDownload] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
  const jsonFilename = `${slug}-respaldo.json`;

  const canNativeShareFiles = useMemo(() => {
    if (typeof navigator === 'undefined' || !navigator.canShare) return false;
    try {
      const testFile = new File(['x'], 'test.png', { type: 'image/png' });
      return navigator.canShare({ files: [testFile] });
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Paint live visual preview directly to the preview canvas for instant 0ms switching
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const paint = async () => {
      const offscreen = await renderKeepsakeCanvas(state, {
        kind,
        theme,
        aspect,
        hideBudget: hideBudgetInPrint,
      });
      if (cancelled) return;
      const target = previewCanvasRef.current;
      if (!target) return;
      target.width = offscreen.width;
      target.height = offscreen.height;
      const ctx = target.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, target.width, target.height);
        ctx.drawImage(offscreen, 0, 0);
      }
    };

    void paint();

    return () => {
      cancelled = true;
    };
  }, [isOpen, state, kind, theme, aspect, hideBudgetInPrint]);

  if (!isOpen) return null;

  const triggerPngDownload = (blob: Blob | null, canvas: HTMLCanvasElement, filename: string) => {
    const a = document.createElement('a');
    if (blob) {
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    } else {
      a.href = canvas.toDataURL('image/png');
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleDownloadSinglePng = async (useNativeShare = false) => {
    if (busyDownload) return;
    setBusyDownload(true);
    try {
      const canvas = await renderKeepsakeCanvas(state, {
        kind,
        theme,
        aspect,
        hideBudget: hideBudgetInPrint,
      });
      const blob = await canvasToPngBlob(canvas);
      const filename = `${slug}-${kind}-${aspect}.png`;

      if (useNativeShare && blob && navigator.share) {
        const file = new File([blob], filename, { type: 'image/png' });
        await navigator.share({
          files: [file],
          title: 'Recap 2026 · Plan 2027',
        });
        setStatusMessage({
          type: 'ok',
          text: 'Lámina lista para guardar o compartir.',
        });
      } else {
        triggerPngDownload(blob, canvas, filename);
        setStatusMessage({
          type: 'ok',
          text: `Lámina ${filename} guardada.`,
        });
      }
    } catch {
      // User cancelled share sheet or error
    } finally {
      setBusyDownload(false);
    }
  };

  const handleDownloadAllThree = async () => {
    if (busyDownload) return;
    setBusyDownload(true);
    try {
      const kinds: KeepsakeKind[] = ['recap', 'plan2027', 'wishes'];
      for (let i = 0; i < kinds.length; i++) {
        const k = kinds[i];
        const canvas = await renderKeepsakeCanvas(state, {
          kind: k,
          theme,
          aspect,
          hideBudget: hideBudgetInPrint,
        });
        const blob = await canvasToPngBlob(canvas);
        triggerPngDownload(blob, canvas, `${slug}-0${i + 1}-${k}.png`);
        await new Promise((r) => window.setTimeout(r, 220));
      }
      setStatusMessage({
        type: 'ok',
        text: 'Las 3 láminas se descargaron en alta resolución.',
      });
    } finally {
      setBusyDownload(false);
    }
  };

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
        text: 'Texto copiado para pegar en Notion.',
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
      text: `Archivo ${jsonFilename} guardado para compartir o respaldar.`,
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
        text: 'Plan cargado con éxito en este dispositivo.',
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
      <div className="modal-sheet keepsake-studio-sheet">
        <div className="modal-header">
          <div>
            <span className="section-pill dark-pill">✨ Recuerdo en Pareja</span>
            <h2 id="export-modal-title">Guardar y Compartir Nuestro Plan</h2>
            <p className="card-subtitle">
              Descarguen sus láminas listas para Fotos, WhatsApp o Stories, o guarden el cuaderno completo en PDF.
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

        <div className="keepsake-studio-grid">
          {/* Left: Live Stationery Preview */}
          <div className="keepsake-preview-stage">
            <div
              className={`keepsake-preview-frame is-${aspect}`}
              data-testid="keepsake-live-preview"
            >
              <canvas
                ref={previewCanvasRef}
                className="keepsake-preview-img"
                aria-label="Vista previa de lámina de recuerdo"
              />
            </div>
          </div>

          {/* Right: Customization & Download Controls */}
          <div className="keepsake-controls-col">
            <div className="keepsake-control-block">
              <span className="keepsake-control-label">1. Elige la lámina</span>
              <div className="keepsake-slides-picker">
                {SLIDE_META.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    className={`keepsake-slide-btn ${
                      kind === s.key ? 'is-active' : ''
                    }`}
                    onClick={() => setKind(s.key)}
                    data-testid={`keepsake-kind-${s.key}`}
                  >
                    <span className="slide-btn-title">
                      {s.emoji} {s.label}
                    </span>
                    <span className="slide-btn-sub">{s.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="keepsake-split-controls">
              <div className="keepsake-control-block">
                <span className="keepsake-control-label">2. Estilo de papel</span>
                <div className="keepsake-pill-duo">
                  <button
                    type="button"
                    className={`seg-btn ${theme === 'cream' ? 'is-active' : ''}`}
                    onClick={() => setTheme('cream')}
                    data-testid="keepsake-theme-cream"
                  >
                    📜 Crema &amp; Oro
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${theme === 'pine' ? 'is-active' : ''}`}
                    onClick={() => setTheme('pine')}
                    data-testid="keepsake-theme-pine"
                  >
                    🌲 Bosque &amp; Luz
                  </button>
                </div>
              </div>

              <div className="keepsake-control-block">
                <span className="keepsake-control-label">3. Formato</span>
                <div className="keepsake-pill-duo">
                  <button
                    type="button"
                    className={`seg-btn ${aspect === 'story' ? 'is-active' : ''}`}
                    onClick={() => setAspect('story')}
                    data-testid="keepsake-aspect-story"
                  >
                    📱 Story (9:16)
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${aspect === 'portrait' ? 'is-active' : ''}`}
                    onClick={() => setAspect('portrait')}
                    data-testid="keepsake-aspect-portrait"
                  >
                    🖼️ Postal (4:5)
                  </button>
                </div>
              </div>
            </div>

            <label className="keepsake-privacy-toggle">
              <input
                type="checkbox"
                checked={hideBudgetInPrint}
                onChange={(e) => onHideBudgetChange(e.target.checked)}
              />
              <div>
                <strong>🙈 Ocultar presupuesto en dólares ($)</strong>
                <span>
                  Ideal para compartir sus rutas en Stories o con amigos sin mostrar montos.
                </span>
              </div>
            </label>

            <div className="keepsake-primary-ctas">
              {canNativeShareFiles && (
                <button
                  type="button"
                  className="btn-gold btn-full"
                  disabled={busyDownload}
                  onClick={() => void handleDownloadSinglePng(true)}
                >
                  📲 Compartir o Guardar en Fotos
                </button>
              )}

              <button
                type="button"
                className={canNativeShareFiles ? 'btn-pine btn-full' : 'btn-gold btn-full'}
                disabled={busyDownload}
                onClick={() => void handleDownloadSinglePng(false)}
                data-testid="download-keepsake-png-btn"
              >
                {busyDownload
                  ? 'Generando alta resolución...'
                  : '⬇️ Descargar esta lámina (PNG)'}
              </button>

              <div className="keepsake-secondary-ctas">
                <button
                  type="button"
                  className="btn-pine"
                  disabled={busyDownload}
                  onClick={() => void handleDownloadAllThree()}
                  data-testid="download-all-keepsakes-btn"
                >
                  ✨ Pack de 3 láminas
                </button>

                <button
                  type="button"
                  className="btn-ghost-dark"
                  onClick={onPrintKeepsake}
                  data-testid="print-keepsake-pdf-btn"
                >
                  📖 Cuaderno PDF (Imprimir)
                </button>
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

            {/* Collapsible Power-User / Partner Transfer Drawer */}
            <details className="export-advanced-details">
              <summary>
                💌 Pasar plan a tu pareja, Notion (.md) o respaldo (.json)
              </summary>
              <div className="export-advanced-body">
                <p className="card-subtitle">
                  Para abrir este mismo plan en el celular de tu pareja, guarda el archivo <strong>.json</strong>, mándaselo por WhatsApp y cárgalo aquí con <strong>Cargar archivo</strong>.
                </p>

                <div className="json-pair-btns">
                  <button
                    type="button"
                    className="btn-ghost-dark btn-sm"
                    onClick={handleExportJson}
                    data-testid="export-json-btn"
                  >
                    💾 Guardar archivo .json
                  </button>
                  <button
                    type="button"
                    className="btn-ghost-dark btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="import-json-btn"
                  >
                    📂 Cargar archivo .json
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={handleImportFile}
                  />
                </div>

                <div className="json-pair-btns">
                  <button
                    type="button"
                    className="btn-ghost-dark btn-sm"
                    onClick={handleCopyMarkdown}
                    data-testid="copy-md-btn"
                  >
                    {copied ? '✅ Copiado para Notion' : '📋 Copiar para Notion'}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost-dark btn-sm"
                    onClick={handleDownloadMd}
                    data-testid="download-md-btn"
                  >
                    ⬇️ Descargar .md
                  </button>
                </div>

                <div className="markdown-preview-wrap">
                  <div className="preview-label-bar">
                    <span>Vista previa Notion · {mdFilename}</span>
                    <span>{markdown.split('\n').length} líneas</span>
                  </div>
                  <pre className="markdown-preview" data-testid="markdown-preview">
                    {markdown}
                  </pre>
                </div>
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
