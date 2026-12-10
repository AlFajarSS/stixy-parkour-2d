/**
 * Synthesizer Efek Suara Offline (Web Audio API)
 * Mendukung suara lompat, slide, koin, skill, ledakan, tabrakan, belanja, dan level selesai.
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});
  const MUTE_KEY = "stickrun_muted_v1";

  class SoundManager {
    constructor() {
      this.ctx = null;
      this.muted = this._loadMuteState();
    }

    _loadMuteState() {
      try {
        return localStorage.getItem(MUTE_KEY) === "1";
      } catch (_) {
        return false;
      }
    }

    _ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
      } catch (_) {}
      return this.muted;
    }

    _tone(type, startFreq, endFreq, duration, volume) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    playJump(isDouble) {
      this._tone(isDouble ? "triangle" : "sine", isDouble ? 360 : 240, isDouble ? 680 : 500, 0.14, 0.13);
    }

    playSlide() {
      this._tone("sawtooth", 210, 85, 0.14, 0.06);
    }

    playPoint() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.05);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playCoin() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(987, now);
      osc.frequency.setValueAtTime(1318, now + 0.05);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    playSkillDash() {
      this._tone("sawtooth", 280, 920, 0.22, 0.12);
    }

    playSkillShield() {
      this._tone("sine", 320, 640, 0.28, 0.12);
    }

    playSkillBlast() {
      this._tone("square", 440, 75, 0.32, 0.16);
    }

    playSkillMagnet() {
      this._tone("triangle", 400, 780, 0.24, 0.11);
    }

    playSkillSlowmo() {
      this._tone("sine", 620, 180, 0.34, 0.13);
    }

    playSkillCoinRain() {
      this._tone("triangle", 740, 1240, 0.25, 0.12);
    }

    playBuy() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523, 659, 784].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        gain.gain.setValueAtTime(0.1, now + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.16);
      });
    }

    playLevelClear() {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [523, 659, 784, 1046].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.13, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.25);
      });
    }

    playExplosion() {
      this._tone("sawtooth", 140, 28, 0.36, 0.24);
    }

    playCrash() {
      this._tone("square", 190, 60, 0.22, 0.15);
    }
  }

  StickRun.SoundManager = SoundManager;
})(window);
