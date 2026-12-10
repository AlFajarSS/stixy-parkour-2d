/**
 * Database Offline Game Per-Perangkat (Katalog Shop + IndexedDB/localStorage)
 * - Setiap laptop/perangkat memiliki ID & profil tersendiri (koin & high score terpisah per laptop).
 * - Menyimpan Baju (Outfit), Aura, Skill, Koin, dan High Score secara lokal.
 */
(function (global) {
  "use strict";

  const StickRun = (global.StickRun = global.StickRun || {});

  /**
   * Katalog Item Shop (Database Terstruktur)
   */
  StickRun.SHOP_CATALOG = {
    outfits: [
      {
        id: "outfit_classic",
        category: "outfits",
        name: "Kaos Klasik",
        price: 0,
        rarity: "Starter",
        description: "Penampilan klasik Stickman dengan ikat kepala merah ikonik.",
        assetKey: "outfitClassic",
        style: {
          bodyColor: "#0f172a",
          headFill: "#f8fafc",
          headband: "#ef4444",
          torsoAccent: "#ef4444",
          limbWidth: 5,
        },
      },
      {
        id: "outfit_ninja",
        category: "outfits",
        name: "Ninja Bayangan",
        price: 95,
        rarity: "Rare",
        description: "Setelan ninja gelap dengan ikat kepala ungu dan syal cepat.",
        assetKey: "outfitNinja",
        style: {
          bodyColor: "#312e81",
          headFill: "#1e1b4b",
          headband: "#a855f7",
          torsoAccent: "#a855f7",
          limbWidth: 5.5,
        },
      },
      {
        id: "outfit_cyber",
        category: "outfits",
        name: "Jaket Cyber Neon",
        price: 180,
        rarity: "Epic",
        description: "Jaket futuristik biru neon dengan visor cahaya cyan.",
        assetKey: "outfitCyber",
        style: {
          bodyColor: "#0284c7",
          headFill: "#0f172a",
          headband: "#22d3ee",
          torsoAccent: "#67e8f9",
          limbWidth: 5.5,
          visor: "#22d3ee",
        },
      },
      {
        id: "outfit_samurai",
        category: "outfits",
        name: "Armor Samurai Emas",
        price: 280,
        rarity: "Epic",
        description: "Zirah merah-emas gagah yang memancarkan ketangguhan.",
        assetKey: "outfitSamurai",
        style: {
          bodyColor: "#b91c1c",
          headFill: "#fef3c7",
          headband: "#fbbf24",
          torsoAccent: "#facc15",
          limbWidth: 6,
        },
      },
      {
        id: "outfit_dragon",
        category: "outfits",
        name: "Jubah Naga Api",
        price: 360,
        rarity: "Epic",
        description: "Baju sisik naga merah menyala dengan visor bara keemasan.",
        assetKey: "outfitDragon",
        style: {
          bodyColor: "#dc2626",
          headFill: "#450a0a",
          headband: "#f97316",
          torsoAccent: "#fde047",
          limbWidth: 6,
          visor: "#fb923c",
        },
      },
      {
        id: "outfit_galaxy",
        category: "outfits",
        name: "Kostum Kosmik",
        price: 440,
        rarity: "Legendary",
        description: "Kostum antariksa bercahaya ungu-magenta dengan aura bintang.",
        assetKey: "outfitGalaxy",
        style: {
          bodyColor: "#7e22ce",
          headFill: "#0f0728",
          headband: "#f472b6",
          torsoAccent: "#fde047",
          limbWidth: 6,
          visor: "#f472b6",
        },
      },
      {
        id: "outfit_phantom",
        category: "outfits",
        name: "Setelan Phantom Es",
        price: 540,
        rarity: "Legendary",
        description: "Zirah kristal es putih-biru tajam dengan visor biru beku.",
        assetKey: "outfitPhantom",
        style: {
          bodyColor: "#0369a1",
          headFill: "#e0f2fe",
          headband: "#38bdf8",
          torsoAccent: "#ffffff",
          limbWidth: 6,
          visor: "#0ea5e9",
        },
      },
    ],
    auras: [
      {
        id: "aura_none",
        category: "auras",
        name: "Tanpa Aura",
        price: 0,
        rarity: "Starter",
        description: "Berlari murni tanpa efek aura tambahan.",
        assetKey: "auraNone",
        effect: null,
      },
      {
        id: "aura_fire",
        category: "auras",
        name: "Aura Api Membara",
        price: 120,
        rarity: "Rare",
        description: "Lingkaran energi api oranye-merah dengan bara api melayang.",
        assetKey: "auraFire",
        effect: { primary: "#f97316", secondary: "#fde047", glow: "rgba(249,115,22,0.42)", type: "fire" },
      },
      {
        id: "aura_lightning",
        category: "auras",
        name: "Aura Petir Biru",
        price: 200,
        rarity: "Epic",
        description: "Percikan listrik biru cyan yang menyambar di sekitar tubuh.",
        assetKey: "auraLightning",
        effect: { primary: "#22d3ee", secondary: "#ffffff", glow: "rgba(34,211,238,0.45)", type: "lightning" },
      },
      {
        id: "aura_emerald",
        category: "auras",
        name: "Aura Angin Zamrud",
        price: 270,
        rarity: "Epic",
        description: "Pusaran angin hijau zamrud yang memberi kelincahan ekstra.",
        assetKey: "auraEmerald",
        effect: { primary: "#10b981", secondary: "#a7f3d0", glow: "rgba(16,185,129,0.4)", type: "wind" },
      },
      {
        id: "aura_void",
        category: "auras",
        name: "Aura Bayangan Void",
        price: 350,
        rarity: "Epic",
        description: "Energi kegelapan ungu pekat yang berputar di sekeliling karakter.",
        assetKey: "auraVoid",
        effect: { primary: "#9333ea", secondary: "#f0abfc", glow: "rgba(147,51,234,0.45)", type: "void" },
      },
      {
        id: "aura_golden",
        category: "auras",
        name: "Aura Raja Emas",
        price: 420,
        rarity: "Legendary",
        description: "Cahaya emas mewah dan bintang berkilau di setiap langkah.",
        assetKey: "auraGolden",
        effect: { primary: "#facc15", secondary: "#fef9c3", glow: "rgba(250,204,21,0.48)", type: "gold" },
      },
      {
        id: "aura_rainbow",
        category: "auras",
        name: "Aura Pelangi Prismatik",
        price: 560,
        rarity: "Legendary",
        description: "Cahaya spektrum pelangi yang terus berubah warna secara dinamis.",
        assetKey: "auraRainbow",
        effect: { primary: "#ec4899", secondary: "#38bdf8", glow: "rgba(236,72,153,0.42)", type: "rainbow" },
      },
    ],
    skills: [
      {
        id: "skill_dash",
        category: "skills",
        name: "Dash Penghancur",
        keyBind: "Q",
        keyCode: "KeyQ",
        altKey: "1",
        price: 0,
        rarity: "Starter",
        cooldown: 5.5,
        duration: 0.6,
        description: "Melesat kebal ke depan & menghancurkan Barikade Baja atau Gerbang Laser!",
        assetKey: "skillDash",
      },
      {
        id: "skill_shield",
        category: "skills",
        name: "Perisai Energi",
        keyBind: "E",
        keyCode: "KeyE",
        altKey: "2",
        price: 140,
        rarity: "Rare",
        cooldown: 11.0,
        duration: 5.0,
        description: "Perisai pelindung selama 5 detik yang menahan 1 benturan rintangan/bom/laser.",
        assetKey: "skillShield",
      },
      {
        id: "skill_magnet",
        category: "skills",
        name: "Magnet Koin",
        keyBind: "C",
        keyCode: "KeyC",
        altKey: "4",
        price: 170,
        rarity: "Rare",
        cooldown: 13.0,
        duration: 8.0,
        description: "Menarik semua koin di layar otomatis selama 8 detik + menggandakan nilai koin!",
        assetKey: "skillMagnet",
      },
      {
        id: "skill_blast",
        category: "skills",
        name: "Gelombang Kejut",
        keyBind: "F",
        keyCode: "KeyF",
        altKey: "3",
        price: 220,
        rarity: "Epic",
        cooldown: 14.0,
        duration: 0.4,
        description: "Meledakkan seluruh rintangan di depan layar dan mengubahnya menjadi +6 Koin!",
        assetKey: "skillBlast",
      },
      {
        id: "skill_slowmo",
        category: "skills",
        name: "Kronos (Slow-Mo)",
        keyBind: "V",
        keyCode: "KeyV",
        altKey: "5",
        price: 270,
        rarity: "Epic",
        cooldown: 15.0,
        duration: 5.0,
        description: "Memperlambat kecepatan rintangan & dunia hingga 50% selama 5 detik!",
        assetKey: "skillSlowmo",
      },
      {
        id: "skill_coinrain",
        category: "skills",
        name: "Hujan Koin",
        keyBind: "X",
        keyCode: "KeyX",
        altKey: "6",
        price: 330,
        rarity: "Legendary",
        cooldown: 16.0,
        duration: 0.5,
        description: "Memunculkan barisan 8 Koin Emas di depan jalur untuk panen koin cepat!",
        assetKey: "skillCoinRain",
      },
    ],
  };

  // Versi v3: mereset high score sebelumnya & mengikat data ke ID perangkat lokal masing-masing laptop
  const DB_NAME = "StickmanRunnerDB";
  const DB_VERSION = 2;
  const STORE_NAME = "player_profile_v3";
  const DEVICE_ID_KEY = "stickrun_device_id_v3";
  const LS_BACKUP_PREFIX = "stickrun_profile_v3_";

  const LEGACY_KEYS = ["stickrun_highscore_v1", "stickrun_db_backup_v2"];

  function getOrCreateLocalDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = "dev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch (_) {
      return "dev_local_session";
    }
  }

  class StickDatabase {
    constructor() {
      this.db = null;
      this.deviceId = getOrCreateLocalDeviceId();
      this.profile = this._createFreshProfile();
    }

    _createFreshProfile() {
      return {
        id: this.deviceId,
        coins: 30,
        highScore: 0,
        ownedOutfits: ["outfit_classic"],
        ownedAuras: ["aura_none"],
        ownedSkills: ["skill_dash"],
        equippedOutfit: "outfit_classic",
        equippedAura: "aura_none",
        totalRuns: 0,
      };
    }

    _mergeWithDefaults(raw) {
      const def = this._createFreshProfile();
      if (!raw || typeof raw !== "object" || raw.id !== this.deviceId) return def;
      return {
        ...def,
        ...raw,
        id: this.deviceId,
        ownedOutfits: Array.from(new Set([...def.ownedOutfits, ...(raw.ownedOutfits || [])])),
        ownedAuras: Array.from(new Set([...def.ownedAuras, ...(raw.ownedAuras || [])])),
        ownedSkills: Array.from(new Set([...def.ownedSkills, ...(raw.ownedSkills || [])])),
      };
    }

    _clearLegacyStorage() {
      try {
        for (const k of LEGACY_KEYS) {
          localStorage.removeItem(k);
        }
      } catch (_) {}
    }

    async init() {
      // Hapus data versi lama agar high score sebelumnya ter-reset bersih
      this._clearLegacyStorage();

      let lsData = null;
      try {
        const str = localStorage.getItem(LS_BACKUP_PREFIX + this.deviceId);
        if (str) lsData = JSON.parse(str);
      } catch (_) {}

      if (typeof indexedDB !== "undefined") {
        try {
          this.db = await this._openIDB();
          const idbData = await this._readIDB();
          if (idbData && idbData.id === this.deviceId) {
            this.profile = this._mergeWithDefaults(idbData);
          } else if (lsData && lsData.id === this.deviceId) {
            this.profile = this._mergeWithDefaults(lsData);
            await this._saveIDB();
          } else {
            this.profile = this._createFreshProfile();
            await this._saveIDB();
          }
          this._saveLS();
          return this.profile;
        } catch (_) {
          // Fallback ke localStorage
        }
      }

      if (lsData && lsData.id === this.deviceId) {
        this.profile = this._mergeWithDefaults(lsData);
      }
      this._saveLS();
      return this.profile;
    }

    _openIDB() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          // Hapus store versi 1 lama agar high score lama benar-benar bersih
          if (db.objectStoreNames.contains("player_profile")) {
            db.deleteObjectStore("player_profile");
          }
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: "id" });
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = (e) => reject(e.target.error);
      });
    }

    _readIDB() {
      return new Promise((resolve, reject) => {
        if (!this.db) return resolve(null);
        const tx = this.db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(this.deviceId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    }

    _saveIDB() {
      return new Promise((resolve) => {
        if (!this.db) return resolve();
        try {
          const tx = this.db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(this.profile);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) {
          resolve();
        }
      });
    }

    _saveLS() {
      try {
        localStorage.setItem(LS_BACKUP_PREFIX + this.deviceId, JSON.stringify(this.profile));
      } catch (_) {}
    }

    async persist() {
      this._saveLS();
      await this._saveIDB();
    }

    async resetDeviceProfile() {
      this.profile = this._createFreshProfile();
      await this.persist();
      return this.profile;
    }

    getProfile() {
      return this.profile;
    }

    getEquippedOutfit() {
      const list = StickRun.SHOP_CATALOG.outfits;
      return list.find((o) => o.id === this.profile.equippedOutfit) || list[0];
    }

    getEquippedAura() {
      const list = StickRun.SHOP_CATALOG.auras;
      return list.find((a) => a.id === this.profile.equippedAura) || list[0];
    }

    isOwned(category, itemId) {
      if (category === "outfits") return this.profile.ownedOutfits.includes(itemId);
      if (category === "auras") return this.profile.ownedAuras.includes(itemId);
      if (category === "skills") return this.profile.ownedSkills.includes(itemId);
      return false;
    }

    isEquipped(category, itemId) {
      if (category === "outfits") return this.profile.equippedOutfit === itemId;
      if (category === "auras") return this.profile.equippedAura === itemId;
      if (category === "skills") return this.profile.ownedSkills.includes(itemId);
      return false;
    }

    async addCoins(amount) {
      if (amount <= 0) return;
      this.profile.coins += amount;
      await this.persist();
    }

    async buyItem(category, itemId) {
      const list = StickRun.SHOP_CATALOG[category] || [];
      const item = list.find((it) => it.id === itemId);
      if (!item) return { ok: false, reason: "Item tidak ditemukan" };
      if (this.isOwned(category, itemId)) return { ok: false, reason: "Sudah dimiliki" };
      if (this.profile.coins < item.price) return { ok: false, reason: "Koin tidak cukup!" };

      this.profile.coins -= item.price;
      if (category === "outfits") {
        this.profile.ownedOutfits.push(itemId);
        this.profile.equippedOutfit = itemId;
      } else if (category === "auras") {
        this.profile.ownedAuras.push(itemId);
        this.profile.equippedAura = itemId;
      } else if (category === "skills") {
        this.profile.ownedSkills.push(itemId);
      }

      await this.persist();
      return { ok: true, item };
    }

    async equipItem(category, itemId) {
      if (!this.isOwned(category, itemId)) return false;
      if (category === "outfits") this.profile.equippedOutfit = itemId;
      else if (category === "auras") this.profile.equippedAura = itemId;
      await this.persist();
      return true;
    }

    async recordRunResult({ score, coinsEarned }) {
      this.profile.totalRuns += 1;
      if (coinsEarned > 0) {
        this.profile.coins += coinsEarned;
      }
      const isNewHigh = score > this.profile.highScore;
      if (isNewHigh) {
        this.profile.highScore = score;
      }
      await this.persist();
      return { isNewHigh };
    }
  }

  StickRun.StickDatabase = StickDatabase;
})(window);
