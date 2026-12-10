/**
 * Sistem Rintangan Modular, Koin Emas, Rintangan Wajib Skill & Despawn Otomatis
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});

  class ObstacleManager {
    constructor(assets, particles, sound) {
      this.assets = assets;
      this.particles = particles;
      this.sound = sound;

      this.obstacles = [];
      this.coins = [];
      this.spawnCooldownDist = 240;
      this.time = 0;
    }

    reset() {
      this.obstacles.length = 0;
      this.coins.length = 0;
      this.spawnCooldownDist = 240;
      this.time = 0;
    }

    _createObstacle(typeId, xOffset) {
      const def = StickRun.OBSTACLE_DEFS[typeId];
      if (!def) return null;

      const cfg = StickRun.CONFIG;
      let y = cfg.GROUND_Y - def.height;
      if (def.placement === "ceiling") {
        y = 0;
      } else if (def.placement === "air") {
        y = cfg.GROUND_Y - def.airOffsetFromGround;
      }

      return {
        id: def.id,
        def,
        x: cfg.CANVAS_WIDTH + (xOffset || 0),
        y,
        width: def.width,
        height: def.height,
        passed: false,
        alpha: 1,
        bobPhase: Math.random() * Math.PI * 2,
      };
    }

    _spawnCoin(x, y) {
      this.coins.push({
        x,
        y,
        size: 26,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }

    spawnCoinRain(playerX) {
      const groundY = StickRun.CONFIG.GROUND_Y;
      for (let i = 0; i < 8; i++) {
        const waveY = i % 2 === 0 ? groundY - 46 : groundY - 82;
        this._spawnCoin(playerX + 110 + i * 44, waveY);
      }
    }

    _spawnCoinsForObstacle(obs) {
      const groundY = StickRun.CONFIG.GROUND_Y;
      // Munculkan koin di jalur yang mengarahkan pemain (lompat di atas atau slide di bawah)
      if (obs.def.placement === "ceiling" || obs.id === "gate_slide") {
        // Koin berjajar rendah di bawah rantai/gawang slide!
        for (let i = 0; i < 3; i++) {
          this._spawnCoin(obs.x + 12 + i * 32, groundY - 28);
        }
      } else if (obs.def.requiresSkill) {
        // Koin sejajar di depan rintangan skill sebagai bonus saat menembus
        for (let i = 0; i < 2; i++) {
          this._spawnCoin(obs.x - 70 + i * 34, groundY - 50);
        }
      } else if (Math.random() < 0.72) {
        // Lengkungan koin di atas rintangan untuk diambil saat lompat
        const topY = Math.min(obs.y - 38, groundY - 100);
        for (let i = 0; i < 3; i++) {
          const arcY = topY - (i === 1 ? 16 : 0);
          this._spawnCoin(obs.x - 14 + i * 32, arcY);
        }
      }
    }

    _spawnWave(score, speed) {
      const allDefs = Object.values(StickRun.OBSTACLE_DEFS);
      const unlocked = allDefs.filter((d) => score >= (d.minScore || 0));
      const pick = unlocked[Math.floor(Math.random() * unlocked.length)];
      const pickId = pick.id;

      // Peluang pola kombinasi (lompat lalu slide) setelah skor > 100
      const canCombo = score > 100 && Math.random() < 0.22;

      if (canCombo) {
        const firstType = Math.random() < 0.5 ? "gate_hurdle" : "crate_single";
        const secondType = Math.random() < 0.5 ? "chain_hang" : "gate_slide";
        const gapBetween = 255 + speed * 0.25;

        const obs1 = this._createObstacle(firstType, 20);
        const obs2 = this._createObstacle(secondType, 20 + gapBetween);
        if (obs1) {
          this.obstacles.push(obs1);
          this._spawnCoinsForObstacle(obs1);
        }
        if (obs2) {
          this.obstacles.push(obs2);
          this._spawnCoinsForObstacle(obs2);
        }

        this.spawnCooldownDist = gapBetween + 340 + speed * 0.34;
        return;
      }

      const obs = this._createObstacle(pickId, 20);
      if (obs) {
        this.obstacles.push(obs);
        this._spawnCoinsForObstacle(obs);
      }

      // Beri ruang lebih lega jika rintangan wajib skill agar pemain sempat menekan tombol skill
      const extraSkillSpace = obs && obs.def.requiresSkill ? 110 : 0;
      const minReactionDist = 255 + speed * 0.34 + extraSkillSpace;
      this.spawnCooldownDist = minReactionDist + Math.random() * 180;
    }

    destroyObstacle(index, awardCoinsCallback) {
      const obs = this.obstacles[index];
      if (!obs) return;
      const cx = obs.x + obs.width / 2;
      const cy = obs.y + obs.height / 2;
      this.particles.emitSkillBurst(cx, cy, obs.def.requiresSkill ? "#38bdf8" : "#f97316");
      this.particles.emitFloatingText(cx, cy - 20, "HANCUR! +" + obs.def.points, "#38bdf8");
      if (awardCoinsCallback) {
        awardCoinsCallback(obs.def.points);
      }
      this.obstacles.splice(index, 1);
    }

    destroyAllInFront(playerX, onEachDestroyed) {
      let count = 0;
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        if (obs.x + obs.width >= playerX - 30) {
          this.destroyObstacle(i, onEachDestroyed);
          count++;
        }
      }
      return count;
    }

    getHitbox(obs) {
      const def = obs.def;
      if (def.customHitbox) {
        return {
          x: obs.x + def.customHitbox.xOffset,
          y: obs.y + def.customHitbox.yOffset,
          width: def.customHitbox.width,
          height: def.customHitbox.height,
        };
      }
      const ins = def.hitboxInset || { top: 4, right: 4, bottom: 4, left: 4 };
      return {
        x: obs.x + ins.left,
        y: obs.y + ins.top,
        width: obs.width - ins.left - ins.right,
        height: obs.height - ins.top - ins.bottom,
      };
    }

    update(dt, speed, score, player, onScoreGain, onCoinGain) {
      this.time += dt;

      this.spawnCooldownDist -= speed * dt;
      if (this.spawnCooldownDist <= 0) {
        this._spawnWave(score, speed);
      }

      // Update rintangan & hilangkan yang sudah lewat
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        const mult = obs.def.speedMultiplier || 1;
        obs.x -= speed * mult * dt;

        if (obs.def.category === "bird") {
          obs.y += Math.sin(this.time * 7 + obs.bobPhase) * 28 * dt;
        } else if (obs.def.category === "bomb") {
          this.particles.emitFuseSpark(obs.x + obs.width * 0.78, obs.y + 8);
        }

        if (!obs.passed && obs.x + obs.width < player.x - 16) {
          obs.passed = true;
          onScoreGain(obs.def.points);
          this.particles.emitFloatingText(player.x + 10, player.y - 84, "+" + obs.def.points, "#4ade80");
          this.sound.playPoint();
        }

        if (obs.x < 45) {
          obs.alpha = Math.max(0, (obs.x + obs.width) / (obs.width + 45));
        }

        if (obs.x + obs.width < -StickRun.CONFIG.DESPAWN_MARGIN_LEFT) {
          this.obstacles.splice(i, 1);
        }
      }

      // Update Koin & Efek Magnet Koin
      const pBox = player.getHitbox();
      const px = player.x;
      const py = player.y - 36;
      const magnetActive = player.magnetTimer > 0;

      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.x -= speed * dt;

        if (magnetActive) {
          const dx = px - (c.x + c.size / 2);
          const dy = py - (c.y + c.size / 2);
          const dist = Math.hypot(dx, dy);
          if (dist < 380 && dist > 1) {
            c.x += (dx / dist) * 620 * dt;
            c.y += (dy / dist) * 620 * dt;
          }
        }

        // Cek pengambilan koin
        const hitCoin =
          pBox.x < c.x + c.size &&
          pBox.x + pBox.width > c.x &&
          pBox.y < c.y + c.size &&
          pBox.y + pBox.height > c.y;

        if (hitCoin) {
          const baseCoin = StickRun.CONFIG.COIN_VALUE || 3;
          const bonus = magnetActive ? baseCoin * 2 : baseCoin;
          this.particles.emitCoinSparkle(c.x + c.size / 2, c.y + c.size / 2);
          this.particles.emitFloatingText(c.x + 12, c.y - 8, `+${bonus} Koin`, "#fde047");
          this.sound.playCoin();
          if (onCoinGain) onCoinGain(bonus);
          this.coins.splice(i, 1);
          continue;
        }

        if (c.x + c.size < -StickRun.CONFIG.DESPAWN_MARGIN_LEFT) {
          this.coins.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      // Gambar Koin
      const coinImg = this.assets.get("coin");
      for (let i = 0; i < this.coins.length; i++) {
        const c = this.coins[i];
        const bobY = c.y + Math.sin(this.time * 6 + c.bobPhase) * 4;
        ctx.save();
        if (coinImg) {
          ctx.drawImage(coinImg, c.x, bobY, c.size, c.size);
        } else {
          ctx.fillStyle = "#facc15";
          ctx.beginPath();
          ctx.arc(c.x + c.size / 2, bobY + c.size / 2, c.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Gambar Rintangan
      for (let i = 0; i < this.obstacles.length; i++) {
        const obs = this.obstacles[i];
        const def = obs.def;

        ctx.save();
        ctx.globalAlpha = obs.alpha;

        if (def.category === "crate") {
          this._drawStackedCrates(ctx, obs);
        } else if (def.category === "crate_pyramid") {
          this._drawPyramidCrates(ctx, obs);
        } else if (def.category === "chain") {
          this._drawChain(ctx, obs);
        } else if (def.category === "bird") {
          this._drawBird(ctx, obs);
        } else {
          this._drawSprite(ctx, obs);
        }

        // Petunjuk berkedip untuk rintangan wajib skill
        if (def.requiresSkill && obs.x > 80 && obs.x < StickRun.CONFIG.CANVAS_WIDTH - 20) {
          const pulse = 0.7 + Math.sin(this.time * 10) * 0.3;
          ctx.globalAlpha = obs.alpha * pulse;
          ctx.font = "800 13px 'Segoe UI', sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#0f172a";
          ctx.fillText(def.skillHint, obs.x + obs.width / 2 + 1, obs.y - 10 + 1);
          ctx.fillStyle = "#38bdf8";
          ctx.fillText(def.skillHint, obs.x + obs.width / 2, obs.y - 10);
        }

        ctx.restore();
      }
    }

    _drawSprite(ctx, obs) {
      const img = this.assets.get(obs.def.assetKey);
      if (img) {
        ctx.drawImage(img, obs.x, obs.y, obs.width, obs.height);
      } else {
        ctx.fillStyle = "#e11d48";
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      }
    }

    _drawStackedCrates(ctx, obs) {
      const img = this.assets.get("crate");
      const rows = obs.def.stackRows || 1;
      const boxSize = obs.width;
      for (let r = 0; r < rows; r++) {
        const by = obs.y + obs.height - (r + 1) * boxSize;
        if (img) {
          ctx.drawImage(img, obs.x, by, boxSize, boxSize);
        } else {
          ctx.fillStyle = "#b45309";
          ctx.fillRect(obs.x, by, boxSize, boxSize);
        }
      }
    }

    _drawPyramidCrates(ctx, obs) {
      const img = this.assets.get("crate");
      const box = 45;
      const coords = [
        [obs.x, obs.y + box],
        [obs.x + box + 2, obs.y + box],
        [obs.x + box * 0.5 + 1, obs.y],
      ];
      for (let i = 0; i < coords.length; i++) {
        const [cx, cy] = coords[i];
        if (img) {
          ctx.drawImage(img, cx, cy, box, box);
        } else {
          ctx.fillStyle = "#b45309";
          ctx.fillRect(cx, cy, box, box);
        }
      }
    }

    _drawChain(ctx, obs) {
      const img = this.assets.get("chain");
      const sway = Math.sin(this.time * 3.5 + obs.bobPhase) * 0.045;
      ctx.translate(obs.x + obs.width / 2, 0);
      ctx.rotate(sway);
      if (img) {
        ctx.drawImage(img, -obs.width / 2, 0, obs.width, obs.height);
      } else {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(-10, 0, 20, obs.height);
      }
    }

    _drawBird(ctx, obs) {
      const frame = Math.floor(this.time * 10 + obs.bobPhase) % 2 === 0 ? "bird1" : "bird2";
      const img = this.assets.get(frame);
      if (img) {
        ctx.drawImage(img, obs.x, obs.y, obs.width, obs.height);
      } else {
        ctx.fillStyle = "#2563eb";
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      }
    }
  }

  StickRun.ObstacleManager = ObstacleManager;
})(window);
