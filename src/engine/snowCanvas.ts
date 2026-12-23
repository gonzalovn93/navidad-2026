interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  opacity: number;
  tint: 'cream' | 'gold';
}

interface BokehLight {
  xRatio: number;
  yPx: number;
  radius: number;
  baseAlpha: number;
  pulseSpeed: number;
  phase: number;
  color: string;
}

interface Ember {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  life: number;
  maxLife: number;
}

export interface SnowCanvasOptions {
  enabled: boolean;
  fogataMode: boolean;
}

export class SnowCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  private enabled = true;
  private fogataMode = false;

  private flakes: Snowflake[] = [];
  private bokeh: BokehLight[] = [];
  private embers: Ember[] = [];

  private handleResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement, initial: SnowCanvasOptions) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.enabled = initial.enabled;
    this.fogataMode = initial.fogataMode;

    this.handleResizeBound = this.resize.bind(this);
    window.addEventListener('resize', this.handleResizeBound, { passive: true });

    this.resize();
    this.seedParticles();
    this.syncLoop();
  }

  public setOptions(opts: Partial<SnowCanvasOptions>): void {
    if (typeof opts.enabled === 'boolean') {
      this.enabled = opts.enabled;
    }
    if (typeof opts.fogataMode === 'boolean') {
      this.fogataMode = opts.fogataMode;
      if (this.fogataMode && this.embers.length === 0) {
        this.seedEmbers();
      }
    }
    this.syncLoop();
  }

  public destroy(): void {
    this.stop();
    window.removeEventListener('resize', this.handleResizeBound);
  }

  private resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    this.seedParticles();
  }

  private seedParticles(): void {
    const targetFlakes = this.width < 640 ? 42 : 76;
    this.flakes = [];
    for (let i = 0; i < targetFlakes; i++) {
      const depth = Math.random();
      this.flakes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 1.1 + depth * 2.5,
        speedY: 14 + depth * 26,
        driftAmp: 8 + Math.random() * 18,
        driftFreq: 0.4 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.22 + depth * 0.48,
        tint: Math.random() > 0.86 ? 'gold' : 'cream',
      });
    }

    const bokehCount = this.width < 640 ? 9 : 16;
    const palette = [
      '223, 177, 91', // champagne gold
      '245, 212, 138', // warm fairy glow
      '214, 146, 86', // candle amber
    ];
    this.bokeh = [];
    for (let i = 0; i < bokehCount; i++) {
      const ratio = (i + 0.35 + Math.random() * 0.3) / bokehCount;
      const drapeArc = Math.sin(ratio * Math.PI) * 34;
      this.bokeh.push({
        xRatio: ratio,
        yPx: 18 + drapeArc + Math.random() * 68,
        radius: 16 + Math.random() * 28,
        baseAlpha: 0.06 + Math.random() * 0.1,
        pulseSpeed: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        color: palette[i % palette.length],
      });
    }

    if (this.fogataMode) {
      this.seedEmbers();
    }
  }

  private seedEmbers(): void {
    const count = this.width < 640 ? 22 : 38;
    this.embers = [];
    for (let i = 0; i < count; i++) {
      this.embers.push(this.createEmber(true));
    }
  }

  private createEmber(randomY = false): Ember {
    const maxLife = 3.5 + Math.random() * 4.5;
    return {
      x: this.width * (0.12 + Math.random() * 0.76),
      y: randomY
        ? this.height * (0.4 + Math.random() * 0.6)
        : this.height + Math.random() * 30,
      radius: 1.3 + Math.random() * 2.6,
      speedY: 22 + Math.random() * 40,
      driftX: (Math.random() - 0.5) * 26,
      life: randomY ? Math.random() * maxLife : 0,
      maxLife,
    };
  }

  private syncLoop(): void {
    const shouldRun = this.enabled || this.fogataMode;
    if (shouldRun && this.rafId === null) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    } else if (!shouldRun) {
      this.stop();
      this.clearCanvas();
    }
  }

  private stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private clearCanvas(): void {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  private tick = (now: number): void => {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    this.draw(dt);

    if (this.enabled || this.fogataMode) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.rafId = null;
    }
  };

  private draw(dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Warm golden bokeh fairy lights
    for (const light of this.bokeh) {
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * light.pulseSpeed + light.phase);
      const alpha = light.baseAlpha * pulse * (this.fogataMode ? 1.45 : 1);
      const cx = light.xRatio * this.width;
      const cy = light.yPx;

      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, light.radius);
      grad.addColorStop(0, `rgba(${light.color}, ${(alpha * 1.65).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(${light.color}, ${(alpha * 0.7).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${light.color}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, light.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Modo Fogata hearth glow + rising embers
    if (this.fogataMode) {
      const flicker = 0.88 + 0.12 * Math.sin(this.elapsed * 3.1) * Math.cos(this.elapsed * 1.7);
      const glowRadius = Math.max(this.width, this.height) * 0.65;
      const hearth = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 1.04,
        20,
        this.width * 0.5,
        this.height * 0.96,
        glowRadius
      );
      hearth.addColorStop(0, `rgba(245, 166, 76, ${(0.34 * flicker).toFixed(3)})`);
      hearth.addColorStop(0.35, `rgba(196, 86, 44, ${(0.18 * flicker).toFixed(3)})`);
      hearth.addColorStop(0.7, `rgba(120, 40, 26, ${(0.06 * flicker).toFixed(3)})`);
      hearth.addColorStop(1, 'rgba(14, 41, 35, 0)');
      ctx.fillStyle = hearth;
      ctx.fillRect(0, 0, this.width, this.height);

      for (let i = 0; i < this.embers.length; i++) {
        const ember = this.embers[i];
        ember.life += dt;
        ember.y -= ember.speedY * dt;
        ember.x += (ember.driftX + Math.sin(this.elapsed * 2 + i) * 14) * dt;

        const progress = ember.life / ember.maxLife;
        if (progress >= 1 || ember.y < -20) {
          this.embers[i] = this.createEmber(false);
          continue;
        }
        const alpha = Math.sin(progress * Math.PI) * 0.85;
        const grad = ctx.createRadialGradient(
          ember.x,
          ember.y,
          0.2,
          ember.x,
          ember.y,
          ember.radius * 3.2
        );
        grad.addColorStop(0, `rgba(255, 232, 166, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(236, 146, 62, ${(alpha * 0.65).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(236, 146, 62, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ember.x, ember.y, ember.radius * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Gentle snowfall
    if (this.enabled) {
      for (const flake of this.flakes) {
        flake.y += flake.speedY * dt;
        const sway =
          Math.sin(this.elapsed * flake.driftFreq + flake.phase) * flake.driftAmp * dt;
        flake.x += sway;

        if (flake.y > this.height + 10) {
          flake.y = -10;
          flake.x = Math.random() * this.width;
        }
        if (flake.x < -12) flake.x = this.width + 12;
        if (flake.x > this.width + 12) flake.x = -12;

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle =
          flake.tint === 'gold'
            ? `rgba(239, 206, 134, ${flake.opacity.toFixed(3)})`
            : `rgba(253, 247, 236, ${flake.opacity.toFixed(3)})`;
        ctx.fill();
      }
    }
  }
}
