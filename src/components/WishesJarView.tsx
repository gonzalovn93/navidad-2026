import { useEffect, useState } from 'react';
import {
  displayPerson,
  formatCoupleLabel,
  generateId,
  hasCustomCoupleNames,
  PEOPLE,
  WISH_CATEGORIES,
} from '../data/defaultData';
import { Person, WishCategory, WishStar } from '../types/plan';
import { AutoTextarea } from './AutoTextarea';

interface WishesJarViewProps {
  wishes: WishStar[];
  coupleNames?: [string, string];
  isEditMode: boolean;
  onChange: (next: WishStar[]) => void;
}

interface WishSlot {
  id: string;
  author: Person;
  category: WishCategory;
}

function pickStarPosition(existingCount: number): {
  x: number;
  y: number;
  rotation: number;
  scale: number;
} {
  const slots = [
    { x: 34, y: 68 },
    { x: 64, y: 72 },
    { x: 48, y: 54 },
    { x: 38, y: 42 },
    { x: 60, y: 46 },
    { x: 28, y: 56 },
    { x: 70, y: 60 },
    { x: 50, y: 76 },
    { x: 45, y: 38 },
    { x: 66, y: 38 },
    { x: 32, y: 78 },
    { x: 55, y: 62 },
  ];
  const base = slots[existingCount % slots.length];
  const jitterX = ((existingCount * 17) % 9) - 4;
  const jitterY = ((existingCount * 13) % 7) - 3;
  return {
    x: Math.max(24, Math.min(76, base.x + jitterX)),
    y: Math.max(35, Math.min(82, base.y + jitterY)),
    rotation: ((existingCount * 31) % 36) - 18,
    scale: 0.92 + ((existingCount * 7) % 18) / 100,
  };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCanvasStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function WishesJarView({
  wishes,
  coupleNames,
  isEditMode,
  onChange,
}: WishesJarViewProps) {
  const [newSlot, setNewSlot] = useState<WishSlot>(() => ({
    id: generateId('wish'),
    author: 'Los dos',
    category: 'Amor',
  }));
  const [selectedId, setSelectedId] = useState<string | null>(
    wishes[0]?.id ?? null
  );
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [editingWishId, setEditingWishId] = useState<string | null>(null);

  useEffect(() => {
    if (isEditMode) {
      setEditingWishId(null);
    }
  }, [isEditMode]);

  const selectedWish =
    wishes.find((w) => w.id === selectedId) ?? wishes[0] ?? null;

  const updateWish = (id: string, patch: Partial<WishStar>) => {
    const now = Date.now();
    onChange(
      wishes.map((w) =>
        w.id === id ? { ...w, ...patch, isSample: false, updatedAt: now } : w
      )
    );
  };

  const promoteSlot = (initialText: string) => {
    const pos = pickStarPosition(wishes.length);
    const created: WishStar = {
      id: newSlot.id,
      text: initialText,
      author: newSlot.author,
      category: newSlot.category,
      createdAt: new Date().toISOString().slice(0, 10),
      ...pos,
      isSample: false,
      updatedAt: Date.now(),
    };
    onChange([...wishes, created]);
    setSelectedId(created.id);
    setJustAddedId(created.id);
    setNewSlot((prev) => ({
      ...prev,
      id: generateId('wish'),
    }));
    window.setTimeout(() => setJustAddedId(null), 900);
  };

  const handleQuickAddWish = () => {
    const id = generateId('wish');
    const pos = pickStarPosition(wishes.length);
    const created: WishStar = {
      id,
      text: '',
      author: 'Los dos',
      category: 'Amor',
      createdAt: new Date().toISOString().slice(0, 10),
      ...pos,
      isSample: false,
      updatedAt: Date.now(),
    };
    onChange([...wishes, created]);
    setSelectedId(id);
    setJustAddedId(id);
    setEditingWishId(id);
    window.setTimeout(() => setJustAddedId(null), 900);
  };

  const deleteWish = (id: string) => {
    const next = wishes.filter((w) => w.id !== id);
    onChange(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? null);
    }
    if (editingWishId === id) {
      setEditingWishId(null);
    }
  };

  const pickRandomWish = () => {
    if (wishes.length === 0) return;
    if (wishes.length === 1) {
      setSelectedId(wishes[0].id);
      return;
    }
    const pool = wishes.filter((w) => w.id !== selectedWish?.id);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setSelectedId(chosen.id);
  };

  const handleDownloadPostcard = () => {
    setDownloadingPng(true);
    try {
      const width = 1200;
      const height = 1500;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#0E2923');
      bg.addColorStop(0.55, '#15382F');
      bg.addColorStop(1, '#0C221D');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const bokehCoords = [
        [140, 150, 72],
        [1040, 180, 88],
        [240, 420, 56],
        [980, 480, 64],
        [600, 390, 210],
      ];
      bokehCoords.forEach(([bx, by, br]) => {
        const g = ctx.createRadialGradient(bx, by, 4, bx, by, br);
        g.addColorStop(0, 'rgba(223, 177, 91, 0.24)');
        g.addColorStop(1, 'rgba(223, 177, 91, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.strokeStyle = '#DFB15B';
      ctx.lineWidth = 4;
      ctx.strokeRect(42, 42, width - 84, height - 84);
      ctx.strokeStyle = 'rgba(223, 177, 91, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(56, 56, width - 112, height - 112);

      const coupleSubtitle = hasCustomCoupleNames(coupleNames)
        ? formatCoupleLabel(coupleNames)
        : 'Nuestro Plan 2027';

      ctx.textAlign = 'center';
      ctx.fillStyle = '#DFB15B';
      ctx.font = '600 24px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
      ctx.fillText(
        `✦  RECAP 2026 · PLAN 2027  ·  ${coupleSubtitle.toUpperCase()}  ✦`,
        width / 2,
        122
      );

      ctx.fillStyle = '#FDF7EC';
      ctx.font = 'bold 56px "Fraunces", Georgia, serif';
      ctx.fillText('Cápsula de Deseos 2027', width / 2, 194);

      ctx.fillStyle = '#E8CF96';
      ctx.font = 'italic 30px "Fraunces", Georgia, serif';
      ctx.fillText(coupleSubtitle, width / 2, 240);

      const jarCx = width / 2;
      const jarTop = 290;
      const jarW = 290;
      const jarH = 315;

      const jarGlow = ctx.createRadialGradient(
        jarCx,
        jarTop + jarH * 0.6,
        15,
        jarCx,
        jarTop + jarH * 0.6,
        175
      );
      jarGlow.addColorStop(0, 'rgba(246, 206, 114, 0.42)');
      jarGlow.addColorStop(1, 'rgba(246, 206, 114, 0)');
      ctx.fillStyle = jarGlow;
      ctx.beginPath();
      ctx.arc(jarCx, jarTop + jarH * 0.58, 175, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(253, 247, 236, 0.1)';
      ctx.strokeStyle = 'rgba(253, 247, 236, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(jarCx - jarW / 2, jarTop + 44, jarW, jarH - 44, 52);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#DFB15B';
      ctx.beginPath();
      ctx.roundRect(jarCx - 98, jarTop, 196, 36, 12);
      ctx.fill();

      ctx.fillStyle = '#A63434';
      ctx.fillRect(jarCx - 104, jarTop + 36, 208, 18);

      const starsToDraw = wishes.slice(0, 14);
      starsToDraw.forEach((star, idx) => {
        const sx = jarCx - jarW / 2 + 46 + ((star.x - 20) / 60) * (jarW - 92);
        const sy = jarTop + 88 + ((star.y - 30) / 55) * (jarH - 120);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate((star.rotation * Math.PI) / 180);
        drawCanvasStar(ctx, 0, 0, 17 + (idx % 3) * 2, 8, 5);
        ctx.fillStyle = idx % 2 === 0 ? '#F3CE78' : '#DFB15B';
        ctx.fill();
        ctx.strokeStyle = '#FFF5D6';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      });

      const cardX = 96;
      const cardY = 646;
      const cardW = width - 192;
      const cardH = 720;

      ctx.fillStyle = '#FDF7EC';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 24);
      ctx.fill();
      ctx.strokeStyle = '#DFB15B';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#163B32';
      ctx.font = 'bold 28px "Fraunces", Georgia, serif';
      ctx.fillText(
        `Nuestras estrellas guardadas (${wishes.length})`,
        cardX + 46,
        cardY + 58
      );

      ctx.strokeStyle = 'rgba(22, 59, 50, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cardX + 46, cardY + 76);
      ctx.lineTo(cardX + cardW - 46, cardY + 76);
      ctx.stroke();

      let cursorY = cardY + 120;
      const maxY = cardY + cardH - 42;
      const shownWishes = wishes.slice(0, 7);

      if (shownWishes.length === 0) {
        ctx.fillStyle = '#4A635B';
        ctx.font = 'italic 24px Georgia, serif';
        ctx.fillText(
          'Cápsula lista para los deseos del 2027.',
          cardX + 46,
          cursorY + 20
        );
      } else {
        shownWishes.forEach((w) => {
          if (cursorY > maxY - 56) return;
          drawCanvasStar(ctx, cardX + 60, cursorY - 7, 10, 4.5, 5);
          ctx.fillStyle = '#DFB15B';
          ctx.fill();

          ctx.fillStyle = '#142F27';
          ctx.font = '500 22px "Plus Jakarta Sans", "Segoe UI", sans-serif';
          const wrapped = wrapCanvasText(
            ctx,
            `“${w.text}”`,
            cardW - 135
          ).slice(0, 2);
          wrapped.forEach((line, li) => {
            ctx.fillText(line, cardX + 84, cursorY + li * 28);
          });

          ctx.fillStyle = '#8F3030';
          ctx.font = '600 17px "Plus Jakarta Sans", "Segoe UI", sans-serif';
          ctx.fillText(
            `${displayPerson(w.author, coupleNames)}  ·  ${w.category}`,
            cardX + 84,
            cursorY + wrapped.length * 28 + 2
          );
          cursorY += wrapped.length * 28 + 38;
        });

        if (wishes.length > shownWishes.length) {
          ctx.fillStyle = '#4A635B';
          ctx.font = 'italic 19px Georgia, serif';
          ctx.fillText(
            `+ ${wishes.length - shownWishes.length} deseos más guardados en nuestra cápsula...`,
            cardX + 84,
            Math.min(cursorY + 8, maxY)
          );
        }
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#E8CF96';
      ctx.font = 'italic 22px "Fraunces", Georgia, serif';
      ctx.fillText(`Recap 2026 · Plan 2027 · ${coupleSubtitle}`, width / 2, height - 76);

      const triggerDownload = (url: string, revoke: boolean) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'postal-deseos-2027.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (revoke) {
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
      };

      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((blob) => {
          if (blob) {
            triggerDownload(URL.createObjectURL(blob), true);
          } else {
            triggerDownload(canvas.toDataURL('image/png'), false);
          }
          setDownloadingPng(false);
        }, 'image/png');
      } else {
        triggerDownload(canvas.toDataURL('image/png'), false);
        setDownloadingPng(false);
      }
    } catch {
      setDownloadingPng(false);
    }
  };

  return (
    <div className="section-stack">
      <header className="section-intro">
        <span className="section-pill">Etapa 4 · Deseos 2027</span>
        <h2>Cápsula de Deseos 2027</h2>
        <p>
          {isEditMode
            ? 'Cada deseo nuevo cae como estrella al frasco al instante.'
            : 'Toca cualquier estrella del frasco para leerla o guarda la postal en imagen.'}
        </p>
      </header>

      <div className="wishes-layout">
        {/* Left: Glowing Christmas Glass Jar */}
        <section
          className="jar-stage-card"
          aria-label="Frasco navideño de deseos 2027"
        >
          <div className="jar-top-actions">
            <span className="jar-counter-pill">
              ⭐ {wishes.length} {wishes.length === 1 ? 'estrella' : 'estrellas'}
            </span>
            <div className="jar-btn-row">
              <button
                type="button"
                className="btn-ghost-cream btn-sm"
                onClick={pickRandomWish}
                disabled={wishes.length === 0}
              >
                ✨ Sacar al azar
              </button>
              <button
                type="button"
                className="btn-gold btn-sm"
                onClick={handleDownloadPostcard}
                disabled={downloadingPng}
              >
                {downloadingPng ? 'Generando...' : '📸 Guardar postal PNG'}
              </button>
            </div>
          </div>

          <div className="jar-visual-wrap">
            <svg className="jar-svg" viewBox="0 0 320 390" aria-hidden="true">
              <defs>
                <radialGradient id="jarWarmGlow" cx="50%" cy="62%" r="48%">
                  <stop offset="0%" stopColor="#F8D882" stopOpacity="0.45" />
                  <stop offset="60%" stopColor="#DFB15B" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#0E2923" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="lidGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#B88836" />
                  <stop offset="45%" stopColor="#F1CC7B" />
                  <stop offset="100%" stopColor="#B88836" />
                </linearGradient>
                <linearGradient
                  id="glassTint"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#FDF7EC" stopOpacity="0.24" />
                  <stop offset="50%" stopColor="#DFB15B" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#FDF7EC" stopOpacity="0.16" />
                </linearGradient>
              </defs>

              <circle cx="160" cy="225" r="146" fill="url(#jarWarmGlow)" />
              <circle cx="48" cy="110" r="3" fill="#F5D487" opacity="0.7" />
              <circle cx="274" cy="130" r="2.5" fill="#F5D487" opacity="0.65" />
              <circle cx="38" cy="272" r="2" fill="#FDF7EC" opacity="0.55" />
              <circle cx="284" cy="255" r="3" fill="#F5D487" opacity="0.6" />

              <rect
                x="92"
                y="24"
                width="136"
                height="28"
                rx="10"
                fill="url(#lidGold)"
              />
              <rect
                x="104"
                y="50"
                width="112"
                height="14"
                rx="4"
                fill="#9D7128"
              />

              <rect
                x="96"
                y="60"
                width="128"
                height="16"
                rx="6"
                fill="#A63434"
              />
              <path
                d="M160 68 C142 50, 120 58, 130 74 C136 82, 152 76, 160 68 Z"
                fill="#C44242"
              />
              <path
                d="M160 68 C178 50, 200 58, 190 74 C184 82, 168 76, 160 68 Z"
                fill="#C44242"
              />
              <circle cx="160" cy="68" r="7" fill="#DFB15B" />

              <path
                d="M96 76 C70 90, 52 114, 52 152 L52 316 C52 348, 76 368, 110 368 L210 368 C244 368, 268 348, 268 316 L268 152 C268 114, 250 90, 224 76 Z"
                fill="url(#glassTint)"
                stroke="rgba(253, 247, 236, 0.58)"
                strokeWidth="3"
              />

              <path
                d="M74 146 L74 304 C74 320, 82 334, 96 340"
                fill="none"
                stroke="rgba(253, 247, 236, 0.38)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M248 164 L248 258"
                fill="none"
                stroke="rgba(253, 247, 236, 0.22)"
                strokeWidth="3"
                strokeLinecap="round"
              />

              <g transform="translate(212, 82) rotate(12)">
                <rect
                  x="0"
                  y="0"
                  width="54"
                  height="28"
                  rx="6"
                  fill="#FDF7EC"
                  stroke="#DFB15B"
                  strokeWidth="1.5"
                />
                <text
                  x="27"
                  y="18"
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#163B32"
                >
                  2027 ✨
                </text>
              </g>
            </svg>

            <div className="jar-stars-layer">
              {wishes.map((star, idx) => {
                const isSelected = selectedWish?.id === star.id;
                const isNew = justAddedId === star.id;
                return (
                  <button
                    key={star.id}
                    type="button"
                    className={`origami-star-btn ${isSelected ? 'is-selected' : ''} ${
                      isNew ? 'is-dropping' : ''
                    }`}
                    style={{
                      left: `${star.x}%`,
                      top: `${star.y}%`,
                      transform: `translate(-50%, -50%) rotate(${star.rotation}deg) scale(${
                        isSelected ? star.scale * 1.24 : star.scale
                      })`,
                      animationDelay: `${(idx % 5) * 0.45}s`,
                    }}
                    onClick={() => setSelectedId(star.id)}
                    aria-label={`Abrir deseo de ${displayPerson(star.author, coupleNames)}: ${star.text}`}
                    title={`${displayPerson(star.author, coupleNames)} · ${star.category}`}
                  >
                    <svg
                      viewBox="0 0 48 48"
                      width="44"
                      height="44"
                      aria-hidden="true"
                    >
                      <polygon
                        points="24,3 30,17 45,18 33.5,28 37,43 24,35 11,43 14.5,28 3,18 18,17"
                        fill={isSelected ? '#FFE394' : '#DFB15B'}
                        stroke="#FFF7DE"
                        strokeWidth="2"
                      />
                      <path
                        d="M24 3 L24 35 M3 18 L33.5 28 M45 18 L14.5 28"
                        stroke="rgba(130, 82, 18, 0.35)"
                        strokeWidth="1.2"
                      />
                    </svg>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Revealed Wish Card */}
          <div className="wish-reveal-box" data-testid="revealed-wish-card">
            {selectedWish ? (
              <>
                <div className="wish-reveal-meta">
                  <span
                    className={`person-pill person-${selectedWish.author
                      .toLowerCase()
                      .replace(' ', '-')}`}
                  >
                    {displayPerson(selectedWish.author, coupleNames)}
                  </span>
                  <span className="wish-cat-pill">✦ {selectedWish.category}</span>
                  {selectedWish.isSample && (
                    <span className="sample-tag">Ejemplo</span>
                  )}
                </div>
                <blockquote className="wish-reveal-quote pretty-copy">
                  “{selectedWish.text.trim() || 'Escribe tu deseo...'}”
                </blockquote>
                <div className="wish-reveal-footer">
                  <span className="wish-date">Cápsula 2027</span>
                  {isEditMode ? (
                    <button
                      type="button"
                      className="btn-icon-soft btn-danger-soft"
                      onClick={() => deleteWish(selectedWish.id)}
                      title="Quitar este deseo"
                      aria-label="Eliminar deseo seleccionado"
                    >
                      🗑️ Quitar
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-quick-edit"
                      onClick={() => setEditingWishId(selectedWish.id)}
                      aria-label="Editar deseo seleccionado"
                    >
                      ✏️ Editar
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="wish-empty-reveal">
                Sin estrellas aún. Agrega un deseo al lado.
              </p>
            )}
          </div>
        </section>

        {/* Right: Wishes List */}
        <div className="wishes-side-col">
          <section className="notebook-card">
            <div className="card-header-row">
              <div>
                <h3>✨ Nuestras estrellas ({wishes.length})</h3>
                <p className="card-subtitle">
                  {isEditMode
                    ? 'Escribe un deseo nuevo abajo para sumarlo al frasco.'
                    : 'Todos nuestros deseos guardados en la cápsula del 2027.'}
                </p>
              </div>
              {!isEditMode && (
                <button
                  type="button"
                  className="btn-ghost-dark btn-sm"
                  onClick={handleQuickAddWish}
                >
                  + Nuevo deseo
                </button>
              )}
            </div>

            <ul className="wish-live-list">
              {[
                ...wishes.map((w) => ({
                  isNew: false as const,
                  id: w.id,
                  wish: w,
                })),
                ...(isEditMode
                  ? [
                      {
                        isNew: true as const,
                        id: newSlot.id,
                        slot: newSlot,
                      },
                    ]
                  : []),
              ].map((row) => {
                const isNew = row.isNew;
                const wish = isNew ? null : row.wish;
                const authorVal = isNew ? row.slot.author : row.wish.author;
                const catVal = isNew ? row.slot.category : row.wish.category;
                const isSelected = !isNew && selectedWish?.id === row.id;
                const isCardEditing =
                  isEditMode || Boolean(wish && editingWishId === wish.id);

                if (!isCardEditing && wish) {
                  return (
                    <li key={wish.id}>
                      <div
                        className={`wish-read-card ${
                          isSelected ? 'is-selected' : ''
                        }`}
                        onClick={() => setSelectedId(wish.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedId(wish.id);
                          }
                        }}
                      >
                        <p className="wish-read-quote pretty-copy">
                          “{wish.text.trim() || 'Deseo sin texto'}”
                        </p>
                        <div className="wish-read-footer">
                          <div className="inline-btn-group">
                            <span
                              className={`person-pill person-${wish.author
                                .toLowerCase()
                                .replace(' ', '-')}`}
                            >
                              {displayPerson(wish.author, coupleNames)}
                            </span>
                            <span className="wish-cat-pill">
                              ✦ {wish.category}
                            </span>
                            {wish.isSample && (
                              <span className="sample-tag">Ejemplo</span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="btn-quick-edit"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(wish.id);
                              setEditingWishId(wish.id);
                            }}
                            aria-label={`Editar deseo: ${wish.text}`}
                            title="Editar deseo"
                          >
                            ✏️
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={row.id}
                    className={`wish-live-card ${
                      isNew ? 'wish-live-new' : ''
                    } ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      if (!isNew) setSelectedId(row.id);
                    }}
                  >
                    <AutoTextarea
                      rows={2}
                      autoFocus={!isNew && !wish?.text}
                      aria-label={
                        isNew ? 'Nuevo deseo 2027' : `Deseo de ${authorVal}`
                      }
                      placeholder={
                        isNew
                          ? '⭐ Escribe un deseo para el 2027... (se guarda y cae al frasco al escribir)'
                          : 'Deseo 2027...'
                      }
                      value={wish ? wish.text : ''}
                      onChange={(e) => {
                        if (isNew) {
                          if (e.target.value) {
                            promoteSlot(e.target.value);
                          }
                        } else if (wish) {
                          updateWish(wish.id, { text: e.target.value });
                        }
                      }}
                    />

                    <div className="wish-live-controls">
                      <select
                        className={`select-pill-sm person-${authorVal
                          .toLowerCase()
                          .replace(' ', '-')}`}
                        aria-label={
                          isNew ? 'Autor del nuevo deseo' : 'Autor del deseo'
                        }
                        value={authorVal}
                        onChange={(e) => {
                          const nextAuthor = e.target.value as Person;
                          if (isNew) {
                            setNewSlot((prev) => ({
                              ...prev,
                              author: nextAuthor,
                            }));
                          } else if (wish) {
                            updateWish(wish.id, { author: nextAuthor });
                          }
                        }}
                      >
                        {PEOPLE.map((p) => (
                          <option key={p} value={p}>
                            {displayPerson(p, coupleNames)}
                          </option>
                        ))}
                      </select>

                      <select
                        className="select-pill-sm quarter-pill"
                        aria-label={
                          isNew
                            ? 'Categoría del nuevo deseo'
                            : 'Categoría del deseo'
                        }
                        value={catVal}
                        onChange={(e) => {
                          const nextCat = e.target.value as WishCategory;
                          if (isNew) {
                            setNewSlot((prev) => ({
                              ...prev,
                              category: nextCat,
                            }));
                          } else if (wish) {
                            updateWish(wish.id, { category: nextCat });
                          }
                        }}
                      >
                        {WISH_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      {!isNew && wish && (
                        <>
                          <button
                            type="button"
                            className="btn-icon-soft btn-danger-soft"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteWish(wish.id);
                            }}
                            aria-label={`Eliminar deseo: ${wish.text}`}
                          >
                            🗑️
                          </button>
                          {!isEditMode && (
                            <button
                              type="button"
                              className="btn-done-inline"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingWishId(null);
                              }}
                            >
                              ✓ Listo
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
