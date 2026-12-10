/**
 * Sistem Partikel Ringan
 * Menangani debu lari, percikan slide, percikan bom, kilau koin, aura, gelombang kejut, dan teks melayang.
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.rings = [];
      this.texts = [];
      this.maxParticles = 180;
    }

    clear() {
      this.particles.length = 0;
      this.rings.length = 0;
      this.texts.length = 0;
    }

    emit(opts) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      this.particles.push({
        x: opts.x,
        y: opts.y,
        vx: opts.vx || 0,
        vy: opts.vy || 0,
        size: opts.size || 4,
        color: opts.color || "#ffffff",
        life: opts.life || 0.4,
        maxLife: opts.life || 0.4,
        gravity: opts.gravity !== undefined ? opts.gravity : 300,
      });
    }

    emitDust(x, y, count) {
      for (let i = 0; i < count; i++) {
        this.emit({
          x: x + (Math.random() - 0.5) * 12,
          y: y - Math.random() * 4,
          vx: -60 - Math.random() * 90,
          vy: -20 - Math.random() * 65,
          size: 3 + Math.random() * 4,
          color: "rgba(226, 232, 240, 0.75)",
          life: 0.25 + Math.random() * 0.2,
          gravity: 120,
        });
      }
    }

    emitSlideSparks(x, y) {
      this.emit({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 2,
        vx: -110 - Math.random() * 120,
        vy: -30 - Math.random() * 70,
        size: 2.5 + Math.random() * 2.5,
        color: Math.random() > 0.4 ? "#fbbf24" : "#e2e8f0",
        life: 0.22 + Math.random() * 0.15,
        gravity: 220,
      });
    }

    emitFuseSpark(x, y) {
      if (Math.random() > 0.45) return;
      this.emit({
        x,
        y,
        vx: (Math.random() - 0.5) * 80,
        vy: -50 - Math.random() * 70,
        size: 2.2 + Math.random() * 2,
        color: Math.random() > 0.5 ? "#fde047" : "#fb923c",
        life: 0.18 + Math.random() * 0.15,
        gravity: 200,
      });
    }

    emitCoinSparkle(x, y) {
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        const spd = 60 + Math.random() * 90;
        this.emit({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: 3 + Math.random() * 2.5,
          color: i % 2 === 0 ? "#fde047" : "#ffffff",
          life: 0.32 + Math.random() * 0.15,
          gravity: 180,
        });
      }
    }

    emitAuraParticle(x, y, effect) {
      if (!effect) return;
      let col = Math.random() > 0.4 ? effect.primary : effect.secondary;
      if (effect.type === "rainbow") {
        const hue = Math.floor(Math.random() * 360);
        col = `hsl(${hue}, 95%, 65%)`;
      }
      this.emit({
        x: x + (Math.random() - 0.5) * 32,
        y: y - 10 - Math.random() * 56,
        vx: -45 + (Math.random() - 0.5) * 40,
        vy: -40 - Math.random() * 55,
        size: 2.8 + Math.random() * 3.2,
        color: col,
        life: 0.35 + Math.random() * 0.25,
        gravity: effect.type === "fire" ? -60 : 40,
      });
    }

    emitSkillBurst(x, y, color) {
      for (let i = 0; i < 20; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 110 + Math.random() * 220;
        this.emit({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3.5 + Math.random() * 4.5,
          color: color || "#38bdf8",
          life: 0.35 + Math.random() * 0.25,
          gravity: 200,
        });
      }
    }

    emitShockwaveRing(x, y, color, maxRadius) {
      this.rings.push({
        x,
        y,
        radius: 16,
        maxRadius: maxRadius || 420,
        color: color || "#facc15",
        life: 0.42,
        maxLife: 0.42,
      });
    }

    emitExplosion(x, y) {
      const colors = ["#ef4444", "#f97316", "#facc15", "#1e293b", "#ffffff"];
      for (let i = 0; i < 34; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 340;
        this.emit({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 80,
          size: 4 + Math.random() * 7,
          color: colors[i % colors.length],
          life: 0.45 + Math.random() * 0.4,
          gravity: 520,
        });
      }
    }

    emitFloatingText(x, y, text, color) {
      this.texts.push({
        x,
        y,
        vy: -52,
        text,
        color: color || "#4ade80",
        life: 0.78,
        maxLife: 0.78,
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        const prog = 1 - r.life / r.maxLife;
        r.radius = 16 + (r.maxRadius - 16) * prog;
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.life -= dt;
        if (t.life <= 0) {
          this.texts.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
      }
    }

    draw(ctx) {
      for (let i = 0; i < this.rings.length; i++) {
        const r = this.rings[i];
        const alpha = Math.max(0, r.life / r.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 6 * alpha + 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < this.texts.length; i++) {
        const t = this.texts[i];
        const alpha = Math.max(0, t.life / t.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "800 16px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#0f172a";
        ctx.fillText(t.text, t.x + 1, t.y + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }
    }
  }

  StickRun.ParticleSystem = ParticleSystem;
})(window);
