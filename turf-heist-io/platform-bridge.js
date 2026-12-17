window.gameConfig={"botCount":8,"gameSpeed":1,"vaultFrequency":"high","dashCooldown":7.5};
// Browser + adsense adapter for Astrocade lib.* runtime contract (QA-compliant).
(function (root) {
  const TARGET = "adsense";
  const ASSETS = {"kart_king":{"url":"assets/kart_king.png","type":"image","loop":false},"kart_rival":{"url":"assets/kart_rival.png","type":"image","loop":false},"vault_chest":{"url":"assets/vault_chest.png","type":"image","loop":false},"bgm_arena":{"url":"assets/bgm_arena.mp3","type":"audio","loop":true},"sfx_jackpot":{"url":"assets/sfx_jackpot.mp3","type":"audio","loop":false},"sfx_slice":{"url":"assets/sfx_slice.mp3","type":"audio","loop":false}};
  const SAVE_KEY = 'af_state_' + "turf-heist-io";
  const LB_KEY = 'af_lb_' + "turf-heist-io";
  let gameplayActive = false;
  let mutedByPlatform = false;
  let lastAdAt = 0;

  function safe(fn) { try { return fn(); } catch (_) { return undefined; } }

  // Track all created Audio elements so platform ad breaks & tab blur mute cleanly.
  const trackedAudio = new Set();
  const NativeAudio = root.Audio;
  if (typeof NativeAudio === 'function') {
    const WrappedAudio = function (src) {
      const a = new NativeAudio(src);
      trackedAudio.add(a);
      if (mutedByPlatform) a.muted = true;
      return a;
    };
    WrappedAudio.prototype = NativeAudio.prototype;
    root.Audio = WrappedAudio;
  }
  function setPlatformMute(flag) {
    mutedByPlatform = Boolean(flag);
    trackedAudio.forEach(a => { safe(() => { a.muted = mutedByPlatform; }); });
  }

  // Initialize portal SDKs cleanly.
  if (TARGET === 'poki' && root.PokiSDK) {
    safe(() => root.PokiSDK.init().then(() => safe(() => root.PokiSDK.gameLoadingFinished())));
  }
  if (TARGET === 'crazygames' && root.CrazyGames?.SDK) {
    safe(() => {
      root.CrazyGames.SDK.init().then(() => {
        safe(() => root.CrazyGames.SDK.game.sdkGameLoadingStart?.());
        safe(() => root.CrazyGames.SDK.game.loadingStop?.());
        safe(() => root.CrazyGames.SDK.game.settings?.addChangeListener?.(s => {
          if (typeof s?.muteAudio === 'boolean') setPlatformMute(s.muteAudio);
        }));
      });
    });
  }

  function gameplayStart() {
    if (gameplayActive) return;
    gameplayActive = true;
    if (TARGET === 'poki' && root.PokiSDK) safe(() => root.PokiSDK.gameplayStart());
    if (TARGET === 'crazygames' && root.CrazyGames?.SDK) safe(() => root.CrazyGames.SDK.game.gameplayStart());
  }
  function gameplayStop() {
    if (!gameplayActive) return;
    gameplayActive = false;
    if (TARGET === 'poki' && root.PokiSDK) safe(() => root.PokiSDK.gameplayStop());
    if (TARGET === 'crazygames' && root.CrazyGames?.SDK) safe(() => root.CrazyGames.SDK.game.gameplayStop());
  }
  function happytime() {
    if (TARGET === 'crazygames' && root.CrazyGames?.SDK) safe(() => root.CrazyGames.SDK.game.happytime());
  }
  async function requestCommercialBreak() {
    const now = Date.now();
    if (now - lastAdAt < 90000) return false;
    lastAdAt = now;
    gameplayStop();
    setPlatformMute(true);
    try {
      if (TARGET === 'poki' && root.PokiSDK) await root.PokiSDK.commercialBreak();
      else if (TARGET === 'crazygames' && root.CrazyGames?.SDK) {
        await new Promise(resolve => {
          root.CrazyGames.SDK.ad.requestAd('midgame', { adFinished: resolve, adError: resolve });
        });
      }
    } catch (_) {}
    setPlatformMute(false);
    gameplayStart();
    return true;
  }

  root.addEventListener('pointerdown', gameplayStart, { passive: true, capture: true });
  root.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) e.preventDefault();
    gameplayStart();
  }, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { gameplayStop(); setPlatformMute(true); }
    else { setPlatformMute(false); }
  });

  root.platformBridge = { gameplayStart, gameplayStop, happytime, requestCommercialBreak };
  root.gameConfig = root.gameConfig || {};
  root.mode = 'play';
  root.lib = {
    log: () => {},
    getAsset: (id) => ASSETS[id],
    showGameParameters: () => {},
    shouldUseTouchControls: () => ('ontouchstart' in root) || navigator.maxTouchPoints > 0,
    haptics: { supported: false, play: () => {}, start: () => {}, stop: () => {} },
    motion: { onShake: () => () => {} },
    async saveUserGameState(state) {
      const str = JSON.stringify(state);
      safe(() => localStorage.setItem(SAVE_KEY, str));
      if (TARGET === 'crazygames' && root.CrazyGames?.SDK?.data) {
        safe(() => root.CrazyGames.SDK.data.setItem(SAVE_KEY, str));
      }
      return { success: true, state };
    },
    async getUserGameState() {
      let raw = null;
      if (TARGET === 'crazygames' && root.CrazyGames?.SDK?.data) {
        raw = safe(() => root.CrazyGames.SDK.data.getItem(SAVE_KEY)) || null;
      }
      if (!raw) raw = safe(() => localStorage.getItem(SAVE_KEY));
      if (!raw) return { success: true, state: null };
      try { return { success: true, state: JSON.parse(raw) }; } catch (_) { return { success: true, state: null }; }
    },
    async deleteUserGameState() {
      safe(() => localStorage.removeItem(SAVE_KEY));
      if (TARGET === 'crazygames' && root.CrazyGames?.SDK?.data) {
        safe(() => root.CrazyGames.SDK.data.removeItem(SAVE_KEY));
      }
      return { success: true };
    },
    async addPlayerScoreToLeaderboard(score) {
      const prev = Number(safe(() => localStorage.getItem(LB_KEY)) || 0);
      const val = Number(score) || 0;
      const best = Math.max(val, prev);
      if (val > prev && prev > 0) happytime();
      safe(() => localStorage.setItem(LB_KEY, String(best)));
      return { success: true, userRank: 1, entries: [{ username: 'YOU', profilePicture: null, score: best }] };
    },
    async getTopNEntriesFromLeaderboard() {
      const best = Number(safe(() => localStorage.getItem(LB_KEY)) || 0);
      return { success: true, userRank: best ? 1 : null, entries: best ? [{ username: 'YOU', profilePicture: null, score: best }] : [] };
    },
    async share(opts) {
      happytime();
      if (navigator.share && opts?.text) {
        await navigator.share({ title: opts.title || document.title, text: opts.text }).catch(() => {});
      }
    },
  };

  // Scale fixed 720x1280 portrait stage into any desktop/mobile viewport with ambient framing.
  function fitViewport() {
    const scale = Math.min(root.innerWidth / 720, root.innerHeight / 1280);
    document.body.style.transformOrigin = 'top left';
    document.body.style.width = '720px';
    document.body.style.height = '1280px';
    document.body.style.position = 'fixed';
    document.body.style.left = Math.round((root.innerWidth - 720 * scale) / 2) + 'px';
    document.body.style.top = Math.round((root.innerHeight - 1280 * scale) / 2) + 'px';
    document.body.style.transform = 'scale(' + scale + ')';
    document.body.style.boxShadow = '0 0 80px rgba(0, 0, 0, 0.72)';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.background = "radial-gradient(circle at 50% 35%, #163366 0%, #091326 65%, #040812 100%)";
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.userSelect = 'none';
    document.documentElement.style.webkitUserSelect = 'none';
  }
  root.addEventListener('resize', fitViewport);
  root.addEventListener('DOMContentLoaded', () => {
    fitViewport();
    if (typeof root.run === 'function') root.run('play');
  });
})(window);
