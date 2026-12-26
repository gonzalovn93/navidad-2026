import {
  AWARD_META,
  displayPerson,
  formatCoupleLabel,
  formatCoupleMonogram,
  formatMonthsList,
  GOAL_CATEGORIES,
  hasCustomCoupleNames,
  MONTHS_SHORT,
  TRIP_STATUS_META,
} from '../data/defaultData';
import { AwardKey, PlanState } from '../types/plan';

export type KeepsakeKind = 'recap' | 'plan2027' | 'wishes';
export type KeepsakeTheme = 'cream' | 'pine';
export type KeepsakeAspect = 'story' | 'portrait';

export interface KeepsakeRenderOptions {
  kind: KeepsakeKind;
  theme: KeepsakeTheme;
  aspect: KeepsakeAspect;
  hideBudget: boolean;
}

interface ThemePalette {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  dotColor: string;
  bokehAlpha: number;
  frameOuter: string;
  frameInner: string;
  sealBg: string;
  sealBorder: string;
  sealText: string;
  kicker: string;
  heading: string;
  subheading: string;
  cardBg: string;
  cardBorder: string;
  cardAltBg: string;
  inkPrimary: string;
  inkSecondary: string;
  accentGold: string;
  accentRose: string;
  pillBg: string;
  pillText: string;
  footer: string;
}

