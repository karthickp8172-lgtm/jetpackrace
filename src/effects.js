/**
 * Visual Particles & Procedural Web Audio Effects for Jetpack Race.
 */
window.JetpackRace = window.JetpackRace || {};

(function (JR) {
  'use strict';

  class AudioEngine {
    constructor(settings) {
      this.muted = Boolean(settings && settings.muted);
      this.volume = settings && typeof settings.volume === 'number' ? settings.volume : 0.7;
      this.ctx = null;
      this.masterGain = null;
      this.thrustOsc = null;
      this.thrustFilter = null;
      this.thrustGain = null;
      this.thrustLevel = 0;
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);
        this._setupThrusterLoop();
        return true;
      } catch (_) {
        return false;
      }
    }

    _setupThrusterLoop() {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = 68;
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      filter.Q.value = 3.5;
      gain.gain.value = 0;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();

      this.thrustOsc = osc;
      this.thrustFilter = filter;
      this.thrustGain = gain;
    }

    applySettings(muted, volume) {
      this.muted = Boolean(muted);
      this.volume = Math.max(0, Math.min(1, volume));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.02
        );
      }
    }

    updateThrust(power, dt) {
      if (!this.ctx || !this.thrustGain || !this.thrustOsc || !this.thrustFilter) return;
      const target = this.muted ? 0 : Math.max(0, Math.min(1, power));
      const lerpRate = Math.min(1, dt * 12);
      this.thrustLevel += (target - this.thrustLevel) * lerpRate;

      const now = this.ctx.currentTime;
      this.thrustGain.gain.setTargetAtTime(this.thrustLevel * 0.12, now, 0.03);
      this.thrustOsc.frequency.setTargetAtTime(62 + this.thrustLevel * 78, now, 0.04);
      this.thrustFilter.frequency.setTargetAtTime(220 + this.thrustLevel * 620, now, 0.04);
    }

    stopThrust() {
      this.thrustLevel = 0;
      if (this.ctx && this.thrustGain) {
        this.thrustGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      }
    }

    _playTone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
      if (this.muted || !this.ensureContext()) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this._playTone(540, 860, 0.07, 'triangle', 0.12);
    }

    playCoin() {
      this._playTone(880, 1175, 0.09, 'sine', 0.16, 0);
      this._playTone(1318, 1760, 0.14, 'triangle', 0.14, 0.055);
    }

    playHit() {
      this._playTone(190, 46, 0.28, 'sawtooth', 0.26, 0);
      this._playTone(120, 38, 0.32, 'square', 0.16, 0.02);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this._playTone(n, n * 1.02, 0.24, 'triangle', 0.15, idx * 0.09);
      });
    }

    playGameOver() {
      this._playTone(360, 140, 0.26, 'sawtooth', 0.18, 0);
      this._playTone(220, 75, 0.42, 'triangle', 0.18, 0.18);
    }
  }

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.popups = [];
      this.speedLines = [];
    }

    clear() {
      this.particles.length = 0;
      this.popups.length = 0;
      this.speedLines.length = 0;
    }

    spawnExhaust(x, y, vx, vy, isBoosting) {
      const count = isBoosting ? 3 : 1;
      const colors = isBoosting
        ? ['#FFFFFF', '#00F0FF', '#A855F7', '#FF6B00']
        : ['#FF9500', '#FF6B00', '#00F0FF'];

      for (let i = 0; i < count; i++) {
        const life = isBoosting ? 0.28 + Math.random() * 0.22 : 0.2 + Math.random() * 0.16;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: vx - (140 + Math.random() * (isBoosting ? 240 : 110)),
          vy: vy + (Math.random() - 0.5) * (isBoosting ? 120 : 65),
          size: isBoosting ? 4 + Math.random() * 5 : 2.5 + Math.random() * 3.5,
          color: colors[Math.floor(Math.random() * colors.length)],
          life,
          maxLife: life,
          glow: true
        });
      }
    }

    spawnBurst(x, y, color, count = 16, speed = 240) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const mag = speed * (0.4 + Math.random() * 0.8);
        const life = 0.35 + Math.random() * 0.35;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          size: 3 + Math.random() * 4,
          color,
          life,
          maxLife: life,
          glow: true
        });
      }
    }

    spawnVictoryFireworks(worldX, worldY) {
      const palette = ['#00F0FF', '#A855F7', '#FF6B00', '#FFD166', '#FFFFFF'];
      for (let i = 0; i < 48; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = 90 + Math.random() * 340;
        const life = 0.65 + Math.random() * 0.6;
        this.particles.push({
          x: worldX,
          y: worldY,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 60,
          size: 3.5 + Math.random() * 5,
          color: palette[i % palette.length],
          life,
          maxLife: life,
          glow: true
        });
      }
    }

    spawnPopup(x, y, text, color = '#FFD166') {
      this.popups.push({
        x,
        y,
        vy: -55,
        text,
        color,
        life: 0.85,
        maxLife: 0.85
      });
    }

    spawnSpeedLine(cameraX, worldWidth, isBoosting) {
      if (Math.random() > (isBoosting ? 0.65 : 0.25)) return;
      this.speedLines.push({
        x: cameraX + worldWidth + 40,
        y: JR.WORLD.CEILING_Y + Math.random() * (JR.WORLD.FLOOR_Y - JR.WORLD.CEILING_Y),
        length: isBoosting ? 90 + Math.random() * 110 : 45 + Math.random() * 65,
        speed: isBoosting ? 980 : 620,
        alpha: isBoosting ? 0.42 : 0.18,
        color: Math.random() > 0.5 ? '#00F0FF' : '#A855F7'
      });
    }

    update(dt, cameraX) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y += pop.vy * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      for (let i = this.speedLines.length - 1; i >= 0; i--) {
        const line = this.speedLines[i];
        line.x -= line.speed * dt;
        if (line.x + line.length < cameraX - 100) this.speedLines.splice(i, 1);
      }
    }

    render(ctx, cameraX) {
      ctx.save();
      for (const line of this.speedLines) {
        const sx = line.x - cameraX;
        ctx.strokeStyle = line.color;
        ctx.globalAlpha = line.alpha;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, line.y);
        ctx.lineTo(sx + line.length, line.y);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        const sx = p.x - cameraX;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.glow ? 10 : 0;
        ctx.beginPath();
        ctx.arc(sx, p.y, p.size * (0.45 + alpha * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.font = 'bold 18px "Orbitron", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (const pop of this.popups) {
        const alpha = Math.max(0, pop.life / pop.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pop.color;
        ctx.shadowColor = pop.color;
        ctx.shadowBlur = 10;
        ctx.fillText(pop.text, pop.x - cameraX, pop.y);
      }
      ctx.restore();
    }
  }

  JR.AudioEngine = AudioEngine;
  JR.ParticleSystem = ParticleSystem;
})(window.JetpackRace);
