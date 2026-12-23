export interface AudioOptions {
  fireplaceEnabled: boolean;
  chimesEnabled: boolean;
  volume: number;
  muted: boolean;
}

class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private fireplaceGain: GainNode | null = null;
  private rumbleSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private crackleTimer: number | null = null;

  private chimesTimer: number | null = null;
  private chimeStep = 0;

  private options: AudioOptions = {
    fireplaceEnabled: false,
    chimesEnabled: false,
    volume: 0.45,
    muted: false,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.options.muted ? 0 : this.options.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Browser may require an explicit user gesture; ignore gracefully.
      });
    }
    return this.ctx;
  }

  public sync(next: AudioOptions): void {
    const prevFireplace = this.options.fireplaceEnabled;
    const prevChimes = this.options.chimesEnabled;
    this.options = { ...next };

    const needsContext = next.fireplaceEnabled || next.chimesEnabled;
    if (needsContext) {
      this.ensureContext();
    }

    if (this.ctx && this.masterGain) {
      const target = next.muted ? 0 : Math.max(0, Math.min(1, next.volume));
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }

    if (next.fireplaceEnabled && !prevFireplace) {
      this.startFireplace();
    } else if (!next.fireplaceEnabled && prevFireplace) {
      this.stopFireplace();
    }

    if (next.chimesEnabled && !prevChimes) {
      this.startChimes();
    } else if (!next.chimesEnabled && prevChimes) {
      this.stopChimes();
    }
  }

  private startFireplace(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.stopFireplace();

    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    // Warm brown noise bed for gentle hearth rumble
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 3.1;
    }

    const rumble = ctx.createBufferSource();
    rumble.buffer = buffer;
    rumble.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 185;
    lowpass.Q.value = 0.7;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 42;

    const fireGain = ctx.createGain();
    fireGain.gain.value = 0.42;

    // Gentle flame flicker LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.45;
    lfoGain.gain.value = 0.08;
    lfo.connect(lfoGain);
    lfoGain.connect(fireGain.gain);

    rumble.connect(lowpass);
    lowpass.connect(highpass);
    highpass.connect(fireGain);
    fireGain.connect(this.masterGain);

    rumble.start();
    lfo.start();

    this.rumbleSource = rumble;
    this.lfoOsc = lfo;
    this.fireplaceGain = fireGain;

    this.scheduleNextCrackle();
  }

  private scheduleNextCrackle(): void {
    if (!this.options.fireplaceEnabled) return;
    const delayMs = 95 + Math.random() * 340;
    this.crackleTimer = window.setTimeout(() => {
      this.playSingleCrackle();
      this.scheduleNextCrackle();
    }, delayMs);
  }

  private playSingleCrackle(): void {
    if (!this.ctx || !this.masterGain || !this.options.fireplaceEnabled || this.options.muted) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Crisp micro-crackle noise burst
    const duration = 0.012 + Math.random() * 0.02;
    const frameCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      const env = Math.pow(1 - i / frameCount, 2.2);
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600 + Math.random() * 3400;
    bp.Q.value = 2.4;

    const gain = ctx.createGain();
    const peak = 0.09 + Math.random() * 0.2;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);

    // Occasional soft warm wood pop
    if (Math.random() > 0.78) {
      const osc = ctx.createOscillator();
      const popGain = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = 320 + Math.random() * 260;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.032);
      popGain.gain.setValueAtTime(0.055, now);
      popGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
      osc.connect(popGain);
      popGain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.04);
    }
  }

  private stopFireplace(): void {
    if (this.crackleTimer !== null) {
      window.clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    try {
      this.rumbleSource?.stop();
      this.lfoOsc?.stop();
    } catch {
      // Already stopped
    }
    this.rumbleSource?.disconnect();
    this.lfoOsc?.disconnect();
    this.fireplaceGain?.disconnect();
    this.rumbleSource = null;
    this.lfoOsc = null;
    this.fireplaceGain = null;
  }

  private startChimes(): void {
    this.ensureContext();
    this.stopChimes();

    // Soft music-box / celesta holiday motif (warm Cmaj9 / Fmaj7 / G6 notes)
    const motifs: number[][] = [
      [523.25, 659.25, 783.99], // C5 E5 G5
      [587.33, 739.99, 880.0], // D5 F#5 A5 (gentle festive shimmer)
      [659.25, 783.99, 987.77], // E5 G5 B5
      [523.25, 698.46, 880.0], // C5 F5 A5
      [783.99, 987.77, 1174.66], // G5 B5 D6
    ];

    const playMotif = () => {
      if (!this.options.chimesEnabled) return;
      if (this.ctx && this.masterGain && !this.options.muted) {
        const chord = motifs[this.chimeStep % motifs.length];
        this.chimeStep += 1;
        chord.forEach((freq, idx) => {
          this.playBellNote(freq, idx * 0.24, 0.055, 1.9);
        });
      }
      const nextWait = 4200 + Math.random() * 2400;
      this.chimesTimer = window.setTimeout(playMotif, nextWait);
    };

    playMotif();
  }

  private stopChimes(): void {
    if (this.chimesTimer !== null) {
      window.clearTimeout(this.chimesTimer);
      this.chimesTimer = null;
    }
  }

  private playBellNote(
    freq: number,
    delaySec: number,
    peakGain: number,
    decaySec: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + decaySec);

    overGain.gain.setValueAtTime(0.0001, start);
    overGain.gain.linearRampToValueAtTime(peakGain * 0.22, start + 0.015);
    overGain.gain.exponentialRampToValueAtTime(0.0003, start + decaySec * 0.6);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(this.masterGain);
    overGain.connect(this.masterGain);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + decaySec + 0.05);
    overtone.stop(start + decaySec * 0.65);
  }

  public playWheelTick(intensity = 1): void {
    if (this.options.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const vol = Math.max(0.18, Math.min(1, intensity)) * 0.28;

    // Crisp wooden peg click
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(940, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.024);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playWheelWin(): void {
    if (this.options.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playBellNote(freq, i * 0.09, 0.11, 1.35);
    });
  }

  public destroy(): void {
    this.stopFireplace();
    this.stopChimes();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const holidayAudio = new HolidayAudioEngine();
