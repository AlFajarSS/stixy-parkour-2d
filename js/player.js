/**
 * Karakter Stickman dengan Animasi 60fps, Baju (Outfit), Aura, dan Skill Aktif
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});

  class Player {
    constructor(particles, sound) {
      this.particles = particles;
      this.sound = sound;
      this.x = 155;

      // Kostum & Aura aktif dari Shop
      this.outfitStyle = StickRun.SHOP_CATALOG.outfits[0].style;
      this.auraEffect = null;

      this.reset();
    }

    setCosmetics(outfitItem, auraItem) {
      if (outfitItem && outfitItem.style) {
        this.outfitStyle = outfitItem.style;
      }
      this.auraEffect = auraItem ? auraItem.effect : null;
    }

    reset() {
      const cfg = StickRun.CONFIG;
      this.y = cfg.GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      this.jumpsUsed = 0;

      this.isSliding = false;
      this.slideHeld = false;
      this.slideTimer = 0;
      this.slideBlend = 0;

      this.runCycle = 0;
      this.dustTimer = 0;
      this.auraTimer = 0;
      this.squashY = 1;
      this.flipAngle = 0;
      this.isFlipping = false;
      this.dead = false;
      this.deadAngle = 0;
      this.scarfWave = 0;

      // Status Skill Aktif
      this.dashTimer = 0;
      this.shieldTimer = 0;
      this.magnetTimer = 0;
      this.invulnFlashTimer = 0;
    }

    activateDash(duration) {
      this.dashTimer = duration;
      this.isSliding = false;
      this.squashY = 0.85;
    }

    activateShield(duration) {
      this.shieldTimer = duration;
    }

    activateMagnet(duration) {
      this.magnetTimer = duration;
    }

    consumeShield() {
      if (this.shieldTimer > 0) {
        this.shieldTimer = 0;
        this.invulnFlashTimer = 0.45;
        return true;
      }
      return false;
    }

    isDashing() {
      return this.dashTimer > 0;
    }

    isInvulnerable() {
      return this.dashTimer > 0 || this.invulnFlashTimer > 0;
    }

    jump() {
      if (this.dead) return;
      const cfg = StickRun.CONFIG;

      if (this.onGround) {
        this.vy = cfg.JUMP_VELOCITY;
        this.onGround = false;
        this.jumpsUsed = 1;
        this.isSliding = false;
        this.slideTimer = 0;
        this.squashY = 1.18;
        this.particles.emitDust(this.x, this.y, 7);
        this.sound.playJump(false);
      } else if (this.jumpsUsed < cfg.MAX_JUMPS) {
        this.vy = cfg.DOUBLE_JUMP_VELOCITY;
        this.jumpsUsed += 1;
        this.isSliding = false;
        this.isFlipping = true;
        this.flipAngle = 0;
        this.particles.emitDust(this.x, this.y - 18, 6);
        this.sound.playJump(true);
      }
    }

    setSlide(active) {
      if (this.dead) return;
      this.slideHeld = active;

      if (active && this.onGround && !this.isSliding && !this.isDashing()) {
        this.isSliding = true;
        this.slideTimer = StickRun.CONFIG.SLIDE_MIN_DURATION;
        this.sound.playSlide();
      }
    }

    die() {
      this.dead = true;
      this.dashTimer = 0;
      this.shieldTimer = 0;
      this.magnetTimer = 0;
      this.vy = -360;
      this.onGround = false;
    }

    getHitbox() {
      if (this.slideBlend > 0.45) {
        return {
          x: this.x - 22,
          y: this.y - 32,
          width: 48,
          height: 30,
        };
      }
      return {
        x: this.x - 14,
        y: this.y - 72,
        width: 28,
        height: 70,
      };
    }

    update(dt, speed) {
      const cfg = StickRun.CONFIG;
      this.scarfWave += dt * (8 + speed * 0.015);

      if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);
      if (this.shieldTimer > 0) this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      if (this.invulnFlashTimer > 0) this.invulnFlashTimer = Math.max(0, this.invulnFlashTimer - dt);

      if (this.dead) {
        this.vy += cfg.GRAVITY * dt;
        this.y += this.vy * dt;
        if (this.y > cfg.GROUND_Y) {
          this.y = cfg.GROUND_Y;
          this.vy = 0;
        }
        this.deadAngle = Math.min(Math.PI * 0.48, this.deadAngle + dt * 4.5);
        return;
      }

      // Emit partikel aura jika memakai Aura dari Shop
      if (this.auraEffect) {
        this.auraTimer += dt;
        if (this.auraTimer > 0.075) {
          this.auraTimer = 0;
          this.particles.emitAuraParticle(this.x, this.y, this.auraEffect);
        }
      }

      // Partikel dash cepat
      if (this.dashTimer > 0) {
        this.particles.emit({
          x: this.x - 15,
          y: this.y - 18 - Math.random() * 44,
          vx: -260,
          vy: (Math.random() - 0.5) * 40,
          size: 4 + Math.random() * 4,
          color: "#38bdf8",
          life: 0.22,
          gravity: 0,
        });
      }

      const targetBlend = this.isSliding ? 1 : 0;
      this.slideBlend += (targetBlend - this.slideBlend) * Math.min(1, dt * 18);
      this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

      if (!this.onGround) {
        const gravMult = this.slideHeld && this.vy > -120 ? cfg.FAST_FALL_GRAVITY_MULT : 1;
        this.vy += cfg.GRAVITY * gravMult * dt;
        this.y += this.vy * dt;

        if (this.isFlipping) {
          this.flipAngle += dt * 12.5;
          if (this.flipAngle >= Math.PI * 2) {
            this.flipAngle = 0;
            this.isFlipping = false;
          }
        }

        if (this.y >= cfg.GROUND_Y) {
          this.y = cfg.GROUND_Y;
          this.vy = 0;
          this.onGround = true;
          this.jumpsUsed = 0;
          this.isFlipping = false;
          this.flipAngle = 0;
          this.squashY = 0.82;
          this.particles.emitDust(this.x, this.y, 6);

          if (this.slideHeld && !this.isDashing()) {
            this.isSliding = true;
            this.slideTimer = cfg.SLIDE_MIN_DURATION;
            this.sound.playSlide();
          }
        }
      } else {
        if (this.isSliding) {
          this.slideTimer -= dt;
          this.dustTimer += dt;
          if (this.dustTimer > 0.04) {
            this.dustTimer = 0;
            this.particles.emitSlideSparks(this.x - 10, this.y);
          }
          if (!this.slideHeld && this.slideTimer <= 0) {
            this.isSliding = false;
          }
        } else {
          this.runCycle += dt * (8.5 + speed * 0.015);
          this.dustTimer += dt;
          if (this.dustTimer > 0.14) {
            this.dustTimer = 0;
            this.particles.emitDust(this.x - 6, this.y, 2);
          }
        }
      }
    }

    draw(ctx, isPreview) {
      ctx.save();

      // Bayangan di tanah
      if (!isPreview) {
        const heightRatio = Math.max(0.25, 1 - (StickRun.CONFIG.GROUND_Y - this.y) / 220);
        ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
        ctx.beginPath();
        ctx.ellipse(
          this.x,
          StickRun.CONFIG.GROUND_Y + 3,
          (18 + this.slideBlend * 12) * heightRatio,
          5 * heightRatio,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Efek cahaya Aura di belakang Stickman
      if (this.auraEffect && !this.dead) {
        const pulse = 1 + Math.sin(this.scarfWave * 0.9) * 0.08;
        const isRainbow = this.auraEffect.type === "rainbow";
        const rainbowHue = Math.floor((this.scarfWave * 35) % 360);
        const auraGlow = isRainbow ? `hsla(${rainbowHue}, 95%, 60%, 0.44)` : this.auraEffect.glow;
        const auraRing = isRainbow ? `hsl(${rainbowHue}, 95%, 65%)` : this.auraEffect.primary;

        ctx.save();
        ctx.translate(this.x, this.y - 36 + this.slideBlend * 16);
        const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 48 * pulse);
        grad.addColorStop(0, auraGlow);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 48 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = auraRing;
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 26 - this.slideBlend * 14, 24 * pulse, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Efek kilat saat Dash aktif
      if (this.dashTimer > 0) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.ellipse(this.x - 16, this.y - 38, 34, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Kedip invuln setelah shield pecah
      if (this.invulnFlashTimer > 0 && Math.floor(this.invulnFlashTimer * 20) % 2 === 0) {
        ctx.globalAlpha = 0.5;
      }

      ctx.translate(this.x, this.y);
      ctx.scale(1 / Math.sqrt(this.squashY), this.squashY);

      if (this.dead) {
        ctx.translate(0, -18);
        ctx.rotate(-this.deadAngle);
        ctx.translate(0, 18);
      } else if (this.isFlipping) {
        ctx.translate(0, -38);
        ctx.rotate(this.flipAngle);
        ctx.translate(0, 38);
      }

      const b = this.slideBlend;
      const bob = this.onGround && !this.isSliding ? Math.abs(Math.sin(this.runCycle)) * 4 : 0;

      const hipX = -4 - b * 8;
      const hipY = -30 + b * 17 - bob * 0.5;
      const shoulderX = 5 - b * 22;
      const shoulderY = -56 + b * 36 - bob;
      const headX = shoulderX + 3 - b * 4;
      const headY = shoulderY - 12;

      this._drawStickPose(ctx, hipX, hipY, shoulderX, shoulderY, headX, headY, b, true);
      this._drawStickPose(ctx, hipX, hipY, shoulderX, shoulderY, headX, headY, b, false);

      ctx.restore();

      // Kubah Perisai Energi & Cincin Magnet di depan karakter
      if (this.shieldTimer > 0 && !this.dead) {
        ctx.save();
        ctx.translate(this.x, this.y - 36 + this.slideBlend * 14);
        ctx.strokeStyle = "#60a5fa";
        ctx.fillStyle = "rgba(59, 130, 246, 0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (this.magnetTimer > 0 && !this.dead) {
        ctx.save();
        ctx.translate(this.x, this.y - 36);
        const r = 34 + ((this.scarfWave * 14) % 36);
        ctx.strokeStyle = "#2dd4bf";
        ctx.globalAlpha = Math.max(0, 1 - (r - 34) / 36) * 0.7;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawStickPose(ctx, hipX, hipY, shoulderX, shoulderY, headX, headY, b, isOutline) {
      const st = this.outfitStyle;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = isOutline ? "rgba(255,255,255,0.75)" : st.bodyColor;
      ctx.lineWidth = isOutline ? st.limbWidth + 3.5 : st.limbWidth;

      // Kepala
      ctx.beginPath();
      ctx.arc(headX, headY, 9.5, 0, Math.PI * 2);
      if (isOutline) {
        ctx.stroke();
      } else {
        ctx.fillStyle = st.headFill;
        ctx.fill();
        ctx.stroke();

        // Mata atau Visor Cyber/Kosmik
        if (st.visor) {
          ctx.fillStyle = st.visor;
          ctx.fillRect(headX + 1, headY - 3, 8, 4.5);
        } else {
          ctx.fillStyle = st.headFill === "#1e1b4b" ? "#ffffff" : "#0f172a";
          ctx.beginPath();
          ctx.arc(headX + 4, headY - 1, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Ikat kepala & pita berkibar
        ctx.strokeStyle = st.headband;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(headX - 9, headY - 3.5);
        ctx.lineTo(headX + 9, headY - 3.5);
        ctx.stroke();

        const wave1 = Math.sin(this.scarfWave) * 4;
        const wave2 = Math.cos(this.scarfWave * 1.3) * 5;
        ctx.beginPath();
        ctx.moveTo(headX - 9, headY - 3.5);
        ctx.quadraticCurveTo(headX - 20, headY - 4 + wave1, headX - 31, headY + wave2);
        ctx.stroke();
      }

      // Batang tubuh (Baju / Armor)
      ctx.strokeStyle = isOutline ? "rgba(255,255,255,0.75)" : st.bodyColor;
      ctx.lineWidth = isOutline ? st.limbWidth + 6.5 : st.limbWidth + 3;
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(hipX, hipY);
      ctx.stroke();

      // Aksen baju di dada
      if (!isOutline) {
        ctx.strokeStyle = st.torsoAccent;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(shoulderX - 1, shoulderY + 4);
        ctx.lineTo(hipX + 1, hipY - 4);
        ctx.stroke();
      }

      // Kaki & Tangan
      ctx.strokeStyle = isOutline ? "rgba(255,255,255,0.75)" : st.bodyColor;
      ctx.lineWidth = isOutline ? st.limbWidth + 3 : st.limbWidth;

      let lLegA, rLegA, lArmA, rArmA;
      if (!this.onGround) {
        lLegA = -0.65;
        rLegA = 0.55;
        lArmA = -1.2;
        rArmA = 0.7;
      } else {
        lLegA = Math.sin(this.runCycle) * 0.85;
        rLegA = Math.sin(this.runCycle + Math.PI) * 0.85;
        lArmA = Math.sin(this.runCycle + Math.PI) * 0.8;
        rArmA = Math.sin(this.runCycle) * 0.8;
      }

      const drawLeg = (angle, slideFootX, slideFootY, slideKneeX, slideKneeY) => {
        const runKneeX = hipX + Math.sin(angle) * 16 + 3;
        const runKneeY = hipY + Math.cos(angle) * 15;
        const runFootX = runKneeX + Math.sin(angle - 0.55) * 15;
        const runFootY = Math.min(0, runKneeY + Math.cos(angle - 0.55) * 15);

        const kx = runKneeX * (1 - b) + slideKneeX * b;
        const ky = runKneeY * (1 - b) + slideKneeY * b;
        const fx = runFootX * (1 - b) + slideFootX * b;
        const fy = runFootY * (1 - b) + slideFootY * b;

        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
      };

      drawLeg(lLegA, 28, -4, 12, -8);
      drawLeg(rLegA, 8, -3, -2, -16);

      const drawArm = (angle, slideHandX, slideHandY) => {
        const elbowX = shoulderX + Math.sin(angle) * 13;
        const elbowY = shoulderY + Math.cos(angle) * 13;
        const handX = elbowX + Math.sin(angle + 0.75) * 12;
        const handY = elbowY + Math.cos(angle + 0.75) * 12;

        const hx = handX * (1 - b) + slideHandX * b;
        const hy = handY * (1 - b) + slideHandY * b;
        const ex = elbowX * (1 - b) + ((shoulderX + hx) * 0.5) * b;
        const ey = elbowY * (1 - b) + ((shoulderY + hy) * 0.5 + 3) * b;

        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.lineTo(ex, ey);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      };

      drawArm(lArmA, -28, -10);
      drawArm(rArmA, -2, -16);
    }
  }

  StickRun.Player = Player;
})(window);