const PALETTES: Record<KeepsakeTheme, ThemePalette> = {
  cream: {
    bgTop: '#FFFDF9',
    bgMid: '#FAF2E4',
    bgBottom: '#F3E6CF',
    dotColor: 'rgba(21, 57, 48, 0.055)',
    bokehAlpha: 0.16,
    frameOuter: '#C89B46',
    frameInner: 'rgba(21, 57, 48, 0.18)',
    sealBg: '#153930',
    sealBorder: '#DFB15B',
    sealText: '#F6D78E',
    kicker: '#9A3434',
    heading: '#102620',
    subheading: '#5B4520',
    cardBg: 'rgba(255, 255, 255, 0.84)',
    cardBorder: 'rgba(200, 155, 70, 0.52)',
    cardAltBg: 'rgba(21, 57, 48, 0.05)',
    inkPrimary: '#102620',
    inkSecondary: '#39554C',
    accentGold: '#B8862D',
    accentRose: '#9A3434',
    pillBg: '#153930',
    pillText: '#F7D993',
    footer: '#5A4624',
  },
  pine: {
    bgTop: '#0E2821',
    bgMid: '#153930',
    bgBottom: '#0A1E18',
    dotColor: 'rgba(252, 247, 238, 0.045)',
    bokehAlpha: 0.24,
    frameOuter: '#DFB15B',
    frameInner: 'rgba(223, 177, 91, 0.36)',
    sealBg: '#8B2626',
    sealBorder: '#F0CC7E',
    sealText: '#FFF3D1',
    kicker: '#F0CC7E',
    heading: '#FCF7EE',
    subheading: '#E8CF96',
    cardBg: '#FCF7EE',
    cardBorder: 'rgba(223, 177, 91, 0.78)',
    cardAltBg: 'rgba(21, 57, 48, 0.06)',
    inkPrimary: '#102620',
    inkSecondary: '#365249',
    accentGold: '#B8862D',
    accentRose: '#9A3434',
    pillBg: '#153930',
    pillText: '#F7D993',
    footer: '#E8CF96',
  },
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawStar(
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

function drawStationeryBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: ThemePalette
) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, pal.bgTop);
  bg.addColorStop(0.54, pal.bgMid);
  bg.addColorStop(1, pal.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle stationery dot grid
  ctx.fillStyle = pal.dotColor;
  for (let y = 54; y < h - 54; y += 34) {
    for (let x = 54; x < w - 54; x += 34) {
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Warm bokeh glows
  const bokeh = [
    [150, 160, 130],
    [w - 150, 190, 145],
    [w / 2, 310, 240],
    [170, h - 220, 150],
    [w - 160, h - 200, 160],
  ];
  for (const [bx, by, br] of bokeh) {
    const g = ctx.createRadialGradient(bx, by, 6, bx, by, br);
    g.addColorStop(0, `rgba(223, 177, 91, ${pal.bokehAlpha})`);
    g.addColorStop(1, 'rgba(223, 177, 91, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Double heirloom frame
  ctx.strokeStyle = pal.frameOuter;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(36, 36, w - 72, h - 72, 26);
  ctx.stroke();

  ctx.strokeStyle = pal.frameInner;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(50, 50, w - 100, h - 100, 20);
  ctx.stroke();

  // Corner 4-point ornaments
  const corners = [
    [68, 68],
    [w - 68, 68],
    [68, h - 68],
    [w - 68, h - 68],
  ];
  ctx.fillStyle = pal.frameOuter;
  for (const [cx, cy] of corners) {
    drawStar(ctx, cx, cy, 8, 3, 4);
    ctx.fill();
  }
}

function drawHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  pal: ThemePalette,
  monogram: string,
  kickerText: string,
  titleText: string,
  coupleText: string,
  compact: boolean
): number {
  const topY = compact ? 84 : 102;

  // Wax/Gold monogram medallion
  const sealR = compact ? 33 : 38;
  const sealCy = topY + sealR;
  ctx.save();
  ctx.beginPath();
  ctx.arc(w / 2, sealCy, sealR, 0, Math.PI * 2);
  ctx.fillStyle = pal.sealBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = pal.sealBorder;
  ctx.stroke();

  ctx.fillStyle = pal.sealText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${compact ? 19 : 22}px "Fraunces", Georgia, serif`;
  ctx.fillText(monogram, w / 2, sealCy + 1);
  ctx.restore();

  const kickerY = sealCy + sealR + (compact ? 30 : 38);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = pal.kicker;
  ctx.font = '700 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(`✦   ${kickerText.toUpperCase()}   ✦`, w / 2, kickerY);

  const titleY = kickerY + (compact ? 52 : 60);
  ctx.fillStyle = pal.heading;
  ctx.font = `700 ${compact ? 48 : 56}px "Fraunces", Georgia, serif`;
  ctx.fillText(titleText, w / 2, titleY);

  const subY = titleY + (compact ? 36 : 42);
  ctx.fillStyle = pal.subheading;
  ctx.font = `italic 600 ${compact ? 25 : 29}px "Fraunces", Georgia, serif`;
  ctx.fillText(coupleText, w / 2, subY);

  return subY + (compact ? 28 : 40);
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: ThemePalette,
  coupleText: string
) {
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.footer;
  ctx.font = 'italic 500 20px "Fraunces", Georgia, serif';
  ctx.fillText(`Recap 2026 · Plan 2027   ·   ${coupleText}`, w / 2, h - 68);
}

function drawRecapSlide(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: ThemePalette,
  state: PlanState,
  startY: number,
  compact: boolean
) {
  const padX = 78;
  const gap = 20;
  const colW = (w - padX * 2 - gap) / 2;
  const cardH = compact ? 182 : 216;
  const awardKeys: AwardKey[] = [
    'bestTrip',
    'bestFood',
    'funniestMoment',
    'biggestPride',
  ];

  awardKeys.forEach((key, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = padX + col * (colW + gap);
    const y = startY + row * (cardH + gap);
    const meta = AWARD_META[key];
    const entry = state.recap.awards[key];

    ctx.fillStyle = pal.cardBg;
    ctx.beginPath();
    ctx.roundRect(x, y, colW, cardH, 20);
    ctx.fill();
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top gold bar accent
    ctx.fillStyle = '#DFB15B';
    ctx.beginPath();
    ctx.roundRect(x + 18, y, colW - 36, 4, 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.accentRose;
    ctx.font = '700 15px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.fillText(`${meta.emoji}  ${meta.label.toUpperCase()}`, x + 22, y + 36);

    ctx.fillStyle = pal.inkPrimary;
    ctx.font = `700 ${compact ? 23 : 26}px "Fraunces", Georgia, serif`;
    const titleLines = wrapText(
      ctx,
      entry.title.trim() || 'Por completar',
      colW - 44
    ).slice(0, 2);
    titleLines.forEach((line, li) => {
      ctx.fillText(line, x + 22, y + 72 + li * 30);
    });

    if (entry.detail.trim()) {
      const detailStartY = y + 72 + titleLines.length * 30 + 6;
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = `500 ${compact ? 17 : 18.5}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      const detailLines = wrapText(ctx, entry.detail, colW - 44).slice(
        0,
        compact ? 2 : 3
      );
      detailLines.forEach((line, li) => {
        ctx.fillText(line, x + 22, detailStartY + li * 24);
      });
    }
  });

  // Moments highlight card below Top 4
  const momentsCardY = startY + cardH * 2 + gap * 2 + 4;
  const maxBottom = h - 106;
  const momentsCardH = maxBottom - momentsCardY;
  if (momentsCardH < 160) return;

  ctx.fillStyle = pal.cardBg;
  ctx.beginPath();
  ctx.roundRect(padX, momentsCardY, w - padX * 2, momentsCardH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = '700 25px "Fraunces", Georgia, serif';
  ctx.fillText(
    `🗓️  Momentos que marcaron nuestro 2026 (${state.recap.moments.length})`,
    padX + 28,
    momentsCardY + 46
  );

  ctx.strokeStyle = 'rgba(21, 57, 48, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 28, momentsCardY + 64);
  ctx.lineTo(w - padX - 28, momentsCardY + 64);
  ctx.stroke();

  const sortedMoments = [...state.recap.moments].sort(
    (a, b) => a.month - b.month
  );
  const maxRows = compact ? 5 : 9;
  const shown = sortedMoments.slice(0, maxRows);
  let rowY = momentsCardY + 102;
  const rowStep = compact ? 46 : 54;

  if (shown.length === 0) {
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = 'italic 21px "Fraunces", Georgia, serif';
    ctx.fillText(
      'Listo para guardar sus mejores recuerdos del año.',
      padX + 28,
      rowY + 8
    );
  } else {
    shown.forEach((m) => {
      if (rowY > momentsCardY + momentsCardH - 36) return;
      // Month pill
      ctx.fillStyle = pal.pillBg;
      ctx.beginPath();
      ctx.roundRect(padX + 28, rowY - 22, 68, 30, 8);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = pal.pillText;
      ctx.font = '700 15px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(MONTHS_SHORT[m.month].toUpperCase(), padX + 62, rowY - 2);

      // Moment title
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = '600 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      const titleLine =
        wrapText(ctx, m.title, w - padX * 2 - 235)[0] || m.title;
      ctx.fillText(titleLine, padX + 112, rowY - 1);

      // Suggested by badge on right
      const who = displayPerson(m.suggestedBy, state.coupleNames);
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.accentRose;
      ctx.font = '700 16px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(who, w - padX - 28, rowY - 1);

      rowY += rowStep;
    });

    if (sortedMoments.length > shown.length && rowY <= momentsCardY + momentsCardH - 18) {
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = 'italic 18px "Fraunces", Georgia, serif';
      ctx.fillText(
        `+ ${sortedMoments.length - shown.length} recuerdos más guardados en nuestro cuaderno`,
        padX + 112,
        rowY - 4
      );
    }
  }
}

function drawPlan2027Slide(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: ThemePalette,
  state: PlanState,
  startY: number,
  compact: boolean,
  hideBudget: boolean
) {
  const padX = 78;
  const innerW = w - padX * 2;
  const maxBottom = h - 106;
  const totalAvail = maxBottom - startY;
  const goalsH = Math.floor(totalAvail * (compact ? 0.5 : 0.48));
  const tripsY = startY + goalsH + 22;
  const tripsH = maxBottom - tripsY;

  // 1. Goals 2027 Card
  ctx.fillStyle = pal.cardBg;
  ctx.beginPath();
  ctx.roundRect(padX, startY, innerW, goalsH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = '700 25px "Fraunces", Georgia, serif';
  ctx.fillText(
    `🎯  Nuestras Metas Clave 2027 (${state.goals.length})`,
    padX + 28,
    startY + 46
  );

  ctx.strokeStyle = 'rgba(21, 57, 48, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 28, startY + 64);
  ctx.lineTo(w - padX - 28, startY + 64);
  ctx.stroke();

  // Prioritize 'clave' goals across diverse categories
  const sortedGoals = [...state.goals].sort((a, b) => {
    const score = (p: string) => (p === 'clave' ? 0 : p === 'importante' ? 1 : 2);
    return score(a.priority) - score(b.priority);
  });
  const maxGoals = compact ? 5 : 7;
  const shownGoals = sortedGoals.slice(0, maxGoals);
  let gy = startY + 102;
  const gStep = compact ? 48 : 58;

  if (shownGoals.length === 0) {
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = 'italic 20px "Fraunces", Georgia, serif';
    ctx.fillText('Listo para definir sus metas del 2027.', padX + 28, gy + 6);
  } else {
    shownGoals.forEach((g) => {
      if (gy > startY + goalsH - 28) return;
      const catMeta = GOAL_CATEGORIES.find((c) => c.key === g.category);

      // Checkbox square
      ctx.strokeStyle = pal.pillBg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padX + 28, gy - 20, 24, 24, 6);
      if (g.completed) {
        ctx.fillStyle = pal.pillBg;
        ctx.fill();
      }
      ctx.stroke();

      if (g.completed) {
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.pillText;
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('✓', padX + 40, gy - 3);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = '600 19.5px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      const prefix = catMeta ? `${catMeta.emoji} ` : '';
      const line =
        wrapText(ctx, `${prefix}${g.title}`, innerW - 220)[0] || g.title;
      ctx.fillText(line, padX + 66, gy - 2);

      const who = displayPerson(g.owner, state.coupleNames);
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.accentRose;
      ctx.font = '700 15.5px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(`${who} · ${g.quarter}`, w - padX - 28, gy - 2);

      gy += gStep;
    });
  }

  // 2. Trips 2027 Card
  ctx.fillStyle = pal.cardBg;
  ctx.beginPath();
  ctx.roundRect(padX, tripsY, innerW, tripsH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const activeTrips = state.trips.filter(
    (t) => t.status === 'confirmado' || t.status === 'evaluacion'
  );
  const totalDays = activeTrips.reduce(
    (sum, t) => sum + (Number(t.days) || 0),
    0
  );
  const totalBudget = activeTrips.reduce(
    (sum, t) => sum + (Number(t.budgetUsd) || 0),
    0
  );

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = '700 25px "Fraunces", Georgia, serif';
  ctx.fillText('✈️  Mapa de Rutas & Viajes 2027', padX + 28, tripsY + 46);

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.accentGold;
  ctx.font = '700 16px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const summaryRight = hideBudget
    ? `${totalDays} días en ruta`
    : `${totalDays} días · $${totalBudget.toLocaleString('en-US')} USD`;
  ctx.fillText(summaryRight, w - padX - 28, tripsY + 45);

  ctx.strokeStyle = 'rgba(21, 57, 48, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 28, tripsY + 64);
  ctx.lineTo(w - padX - 28, tripsY + 64);
  ctx.stroke();

  const sortedTrips = [...state.trips].sort((a, b) => {
    const am = a.months.length ? Math.min(...a.months) : 99;
    const bm = b.months.length ? Math.min(...b.months) : 99;
    return am - bm;
  });
  const maxTrips = compact ? 5 : 8;
  const shownTrips = sortedTrips.slice(0, maxTrips);
  let ty = tripsY + 102;
  const tStep = compact ? 47 : 55;

  if (shownTrips.length === 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = 'italic 20px "Fraunces", Georgia, serif';
    ctx.fillText('Listo para armar sus escapadas del 2027.', padX + 28, ty + 6);
  } else {
    shownTrips.forEach((t) => {
      if (ty > tripsY + tripsH - 28) return;
      const dateTag = t.dateRange?.trim() || formatMonthsList(t.months);

      // Date badge
      ctx.fillStyle = pal.cardAltBg;
      ctx.beginPath();
      ctx.roundRect(padX + 28, ty - 22, 138, 30, 8);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = '700 14.5px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      const shortDate =
        dateTag.length > 15 ? `${dateTag.slice(0, 14)}…` : dateTag;
      ctx.fillText(shortDate, padX + 97, ty - 2);

      // Destination
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.inkPrimary;
      ctx.font = '700 20px "Fraunces", Georgia, serif';
      const destLine =
        wrapText(ctx, t.destination, innerW - 380)[0] || t.destination;
      ctx.fillText(destLine, padX + 182, ty - 1);

      // Right metadata
      const who = displayPerson(t.travelers ?? 'Los dos', state.coupleNames);
      const stEmoji = TRIP_STATUS_META[t.status].emoji;
      const rightParts = [`${stEmoji} ${who}`, `${t.days}d`];
      if (!hideBudget && t.budgetUsd > 0) {
        rightParts.push(`$${t.budgetUsd.toLocaleString('en-US')}`);
      }
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.inkSecondary;
      ctx.font = '600 15.5px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(rightParts.join(' · '), w - padX - 28, ty - 2);

      ty += tStep;
    });
  }
}

function drawWishesSlide(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: ThemePalette,
  state: PlanState,
  startY: number,
  compact: boolean
) {
  const jarCx = w / 2;
  const jarTop = startY - 6;
  const jarW = compact ? 230 : 276;
  const jarH = compact ? 245 : 298;

  const jarGlow = ctx.createRadialGradient(
    jarCx,
    jarTop + jarH * 0.6,
    12,
    jarCx,
    jarTop + jarH * 0.6,
    jarW * 0.62
  );
  jarGlow.addColorStop(0, 'rgba(246, 206, 114, 0.45)');
  jarGlow.addColorStop(1, 'rgba(246, 206, 114, 0)');
  ctx.fillStyle = jarGlow;
  ctx.beginPath();
  ctx.arc(jarCx, jarTop + jarH * 0.58, jarW * 0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle =
    pal === PALETTES.cream
      ? 'rgba(21, 57, 48, 0.08)'
      : 'rgba(252, 247, 238, 0.1)';
  ctx.strokeStyle =
    pal === PALETTES.cream
      ? 'rgba(21, 57, 48, 0.42)'
      : 'rgba(252, 247, 238, 0.58)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(jarCx - jarW / 2, jarTop + 38, jarW, jarH - 38, 46);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#DFB15B';
  ctx.beginPath();
  ctx.roundRect(jarCx - jarW * 0.34, jarTop, jarW * 0.68, 30, 10);
  ctx.fill();

  ctx.fillStyle = '#A63434';
  ctx.fillRect(jarCx - jarW * 0.36, jarTop + 30, jarW * 0.72, 14);

  state.wishes.slice(0, 12).forEach((star, idx) => {
    const sx =
      jarCx - jarW / 2 + 40 + ((star.x - 20) / 60) * Math.max(40, jarW - 80);
    const sy =
      jarTop + 76 + ((star.y - 30) / 55) * Math.max(40, jarH - 106);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((star.rotation * Math.PI) / 180);
    drawStar(ctx, 0, 0, (compact ? 14 : 17) + (idx % 3) * 2, 7, 5);
    ctx.fillStyle = idx % 2 === 0 ? '#F3CE78' : '#DFB15B';
    ctx.fill();
    ctx.strokeStyle = '#FFF5D6';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  });

  const cardX = 78;
  const cardY = jarTop + jarH + 26;
  const cardW = w - 156;
  const cardH = h - 106 - cardY;
  if (cardH < 180) return;

  ctx.fillStyle = pal.cardBg;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 22);
  ctx.fill();
  ctx.strokeStyle = pal.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.inkPrimary;
  ctx.font = '700 26px "Fraunces", Georgia, serif';
  ctx.fillText(
    `✨  Nuestras estrellas del 2027 (${state.wishes.length})`,
    cardX + 32,
    cardY + 50
  );

  ctx.strokeStyle = 'rgba(21, 57, 48, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 32, cardY + 68);
  ctx.lineTo(cardX + cardW - 32, cardY + 68);
  ctx.stroke();

  let wy = cardY + 108;
  const maxWishes = compact ? 5 : 7;
  const shown = state.wishes.slice(0, maxWishes);

  if (shown.length === 0) {
    ctx.fillStyle = pal.inkSecondary;
    ctx.font = 'italic 22px "Fraunces", Georgia, serif';
    ctx.fillText(
      'Cápsula lista para guardar sus deseos del 2027.',
      cardX + 32,
      wy + 12
    );
  } else {
    shown.forEach((wish) => {
      if (wy > cardY + cardH - 52) return;
      drawStar(ctx, cardX + 44, wy - 7, 10, 4.5, 5);
      ctx.fillStyle = '#DFB15B';
      ctx.fill();

      ctx.fillStyle = pal.inkPrimary;
      ctx.font = `500 ${compact ? 20 : 22}px "Fraunces", Georgia, serif`;
      const lines = wrapText(ctx, `“${wish.text}”`, cardW - 115).slice(0, 2);
      lines.forEach((line, li) => {
        ctx.fillText(line, cardX + 68, wy + li * 27);
      });

      const who = displayPerson(wish.author, state.coupleNames);
      ctx.fillStyle = pal.accentRose;
      ctx.font = '700 15.5px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(
        `${who}  ·  ${wish.category}`,
        cardX + 68,
        wy + lines.length * 27 + 2
      );

      wy += lines.length * 27 + (compact ? 32 : 40);
    });
  }
}

export async function renderKeepsakeCanvas(
  state: PlanState,
  opts: KeepsakeRenderOptions
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font wait errors
    }
  }

  const width = 1080;
  const height = opts.aspect === 'story' ? 1920 : 1350;
  const compact = opts.aspect === 'portrait';
  const pal = PALETTES[opts.theme];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  drawStationeryBackdrop(ctx, width, height, pal);

  const coupleText = hasCustomCoupleNames(state.coupleNames)
    ? formatCoupleLabel(state.coupleNames)
    : 'Nuestro Cuaderno en Pareja';
  const monogram = formatCoupleMonogram(state.coupleNames);

  const headers: Record<KeepsakeKind, { kicker: string; title: string }> = {
    recap: {
      kicker: 'Cierre de año en pareja',
      title: 'Nuestro 2026',
    },
    plan2027: {
      kicker: 'Lo que construimos juntos',
      title: 'Nuestro Plan 2027',
    },
    wishes: {
      kicker: 'Cápsula de estrellas',
      title: 'Deseos 2027',
    },
  };

  const meta = headers[opts.kind];
  const contentStartY = drawHeader(
    ctx,
    width,
    pal,
    monogram,
    meta.kicker,
    meta.title,
    coupleText,
    compact
  );

  if (opts.kind === 'recap') {
    drawRecapSlide(ctx, width, height, pal, state, contentStartY, compact);
  } else if (opts.kind === 'plan2027') {
    drawPlan2027Slide(
      ctx,
      width,
      height,
      pal,
      state,
      contentStartY,
      compact,
      opts.hideBudget
    );
  } else {
    drawWishesSlide(ctx, width, height, pal, state, contentStartY, compact);
  }

  drawFooter(ctx, width, height, pal, coupleText);
  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } else {
      resolve(null);
    }
  });
}
