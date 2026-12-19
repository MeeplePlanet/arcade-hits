window.gameConfig={"matchSeconds":45,"bossSeconds":14,"botCount":5,"moveSpeed":1,"propDensity":"high"};
// Browser + adsense adapter for Astrocade lib.* runtime contract (QA-compliant).
(function (root) {
  const TARGET = "adsense";
  const ASSETS = {"sfx_jackpot":{"url":"assets/sfx_jackpot.mp3","type":"audio","loop":false},"boss_mech":{"url":"assets/boss_mech.png","type":"image","loop":false},"vortex_core":{"url":"assets/vortex_core.png","type":"image","loop":false},"bgm_blackhole":{"url":"assets/bgm_blackhole.mp3","type":"audio","loop":true},"sfx_swallow":{"url":"assets/sfx_swallow.mp3","type":"audio","loop":false}};
  const SAVE_KEY = 'af_state_' + "black-hole-io";
  const LB_KEY = 'af_lb_' + "black-hole-io";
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
    document.documentElement.style.background = "radial-gradient(circle at 50% 35%, #2c1257 0%, #110929 65%, #060312 100%)";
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

// Included only in the two Oddventory games with explicit stage transitions.
(() => {
  const bridge = window.platformBridge;
  if (location.hostname !== 'oddventory.com' || !bridge || !window.adConfig) return;
  let ready = false;
  let lastBreak = -Infinity;
  let firstPlay = null;
  function onInput() {
    if (firstPlay === null) firstPlay = performance.now();
  }
  window.addEventListener('pointerdown', onInput, { once: true, capture: true });
  window.addEventListener('keydown', onInput, { once: true, capture: true });
  try {
    window.adConfig({ preloadAdBreaks: 'on', sound: 'off', onReady: () => { ready = true; } });
  } catch { return; }

  bridge.nextLevel = (name, advance, audio, soundOn) => {
    if (bridge.transitionPending) return;
    const now = performance.now();
    if (!ready || !window.adBreak || document.hidden || firstPlay === null ||
        now - firstPlay < 45_000 || now - lastBreak < 90_000) {
      advance();
      return;
    }

    const app = document.getElementById('app');
    let finished = false;
    let showing = false;
    bridge.transitionPending = true;
    bridge.gameplayStop();
    app.inert = true;
    lastBreak = now;
    let timeout = setTimeout(finish, 2500);
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      app.inert = false;
      bridge.transitionPending = false;
      if (showing) audio(false);
      bridge.gameplayStart();
      advance();
    }
    try {
      window.adConfig({ sound: soundOn ? 'on' : 'off' });
      window.adBreak({
        type: 'next',
        name,
        beforeAd() {
          if (finished || showing) return;
          showing = true;
          clearTimeout(timeout);
          timeout = setTimeout(finish, 120_000);
          audio(true);
        },
        afterAd: finish,
        adBreakDone: finish,
      });
    } catch { finish(); }
  };
})();
