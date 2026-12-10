/**
 * Mesin Utama Game (State Machine, Skill Aktif, Koin, Tabrakan, dan Loop)
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});

  const STATES = {
    MAIN_MENU: "MAIN_MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    GAME_OVER: "GAME_OVER",
  };

  class Game {
    constructor(canvas, assets, sound, db, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.assets = assets;
      this.sound = sound;
      this.db = db;
      this.ui = ui;

      this.particles = new StickRun.ParticleSystem();
      this.background = new StickRun.Background(assets);
      this.player = new StickRun.Player(this.particles, sound);
      this.obstacleMgr = new StickRun.ObstacleManager(assets, this.particles, sound);

      this.state = STATES.MAIN_MENU;
      this.score = 0;
      this.distanceScore = 0;
      this.bonusScore = 0;
      this.obstaclesCleared = 0;
      this.runCoins = 0;
      this.speed = StickRun.CONFIG.BASE_SPEED;
      this.maxSpeed = StickRun.CONFIG.MAX_SPEED;
      this.shakeTime = 0;
      this.shakeStrength = 0;

      this.skillCooldowns = {};
      this.slowmoTimer = 0;
      this.lastTime = 0;

      this.applyCosmeticsFromDB();
      this._syncHUD();
      this._bindInputs();
    }

    applyCosmeticsFromDB() {
      const outfit = this.db.getEquippedOutfit();
      const aura = this.db.getEquippedAura();
      this.player.setCosmetics(outfit, aura);
    }

    _resetSkillCooldowns() {
      this.skillCooldowns = {};
      for (const s of StickRun.SHOP_CATALOG.skills) {
        this.skillCooldowns[s.id] = 0;
      }
    }

    startGame() {
      this.state = STATES.PLAYING;
      this.score = 0;
      this.distanceScore = 0;
      this.bonusScore = 0;
      this.obstaclesCleared = 0;
      this.runCoins = 0;
      this.speed = StickRun.CONFIG.BASE_SPEED;
      this.maxSpeed = StickRun.CONFIG.MAX_SPEED;
      this.shakeTime = 0;
      this.slowmoTimer = 0;

      this._resetSkillCooldowns();
      this.applyCosmeticsFromDB();
      this.particles.clear();
      this.background.setTheme("cycle");
      this.background.reset();
      this.player.reset();
      this.obstacleMgr.reset();

      this.ui.showScreen(null);
      this.ui.renderSkillBar(this);
      this._syncHUD();
    }

    goToMainMenu() {
      this.state = STATES.MAIN_MENU;
      this.background.setTheme("morning");
      this.player.reset();
      this.obstacleMgr.reset();
      this.particles.clear();
      this.applyCosmeticsFromDB();
      this._syncHUD();
      this.ui.showScreen("mainMenu");
      this.ui.refreshMenuData();
    }

    togglePause() {
      if (this.state === STATES.PLAYING) {
        this.state = STATES.PAUSED;
        this.ui.showScreen("pause");
      } else if (this.state === STATES.PAUSED) {
        this.state = STATES.PLAYING;
        this.lastTime = performance.now();
        this.ui.showScreen(null);
      }
    }

    useSkill(skillId) {
      if (this.state !== STATES.PLAYING || this.player.dead) return false;
      const profile = this.db.getProfile();
      if (!profile.ownedSkills.includes(skillId)) return false;

      if ((this.skillCooldowns[skillId] || 0) > 0) return false;

      const def = StickRun.SHOP_CATALOG.skills.find((s) => s.id === skillId);
      if (!def) return false;

      this.skillCooldowns[skillId] = def.cooldown;

      if (skillId === "skill_dash") {
        this.player.activateDash(def.duration);
        this.particles.emitSkillBurst(this.player.x, this.player.y - 36, "#38bdf8");
        this.particles.emitFloatingText(this.player.x, this.player.y - 92, "⚡ DASH!", "#38bdf8");
        this.sound.playSkillDash();
      } else if (skillId === "skill_shield") {
        this.player.activateShield(def.duration);
        this.particles.emitSkillBurst(this.player.x, this.player.y - 36, "#60a5fa");
        this.particles.emitFloatingText(this.player.x, this.player.y - 92, "🛡️ PERISAI!", "#60a5fa");
        this.sound.playSkillShield();
      } else if (skillId === "skill_blast") {
        this.particles.emitShockwaveRing(this.player.x, this.player.y - 36, "#facc15", 520);
        this.shakeTime = 0.22;
        this.shakeStrength = 7;
        const destroyed = this.obstacleMgr.destroyAllInFront(this.player.x, () => {
          this.runCoins += 6;
          this.bonusScore += 25;
          this.obstaclesCleared += 1;
        });
        this.particles.emitFloatingText(
          this.player.x + 30,
          this.player.y - 96,
          destroyed > 0 ? `💥 BLAST x${destroyed}!` : "💥 GELOMBANG KEJUT!",
          "#fde047"
        );
        this.sound.playSkillBlast();
      } else if (skillId === "skill_magnet") {
        this.player.activateMagnet(def.duration);
        this.particles.emitSkillBurst(this.player.x, this.player.y - 36, "#2dd4bf");
        this.particles.emitFloatingText(this.player.x, this.player.y - 92, "🧲 MAGNET KOIN!", "#2dd4bf");
        this.sound.playSkillMagnet();
      } else if (skillId === "skill_slowmo") {
        this.slowmoTimer = def.duration;
        this.particles.emitShockwaveRing(this.player.x, this.player.y - 36, "#818cf8", 380);
        this.particles.emitFloatingText(this.player.x, this.player.y - 92, "⏱️ SLOW-MO!", "#a5b4fc");
        this.sound.playSkillSlowmo();
      } else if (skillId === "skill_coinrain") {
        this.obstacleMgr.spawnCoinRain(this.player.x);
        this.particles.emitSkillBurst(this.player.x + 120, this.player.y - 70, "#fde047");
        this.particles.emitFloatingText(this.player.x, this.player.y - 92, "🪙 HUJAN KOIN!", "#fde047");
        this.sound.playSkillCoinRain();
      }

      this.ui.updateSkillBarState(this);
      return true;
    }

    _syncHUD() {
      const profile = this.db.getProfile();
      const displayScore = Math.floor(this.score);
      this.ui.hudScore.textContent = displayScore;
      this.ui.hudHighScore.textContent = Math.max(profile.highScore, displayScore);
      this.ui.hudCoins.textContent = profile.coins + (this.state === STATES.PLAYING ? this.runCoins : 0);
      this.ui.hudCleared.textContent = this.obstaclesCleared;
      this.ui.hudSpeed.textContent = (this.speed / StickRun.CONFIG.BASE_SPEED).toFixed(1) + "x";
    }

    async _triggerGameOver(hitObstacle) {
      this.state = STATES.GAME_OVER;
      this.player.die();
      this.shakeTime = 0.35;
      this.shakeStrength = 10;

      const isBomb = hitObstacle.def.category === "bomb";
      if (isBomb) {
        this.particles.emitExplosion(
          hitObstacle.x + hitObstacle.width / 2,
          hitObstacle.y + hitObstacle.height / 2
        );
        this.sound.playExplosion();
      } else {
        this.particles.emitDust(this.player.x, this.player.y - 25, 14);
        this.sound.playCrash();
      }

      const finalScore = Math.floor(this.score);
      const { isNewHigh } = await this.db.recordRunResult({
        score: finalScore,
        coinsEarned: this.runCoins,
      });

      this._syncHUD();

      let reason = `Kamu menabrak ${hitObstacle.def.label}.`;
      if (isBomb) {
        reason = "Kamu menyentuh Bom yang meledak!";
      } else if (hitObstacle.def.requiresSkill) {
        reason = `Menabrak ${hitObstacle.def.label}! Gunakan Skill [Q] Dash, [E] Perisai, atau [F] Blast untuk melewatinya.`;
      }

      setTimeout(() => {
        if (this.state === STATES.GAME_OVER) {
          this.ui.showGameOver({
            score: finalScore,
            highScore: this.db.getProfile().highScore,
            cleared: this.obstaclesCleared,
            coinsEarned: this.runCoins,
            isNewHigh,
            isBomb,
            reason,
          });
        }
      }, 360);
    }

    _rectsOverlap(a, b) {
      return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
      );
    }

    _bindInputs() {
      const jumpKeys = new Set(["Space", "ArrowUp", "KeyW"]);
      const slideKeys = new Set(["ArrowDown", "KeyS"]);

      global.addEventListener("keydown", (e) => {
        if (jumpKeys.has(e.code)) {
          if (this.state === STATES.PLAYING) {
            e.preventDefault();
            if (!e.repeat) this.player.jump();
          } else if (this.state === STATES.GAME_OVER && !e.repeat) {
            e.preventDefault();
            this.startGame();
          }
          return;
        }

        if (slideKeys.has(e.code)) {
          if (this.state === STATES.PLAYING) {
            e.preventDefault();
            this.player.setSlide(true);
          }
          return;
        }

        if (!e.repeat && this.state === STATES.PLAYING) {
          for (const sk of StickRun.SHOP_CATALOG.skills) {
            if (e.code === sk.keyCode || e.key === sk.altKey) {
              e.preventDefault();
              this.useSkill(sk.id);
              return;
            }
          }
        }

        if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) {
          if (this.state === STATES.PLAYING || this.state === STATES.PAUSED) {
            this.togglePause();
          }
        } else if (e.code === "KeyR" && !e.repeat && (this.state === STATES.PLAYING || this.state === STATES.GAME_OVER)) {
          this.startGame();
        } else if (e.code === "KeyM" && !e.repeat) {
          this.ui.onToggleMute();
        }
      });

      global.addEventListener("keyup", (e) => {
        if (slideKeys.has(e.code)) {
          this.player.setSlide(false);
        }
      });

      // Kontrol sentuh pada canvas
      let touchStartY = null;
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.state !== STATES.PLAYING) return;
        touchStartY = e.clientY;
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (this.state !== STATES.PLAYING || touchStartY === null) return;
        if (e.clientY - touchStartY > 28) {
          this.player.setSlide(true);
        }
      });

      this.canvas.addEventListener("pointerup", (e) => {
        if (this.state !== STATES.PLAYING) return;
        if (touchStartY !== null && e.clientY - touchStartY <= 28) {
          this.player.jump();
        }
        this.player.setSlide(false);
        touchStartY = null;
      });
    }

    startLoop() {
      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = (now - this.lastTime) / 1000;
        this.lastTime = now;
        const dt = Math.min(rawDt, 0.05);

        this._update(dt);
        this._render();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    _update(dt) {
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }

      if (this.state === STATES.MAIN_MENU) {
        this.background.update(dt, 180);
        this.player.update(dt, 180);
        this.particles.update(dt);
        this.ui.renderMenuPreview(dt);
        return;
      }

      if (this.state === STATES.PAUSED) {
        this.particles.update(dt);
        return;
      }

      if (this.state === STATES.GAME_OVER) {
        this.player.update(dt, 0);
        this.particles.update(dt);
        return;
      }

      // State PLAYING
      const cfg = StickRun.CONFIG;
      this.speed = Math.min(this.maxSpeed, this.speed + cfg.SPEED_ACCEL_PER_SEC * dt);

      if (this.slowmoTimer > 0) {
        this.slowmoTimer = Math.max(0, this.slowmoTimer - dt);
      }

      let effectiveSpeed = this.speed;
      if (this.player.isDashing()) {
        effectiveSpeed = this.speed * 1.75;
      } else if (this.slowmoTimer > 0) {
        effectiveSpeed = this.speed * 0.5;
      }

      for (const id of Object.keys(this.skillCooldowns)) {
        if (this.skillCooldowns[id] > 0) {
          this.skillCooldowns[id] = Math.max(0, this.skillCooldowns[id] - dt);
        }
      }
      this.ui.updateSkillBarState(this);

      this.distanceScore += effectiveSpeed * cfg.DISTANCE_SCORE_RATE * dt;
      this.score = this.distanceScore + this.bonusScore;

      this.background.update(dt, effectiveSpeed);
      this.player.update(dt, effectiveSpeed);
      this.particles.update(dt);

      this.obstacleMgr.update(
        dt,
        effectiveSpeed,
        this.score,
        this.player,
        (pts) => {
          this.bonusScore += pts;
          this.obstaclesCleared += 1;
        },
        (coinGain) => {
          this.runCoins += coinGain;
        }
      );

      // Cek tabrakan dengan rintangan
      const pBox = this.player.getHitbox();
      const list = this.obstacleMgr.obstacles;
      for (let i = list.length - 1; i >= 0; i--) {
        const obs = list[i];
        const oBox = this.obstacleMgr.getHitbox(obs);
        if (this._rectsOverlap(pBox, oBox)) {
          if (this.player.isDashing()) {
            this.obstacleMgr.destroyObstacle(i, (pts) => {
              this.bonusScore += pts;
              this.obstaclesCleared += 1;
              this.runCoins += 2;
            });
            this.sound.playExplosion();
          } else if (this.player.consumeShield()) {
            this.obstacleMgr.destroyObstacle(i, (pts) => {
              this.bonusScore += pts;
              this.obstaclesCleared += 1;
            });
            this.particles.emitFloatingText(this.player.x, this.player.y - 96, "PERISAI MENAHAN!", "#60a5fa");
            this.sound.playSkillShield();
          } else if (!this.player.isInvulnerable()) {
            this._triggerGameOver(obs);
            return;
          }
        }
      }

      this._syncHUD();
    }

    _render() {
      const ctx = this.ctx;
      const W = StickRun.CONFIG.CANVAS_WIDTH;
      const H = StickRun.CONFIG.CANVAS_HEIGHT;

      ctx.save();
      ctx.clearRect(0, 0, W, H);

      if (this.shakeTime > 0) {
        const mag = this.shakeStrength * (this.shakeTime / 0.35);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      this.background.draw(ctx, this.score);
      this.obstacleMgr.draw(ctx);
      this.player.draw(ctx, false);
      this.particles.draw(ctx);

      if (this.slowmoTimer > 0 && this.state === STATES.PLAYING) {
        ctx.fillStyle = "rgba(99, 102, 241, 0.14)";
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }
  }

  StickRun.Game = Game;
})(window);
