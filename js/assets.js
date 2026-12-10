/**
 * Pengelola Asset Gambar Browser (SVG/PNG)
 * Seluruh gambar disimpan lokal agar bekerja 100% offline.
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});

  const ASSET_MANIFEST = {
    crate: "assets/images/crate.svg",
    trashBin: "assets/images/trash_bin.svg",
    wall: "assets/images/wall.svg",
    buildingObstacle: "assets/images/building_obstacle.svg",
    chain: "assets/images/chain.svg",
    gateSlide: "assets/images/gate_slide.svg",
    gateHurdle: "assets/images/gate_hurdle.svg",
    bird1: "assets/images/bird_1.svg",
    bird2: "assets/images/bird_2.svg",
    bomb: "assets/images/bomb.svg",
    steelBarricade: "assets/images/steel_barricade.svg",
    laserGate: "assets/images/laser_gate.svg",
    coin: "assets/images/coin.svg",
    cloud1: "assets/images/cloud_1.svg",
    cloud2: "assets/images/cloud_2.svg",
    buildingBg1: "assets/images/building_bg_1.svg",
    buildingBg2: "assets/images/building_bg_2.svg",

    // Asset Shop (Baju, Aura, Skill)
    outfitClassic: "assets/images/outfit_classic.svg",
    outfitNinja: "assets/images/outfit_ninja.svg",
    outfitCyber: "assets/images/outfit_cyber.svg",
    outfitSamurai: "assets/images/outfit_samurai.svg",
    outfitGalaxy: "assets/images/outfit_galaxy.svg",
    outfitDragon: "assets/images/outfit_dragon.svg",
    outfitPhantom: "assets/images/outfit_phantom.svg",

    auraNone: "assets/images/aura_none.svg",
    auraFire: "assets/images/aura_fire.svg",
    auraLightning: "assets/images/aura_lightning.svg",
    auraEmerald: "assets/images/aura_emerald.svg",
    auraVoid: "assets/images/aura_void.svg",
    auraGolden: "assets/images/aura_golden.svg",
    auraRainbow: "assets/images/aura_rainbow.svg",

    skillDash: "assets/images/skill_dash.svg",
    skillShield: "assets/images/skill_shield.svg",
    skillBlast: "assets/images/skill_blast.svg",
    skillMagnet: "assets/images/skill_magnet.svg",
    skillSlowmo: "assets/images/skill_slowmo.svg",
    skillCoinRain: "assets/images/skill_coinrain.svg",
  };

  class AssetManager {
    constructor() {
      this.images = {};
      this.manifest = ASSET_MANIFEST;
      this.loadedCount = 0;
      this.totalCount = Object.keys(ASSET_MANIFEST).length;
    }

    loadAll() {
      const entries = Object.entries(ASSET_MANIFEST);
      const promises = entries.map(([key, src]) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            this.images[key] = img;
            this.loadedCount += 1;
            resolve({ key, ok: true });
          };
          img.onerror = () => {
            this.images[key] = null;
            this.loadedCount += 1;
            resolve({ key, ok: false });
          };
          img.src = src;
        });
      });

      return Promise.all(promises);
    }

    get(key) {
      return this.images[key] || null;
    }

    getPath(key) {
      return ASSET_MANIFEST[key] || "";
    }
  }

  StickRun.AssetManager = AssetManager;
})(window);
