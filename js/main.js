/**
 * Entry Point & Pengelola UI (Menu Awal, Shop Database, Skill Bar)
 */
(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const StickRun = global.StickRun;
    const canvas = document.getElementById("game-canvas");
    const previewCanvas = document.getElementById("menu-preview-canvas");
    const previewCtx = previewCanvas ? previewCanvas.getContext("2d") : null;

    // 1. Muat Asset Gambar & Database Offline
    const assets = new StickRun.AssetManager();
    await assets.loadAll();

    const db = new StickRun.StickDatabase();
    await db.init();

    const sound = new StickRun.SoundManager();
    const btnSound = document.getElementById("btn-sound");
    const updateSoundIcon = () => {
      btnSound.textContent = sound.muted ? "🔇" : "🔊";
    };
    updateSoundIcon();

    let currentShopTab = "outfits";
    let game = null;

    // Preview player terpisah untuk Menu Awal
    const previewParticles = new StickRun.ParticleSystem();
    const previewPlayer = new StickRun.Player(previewParticles, sound);
    previewPlayer.x = 70;
    previewPlayer.y = 112;

    const overlays = {
      mainMenu: document.getElementById("overlay-mainmenu"),
      shop: document.getElementById("overlay-shop"),
      guide: document.getElementById("overlay-guide"),
      pause: document.getElementById("overlay-pause"),
      gameOver: document.getElementById("overlay-gameover"),
    };

    const showToast = (msg, isError) => {
      const toast = document.getElementById("shop-toast");
      if (!toast) return;
      toast.textContent = msg;
      toast.className = "shop-toast " + (isError ? "shop-toast--err" : "shop-toast--ok");
      clearTimeout(showToast._timer);
      showToast._timer = setTimeout(() => {
        toast.className = "shop-toast";
      }, 2200);
    };

    const refreshPreviewCosmetics = () => {
      previewPlayer.setCosmetics(db.getEquippedOutfit(), db.getEquippedAura());
      if (game) game.applyCosmeticsFromDB();
    };

    const refreshMenuData = () => {
      const p = db.getProfile();
      document.getElementById("menu-coins").textContent = p.coins;
      document.getElementById("menu-highscore").textContent = p.highScore;
      document.getElementById("menu-runs").textContent = p.totalRuns;
      document.getElementById("shop-coins").textContent = p.coins;

      const outfit = db.getEquippedOutfit();
      const aura = db.getEquippedAura();
      document.getElementById("menu-equipped-text").textContent = `${outfit.name} • ${aura.name}`;

      refreshPreviewCosmetics();
    };

    const renderShopGrid = () => {
      const grid = document.getElementById("shop-grid");
      const p = db.getProfile();
      document.getElementById("shop-coins").textContent = p.coins;
      grid.innerHTML = "";

      const items = StickRun.SHOP_CATALOG[currentShopTab] || [];
      items.forEach((item) => {
        const owned = db.isOwned(currentShopTab, item.id);
        const equipped = db.isEquipped(currentShopTab, item.id);
        const canAfford = p.coins >= item.price;
        const imgPath = assets.getPath(item.assetKey);

        let btnLabel = "";
        let btnClass = "primary-btn";
        let btnDisabled = false;

        if (currentShopTab === "skills") {
          if (owned) {
            btnLabel = `✓ Aktif [${item.keyBind}]`;
            btnClass = "secondary-btn";
            btnDisabled = true;
          } else {
            btnLabel = `Beli 🪙 ${item.price}`;
            btnDisabled = !canAfford;
          }
        } else {
          if (equipped) {
            btnLabel = "✓ Dipakai";
            btnClass = "secondary-btn";
            btnDisabled = true;
          } else if (owned) {
            btnLabel = "Pakai";
            btnClass = "primary-btn";
          } else {
            btnLabel = `Beli 🪙 ${item.price}`;
            btnDisabled = !canAfford;
          }
        }

        const card = document.createElement("div");
        card.className = `shop-card ${equipped ? "shop-card--equipped" : ""}`;
        card.innerHTML = `
          <div class="shop-card-head">
            <img class="shop-icon" src="${imgPath}" alt="${item.name}" />
            <div>
              <span class="rarity-badge rarity-${item.rarity.toLowerCase()}">${item.rarity}</span>
              <h4>${item.name}</h4>
            </div>
          </div>
          <p class="shop-desc">${item.description}</p>
          <div class="shop-footer">
            <span class="shop-price">${item.price === 0 ? "Gratis" : "🪙 " + item.price}</span>
            <button class="${btnClass} shop-action-btn" type="button" ${btnDisabled ? "disabled" : ""}>${btnLabel}</button>
          </div>
        `;

        const btn = card.querySelector(".shop-action-btn");
        btn.addEventListener("click", async () => {
          if (!owned) {
            const res = await db.buyItem(currentShopTab, item.id);
            if (res.ok) {
              sound.playBuy();
              showToast(`Berhasil membeli ${item.name}!`, false);
            } else {
              showToast(res.reason, true);
            }
          } else if (currentShopTab !== "skills") {
            await db.equipItem(currentShopTab, item.id);
            sound.playPoint();
            showToast(`${item.name} sekarang dipakai!`, false);
          }
          refreshMenuData();
          renderShopGrid();
          if (game) game.ui.renderSkillBar(game);
        });

        grid.appendChild(card);
      });
    };

    const ui = {
      hudScore: document.getElementById("hud-score"),
      hudHighScore: document.getElementById("hud-highscore"),
      hudCoins: document.getElementById("hud-coins"),
      hudCleared: document.getElementById("hud-cleared"),
      hudSpeed: document.getElementById("hud-speed"),
      skillBar: document.getElementById("skill-bar"),

      onToggleMute: () => {
        sound.toggleMute();
        updateSoundIcon();
      },

      refreshMenuData,

      showScreen: (name) => {
        Object.values(overlays).forEach((el) => el && el.classList.remove("overlay--visible"));
        if (name && overlays[name]) {
          overlays[name].classList.add("overlay--visible");
        }
        const isPlaying = !name;
        document.getElementById("touch-footer").style.visibility = isPlaying ? "visible" : "hidden";
      },

      renderSkillBar: (gameInst) => {
        const p = db.getProfile();
        ui.skillBar.innerHTML = "";
        StickRun.SHOP_CATALOG.skills.forEach((sk) => {
          const owned = p.ownedSkills.includes(sk.id);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.id = `skill-btn-${sk.id}`;
          btn.className = `skill-slot ${owned ? "" : "skill-slot--locked"}`;
          btn.disabled = !owned;
          btn.title = owned ? `${sk.name} (${sk.keyBind}/${sk.altKey})` : `Beli ${sk.name} di Shop`;
          btn.innerHTML = `
            <img src="${assets.getPath(sk.assetKey)}" alt="${sk.name}" />
            <span class="skill-key">${sk.keyBind}</span>
            <span class="skill-name">${sk.name.split(" ")[0]}</span>
            <span class="skill-cd" id="skill-cd-${sk.id}">${owned ? "SIAP" : "🔒"}</span>
          `;
          if (owned) {
            btn.addEventListener("pointerdown", (e) => {
              e.preventDefault();
              gameInst.useSkill(sk.id);
            });
          }
          ui.skillBar.appendChild(btn);
        });
      },

      updateSkillBarState: (gameInst) => {
        const p = db.getProfile();
        StickRun.SHOP_CATALOG.skills.forEach((sk) => {
          if (!p.ownedSkills.includes(sk.id)) return;
          const cd = gameInst.skillCooldowns[sk.id] || 0;
          const btn = document.getElementById(`skill-btn-${sk.id}`);
          const cdEl = document.getElementById(`skill-cd-${sk.id}`);
          if (!btn || !cdEl) return;
          if (cd > 0) {
            btn.classList.add("skill-slot--cooling");
            cdEl.textContent = cd.toFixed(1) + "s";
          } else {
            btn.classList.remove("skill-slot--cooling");
            cdEl.textContent = "SIAP";
          }
        });
      },

      showGameOver: ({ score, highScore, cleared, coinsEarned, isNewHigh, isBomb, reason }) => {
        const badge = document.getElementById("gameover-badge");
        badge.textContent = isNewHigh ? "🏆 REKOR BARU!" : isBomb ? "💥 MELEDAK!" : "TERTABRAK!";
        badge.className = isNewHigh ? "modal-tag modal-tag--gold" : "modal-tag modal-tag--danger";

        document.getElementById("gameover-title").textContent = isNewHigh ? "High Score Baru!" : "Game Over";
        document.getElementById("gameover-reason").textContent = reason;
        document.getElementById("final-score").textContent = score;
        document.getElementById("final-highscore").textContent = highScore;
        document.getElementById("final-cleared").textContent = cleared;
        document.getElementById("final-coins").textContent = `+${coinsEarned}`;
        ui.showScreen("gameOver");
      },

      renderMenuPreview: (dt) => {
        if (!previewCtx) return;
        previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

        const grad = previewCtx.createLinearGradient(0, 0, 0, previewCanvas.height);
        grad.addColorStop(0, "#1e293b");
        grad.addColorStop(1, "#0f172a");
        previewCtx.fillStyle = grad;
        previewCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

        previewCtx.fillStyle = "#334155";
        previewCtx.fillRect(0, 112, previewCanvas.width, 28);

        previewPlayer.runCycle += dt * 9;
        previewPlayer.scarfWave += dt * 10;
        previewPlayer.auraTimer += dt;
        if (previewPlayer.auraEffect && previewPlayer.auraTimer > 0.08) {
          previewPlayer.auraTimer = 0;
          previewParticles.emitAuraParticle(previewPlayer.x, previewPlayer.y, previewPlayer.auraEffect);
        }
        previewParticles.update(dt);
        previewPlayer.draw(previewCtx, true);
        previewParticles.draw(previewCtx);
      },
    };

    game = new StickRun.Game(canvas, assets, sound, db, ui);
    refreshMenuData();
    ui.renderSkillBar(game);

    // Navigasi Menu Awal
    document.getElementById("btn-play-game").addEventListener("click", () => {
      game.startGame();
    });
    document.getElementById("btn-open-shop").addEventListener("click", () => {
      renderShopGrid();
      ui.showScreen("shop");
    });
    document.getElementById("btn-open-guide").addEventListener("click", () => {
      ui.showScreen("guide");
    });

    // Tombol Kembali ke Menu Utama & Reset Data Perangkat
    document.getElementById("btn-shop-back").addEventListener("click", () => ui.showScreen("mainMenu"));
    document.getElementById("btn-guide-back").addEventListener("click", () => ui.showScreen("mainMenu"));
    document.getElementById("btn-reset-data").addEventListener("click", async () => {
      await db.resetDeviceProfile();
      refreshMenuData();
      game.applyCosmeticsFromDB();
      game._syncHUD();
      ui.renderSkillBar(game);
      ui.showScreen("mainMenu");
    });

    // Tab Shop (Baju / Aura / Skill)
    document.querySelectorAll(".shop-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        document.querySelectorAll(".shop-tab").forEach((b) => b.classList.remove("shop-tab--active"));
        tabBtn.classList.add("shop-tab--active");
        currentShopTab = tabBtn.dataset.tab;
        renderShopGrid();
      });
    });

    // HUD & Pause & GameOver
    btnSound.addEventListener("click", ui.onToggleMute);
    document.getElementById("btn-pause").addEventListener("click", () => game.togglePause());
    document.getElementById("btn-resume").addEventListener("click", () => game.togglePause());
    document.getElementById("btn-restart-pause").addEventListener("click", () => game.startGame());
    document.getElementById("btn-menu-pause").addEventListener("click", () => game.goToMainMenu());

    document.getElementById("btn-restart").addEventListener("click", () => game.startGame());
    document.getElementById("btn-shop-gameover").addEventListener("click", () => {
      game.goToMainMenu();
      renderShopGrid();
      ui.showScreen("shop");
    });
    document.getElementById("btn-menu").addEventListener("click", () => game.goToMainMenu());

    // Kontrol Layar Lompat & Slide
    const btnJump = document.getElementById("touch-jump");
    const btnSlide = document.getElementById("touch-slide");

    btnJump.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (game.state === "PLAYING") game.player.jump();
    });

    btnSlide.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btnSlide.classList.add("is-active");
      if (game.state === "PLAYING") game.player.setSlide(true);
    });

    const releaseSlide = () => {
      btnSlide.classList.remove("is-active");
      game.player.setSlide(false);
    };
    btnSlide.addEventListener("pointerup", releaseSlide);
    btnSlide.addEventListener("pointercancel", releaseSlide);
    btnSlide.addEventListener("pointerleave", releaseSlide);

    ui.showScreen("mainMenu");
    game.startLoop();
  });
})(window);
