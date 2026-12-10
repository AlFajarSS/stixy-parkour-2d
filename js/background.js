/**
 * Latar Belakang Paralaks & Tema Langit Per Level
 * Menampilkan Awan, Gedung, Bangunan, Matahari/Bulan, dan lintasan jalan.
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});

  const THEME_PALETTES = {
    morning: { top: [56, 189, 248], bot: [224, 242, 254], isNight: false, orb: "rgba(253, 224, 71, 0.95)" },
    afternoon: { top: [14, 165, 233], bot: [254, 240, 138], isNight: false, orb: "rgba(251, 191, 36, 0.95)" },
    sunset: { top: [124, 58, 237], bot: [251, 146, 60], isNight: false, orb: "rgba(253, 186, 116, 0.95)" },
    night: { top: [15, 23, 42], bot: [51, 65, 85], isNight: true, orb: "rgba(241, 245, 249, 0.92)" },
    storm: { top: [69, 10, 10], bot: [107, 33, 168], isNight: true, orb: "rgba(248, 113, 113, 0.85)" },
  };

  class Background {
    constructor(assets) {
      this.assets = assets;
      this.clouds = [];
      this.farBuildings = [];
      this.midBuildings = [];
      this.roadOffset = 0;
      this.cycleTime = 0;
      this.theme = "morning";

      this._initScenery();
    }

    setTheme(theme) {
      this.theme = theme || "morning";
    }

    _initScenery() {
      const W = StickRun.CONFIG.CANVAS_WIDTH;
      this.clouds.length = 0;
      this.farBuildings.length = 0;
      this.midBuildings.length = 0;

      for (let i = 0; i < 6; i++) {
        this.clouds.push({
          x: i * 190 + Math.random() * 60,
          y: 35 + Math.random() * 115,
          scale: 0.65 + Math.random() * 0.5,
          speedFactor: 0.08 + Math.random() * 0.06,
          variant: i % 2 === 0 ? "cloud1" : "cloud2",
        });
      }

      let fx = 0;
      while (fx < W + 240) {
        const w = 70 + Math.random() * 65;
        const h = 110 + Math.random() * 140;
        this.farBuildings.push({ x: fx, width: w, height: h });
        fx += w + 8 + Math.random() * 16;
      }

      let mx = 0;
      let idx = 0;
      while (mx < W + 260) {
        const w = 90 + Math.random() * 45;
        const h = 140 + Math.random() * 85;
        this.midBuildings.push({
          x: mx,
          width: w,
          height: h,
          assetKey: idx % 2 === 0 ? "buildingBg1" : "buildingBg2",
        });
        mx += w + 18 + Math.random() * 30;
        idx++;
      }
    }

    reset() {
      this.cycleTime = 0;
      this.roadOffset = 0;
      this._initScenery();
    }

    update(dt, speed) {
      const W = StickRun.CONFIG.CANVAS_WIDTH;
      this.cycleTime += dt;
      this.roadOffset = (this.roadOffset + speed * dt) % 80;

      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        c.x -= speed * c.speedFactor * dt;
        const approxWidth = 140 * c.scale;
        if (c.x + approxWidth < -20) {
          c.x = W + 30 + Math.random() * 90;
          c.y = 32 + Math.random() * 120;
          c.scale = 0.65 + Math.random() * 0.5;
        }
      }

      let maxFarRight = 0;
      for (let i = 0; i < this.farBuildings.length; i++) {
        const b = this.farBuildings[i];
        b.x -= speed * 0.16 * dt;
        if (b.x + b.width > maxFarRight) maxFarRight = b.x + b.width;
      }
      for (let i = 0; i < this.farBuildings.length; i++) {
        const b = this.farBuildings[i];
        if (b.x + b.width < -20) {
          b.x = maxFarRight + 10 + Math.random() * 14;
          b.height = 110 + Math.random() * 140;
          maxFarRight = b.x + b.width;
        }
      }

      let maxMidRight = 0;
      for (let i = 0; i < this.midBuildings.length; i++) {
        const b = this.midBuildings[i];
        b.x -= speed * 0.30 * dt;
        if (b.x + b.width > maxMidRight) maxMidRight = b.x + b.width;
      }
      for (let i = 0; i < this.midBuildings.length; i++) {
        const b = this.midBuildings[i];
        if (b.x + b.width < -20) {
          b.x = maxMidRight + 18 + Math.random() * 30;
          b.height = 140 + Math.random() * 85;
          maxMidRight = b.x + b.width;
        }
      }
    }

    _lerpColor(a, b, t) {
      const r = Math.round(a[0] + (b[0] - a[0]) * t);
      const g = Math.round(a[1] + (b[1] - a[1]) * t);
      const bl = Math.round(a[2] + (b[2] - a[2]) * t);
      return `rgb(${r},${g},${bl})`;
    }

    draw(ctx, score) {
      const W = StickRun.CONFIG.CANVAS_WIDTH;
      const H = StickRun.CONFIG.CANVAS_HEIGHT;
      const groundY = StickRun.CONFIG.GROUND_Y;

      let topColor, botColor, isNight, orbColor;

      if (this.theme === "cycle") {
        const phase = (score / 500) % 3;
        const m = THEME_PALETTES.morning;
        const s = THEME_PALETTES.sunset;
        const n = THEME_PALETTES.night;
        if (phase < 1) {
          topColor = this._lerpColor(m.top, s.top, phase);
          botColor = this._lerpColor(m.bot, s.bot, phase);
        } else if (phase < 2) {
          topColor = this._lerpColor(s.top, n.top, phase - 1);
          botColor = this._lerpColor(s.bot, n.bot, phase - 1);
        } else {
          topColor = this._lerpColor(n.top, m.top, phase - 2);
          botColor = this._lerpColor(n.bot, m.bot, phase - 2);
        }
        isNight = phase > 1.25 && phase < 2.55;
        orbColor = isNight ? n.orb : m.orb;
      } else {
        const pal = THEME_PALETTES[this.theme] || THEME_PALETTES.morning;
        topColor = `rgb(${pal.top[0]},${pal.top[1]},${pal.top[2]})`;
        botColor = `rgb(${pal.bot[0]},${pal.bot[1]},${pal.bot[2]})`;
        isNight = pal.isNight;
        orbColor = pal.orb;
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      skyGrad.addColorStop(0, topColor);
      skyGrad.addColorStop(1, botColor);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, groundY);

      // Matahari / Bulan
      const orbX = W * 0.82;
      const orbY = 82 + Math.sin(this.cycleTime * 0.25) * 6;
      ctx.save();
      ctx.fillStyle = orbColor;
      ctx.shadowColor = orbColor;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(orbX, orbY, isNight ? 24 : 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Awan
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        const img = this.assets.get(c.variant);
        ctx.save();
        ctx.globalAlpha = isNight ? 0.35 : 0.9;
        if (img) {
          ctx.drawImage(img, c.x, c.y, 130 * c.scale, 58 * c.scale);
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(c.x + 50, c.y + 24, 48 * c.scale, 20 * c.scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Gedung jauh
      ctx.fillStyle = isNight ? "rgba(15, 23, 42, 0.65)" : "rgba(71, 85, 105, 0.35)";
      for (let i = 0; i < this.farBuildings.length; i++) {
        const b = this.farBuildings[i];
        ctx.fillRect(b.x, groundY - b.height, b.width, b.height);
      }

      // Gedung & Bangunan tengah
      for (let i = 0; i < this.midBuildings.length; i++) {
        const b = this.midBuildings[i];
        const img = this.assets.get(b.assetKey);
        ctx.save();
        ctx.globalAlpha = 0.74;
        if (img) {
          ctx.drawImage(img, b.x, groundY - b.height, b.width, b.height);
        } else {
          ctx.fillStyle = "#475569";
          ctx.fillRect(b.x, groundY - b.height, b.width, b.height);
        }
        ctx.restore();
      }

      // Trotoar & Aspal
      ctx.fillStyle = "#475569";
      ctx.fillRect(0, groundY, W, 12);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(0, groundY, W, 3);

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, groundY + 12, W, H - (groundY + 12));

      ctx.fillStyle = "#94a3b8";
      for (let x = -this.roadOffset; x < W + 80; x += 80) {
        ctx.fillRect(x, groundY + 46, 42, 5);
      }
    }
  }

  StickRun.Background = Background;
})(window);
