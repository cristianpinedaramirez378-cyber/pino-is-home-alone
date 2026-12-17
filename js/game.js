/* =========================================================================
   MI HABITACIÓN GAMER 3D — Motor de juego y controles
   Primera persona: WASD/flechas + ratón (Pointer Lock), táctil y drag-look.
   ========================================================================= */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  const canvas = $('scene');
  const loadingEl = $('loading');
  const startScreen = $('startScreen');
  const pauseScreen = $('pauseScreen');
  const hud = $('hud');
  const touchUI = $('touchUI');
  const fatal = $('fatal');
  const toastEl = $('toast');
  const hintBar = $('hintBar');
  const sensRange = $('sensRange');
  const sensValue = $('sensValue');

  const EYE = 1.65;
  const BASE_SENS = 0.0021;
  const PLAYER_RADIUS = 0.28;
  const PITCH_MIN = -1.12, PITCH_MAX = 1.18;

  const state = {
    mode: 'loading', // loading | menu | playing | paused
    started: false,
    touch: false,
    locked: false,
    fallback: false,
    dragging: false,
    needRetryLock: false,
    cameFromPause: false
  };

  const player = {
    pos: new THREE.Vector3(1.15, EYE, 2.45),
    yaw: 0.32,
    pitch: -0.025,
    velX: 0,
    velZ: 0,
    bobPhase: 0,
    bobAmt: 0,
    roll: 0,
    stepAcc: 0,
    radius: PLAYER_RADIUS
  };

  const keys = Object.create(null);
  const touch = { joyId: null, lookId: null, joyX: 0, joyY: 0, lastLX: 0, lastLY: 0 };
  const drag = { x: 0, y: 0 };

  let renderer, scene, camera, world, audio, gameClock;
  let sensitivity = 1.0;
  let lockFallbackTimer = null;
  let hintTimer = null;
  let toastTimer = null;
  let firedHint = false;
  let startPos = { x: 1.15, z: 2.45, yaw: 0.32, pitch: -0.025 };

  // Preferencias guardadas
  try {
    const s = parseFloat(localStorage.getItem('habitacion3d_sens'));
    if (!isNaN(s) && s >= 0.4 && s <= 2.2) sensitivity = s;
  } catch (e) { /* sin almacenamiento */ }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function showFatal(message) {
    if (fatal) {
      const m = $('fatalMsg');
      if (m && message) m.textContent = message;
      fatal.classList.remove('hidden');
    }
    if (loadingEl) loadingEl.classList.add('is-done');
    state.mode = 'fatal';
  }

  function showToast(message, ms) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2200);
  }

  /* =======================================================================
     INICIALIZACIÓN
     ======================================================================= */
  function init() {
    if (!window.THREE) { showFatal('No se encontró el motor 3D (js/three.min.js). Comprueba que la carpeta esté completa.'); return; }

    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
    } catch (err) {
      showFatal('Tu navegador no ha podido iniciar WebGL. Activa la aceleración por hardware o prueba con Chrome, Edge o Firefox actualizados.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.physicallyCorrectLights = false;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070f);

    camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.045, 190);
    camera.rotation.order = 'YXZ';

    audio = new window.GameAudio();
    try {
      const snd = localStorage.getItem('habitacion3d_sound');
      if (snd === 'off') audio.enabled = false;
    } catch (e) { /* ignorar */ }
    document.body.classList.toggle('sound-off', !audio.enabled);

    // Mundo
    world = window.RoomWorld.build(scene, renderer);

    // Posición inicial
    if (world.cameraStart) {
      startPos = { x: world.cameraStart.x, z: world.cameraStart.z, yaw: world.cameraStart.yaw, pitch: world.cameraStart.pitch };
    }
    resetPlayer();

    // Sensibilidad
    if (sensRange) {
      sensRange.value = sensitivity.toFixed(1);
      if (sensValue) sensValue.textContent = sensitivity.toFixed(1) + '×';
    }
    if (sensRange) {
      sensRange.addEventListener('input', function () {
        sensitivity = parseFloat(sensRange.value) || 1.0;
        if (sensValue) sensValue.textContent = sensitivity.toFixed(1) + '×';
        try { localStorage.setItem('habitacion3d_sens', sensitivity.toFixed(1)); } catch (e) { /* ignorar */ }
      });
    }

    detectTouch();
    bindUI();
    bindInput();

    // API de depuración / pruebas
    window.__roomGame = {
      world: world, scene: scene, camera: camera, renderer: renderer,
      player: player, state: state,
      view: function (x, z, yaw, pitch) {
        player.pos.set(x, EYE, z); player.yaw = yaw; player.pitch = pitch || 0;
        player.velX = 0; player.velZ = 0; player.bobAmt = 0; player.roll = 0;
        applyCamera(0);
      },
      getPlayer: function () { return { x: player.pos.x, z: player.pos.z, yaw: player.yaw, pitch: player.pitch }; },
      testEnter: function () {
        state.started = true; state.mode = 'playing';
        startScreen.classList.add('hidden'); pauseScreen.classList.add('hidden');
        hud.classList.remove('hidden'); hud.setAttribute('aria-hidden', 'false');
        if (state.touch) { touchUI.classList.remove('hidden'); touchUI.setAttribute('aria-hidden', 'false'); }
        resetHintTimer();
      },
      press: function (code, down) { keys[code] = !!down; },
      setJoystick: function (x, y) { touch.joyX = x; touch.joyY = y; },
      resetPlayer: resetPlayer
    };

    // Primer render (compilar shaders antes de mostrar)
    renderer.render(scene, camera);

    gameClock = new THREE.Clock();
    state.mode = 'menu';
    loadingEl.classList.add('is-done');
    startScreen.classList.remove('hidden');

    tickHudClock();
    setInterval(tickHudClock, 1000);

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });

    canvas.addEventListener('webglcontextlost', function (ev) {
      ev.preventDefault();
      if (state.mode === 'playing') pauseGame();
      showToast('Se perdió el contexto gráfico. Recarga la página para continuar.', 5000);
    });

    renderer.setAnimationLoop(loop);
  }

  function onResize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function detectTouch() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const touchCapable = ('ontouchstart' in window) && (navigator.maxTouchPoints > 0);
    if (coarse || (touchCapable && !(window.matchMedia && window.matchMedia('(pointer: fine)').matches))) {
      state.touch = true;
      document.body.classList.add('touch');
    }
  }

  /* =======================================================================
     JUGADOR / CÁMARA
     ======================================================================= */
  function resetPlayer() {
    player.pos.set(startPos.x, EYE, startPos.z);
    player.yaw = startPos.yaw; player.pitch = startPos.pitch;
    player.velX = 0; player.velZ = 0; player.bobPhase = 0; player.bobAmt = 0; player.roll = 0; player.stepAcc = 0;
    applyCamera(0);
  }

  function applyCamera() {
    const bobY = Math.sin(player.bobPhase * 2) * 0.021 * player.bobAmt;
    const bobX = Math.cos(player.bobPhase) * 0.012 * player.bobAmt;
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    // ligero desplazamiento lateral al caminar
    camera.position.set(player.pos.x + cos * bobX, EYE + bobY, player.pos.z - sin * bobX);
    camera.rotation.set(player.pitch, player.yaw, player.roll, 'YXZ');
  }

  function look(dx, dy, scale) {
    const s = (scale || BASE_SENS) * sensitivity;
    player.yaw -= clamp(dx, -180, 180) * s;
    player.pitch -= clamp(dy, -180, 180) * s;
    player.pitch = clamp(player.pitch, PITCH_MIN, PITCH_MAX);
    // mantener yaw en un rango razonable
    if (player.yaw > Math.PI * 4) player.yaw -= Math.PI * 4;
    if (player.yaw < -Math.PI * 4) player.yaw += Math.PI * 4;
  }

  function canStand(x, z) {
    const r = player.radius;
    const b = world.bounds;
    const edge = 0.045;
    if (x < b.minX + r + edge || x > b.maxX - r - edge || z < b.minZ + r + edge || z > b.maxZ - r - edge) return false;
    const cols = world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.type === 'aabb') {
        const cx = clamp(x, c.minX, c.maxX), cz = clamp(z, c.minZ, c.maxZ);
        const dx = x - cx, dz = z - cz;
        if (dx * dx + dz * dz < r * r) return false;
      } else if (c.type === 'circle') {
        const dx = x - c.x, dz = z - c.z, rr = r + c.r;
        if (dx * dx + dz * dz < rr * rr) return false;
      }
    }
    return true;
  }

  function moveAxis(dx, dz) {
    const nx = player.pos.x + dx, nz = player.pos.z + dz;
    if (canStand(nx, nz)) { player.pos.x = nx; player.pos.z = nz; return true; }
    // si chocamos, anulamos la velocidad en ese eje para no quedarnos "pegados"
    if (dx !== 0) player.velX = 0;
    if (dz !== 0) player.velZ = 0;
    return false;
  }

  function updatePlayer(dt) {
    if (!world) return;
    let f = 0, s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyD || keys.ArrowRight) s += 1;
    if (keys.KeyA || keys.ArrowLeft) s -= 1;
    f += -touch.joyY; s += touch.joyX;
    let len = Math.hypot(f, s);
    if (len > 1) { f /= len; s /= len; len = 1; }
    const running = !!(keys.ShiftLeft || keys.ShiftRight) && len > 0.15;
    const maxSpeed = running ? 3.35 : 2.05;
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    // forward = (-sin, -cos) ; right = (cos, -sin)
    const wishX = (cos * s - sin * f) * maxSpeed;
    const wishZ = (-sin * s - cos * f) * maxSpeed;
    const k = 1 - Math.exp(-11 * dt);
    player.velX += (wishX - player.velX) * k;
    player.velZ += (wishZ - player.velZ) * k;
    if (Math.abs(player.velX) < 0.004 && len < 0.02) player.velX = 0;
    if (Math.abs(player.velZ) < 0.004 && len < 0.02) player.velZ = 0;

    const dx = player.velX * dt, dz = player.velZ * dt;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.08));
    for (let i = 0; i < steps; i++) {
      moveAxis(dx / steps, 0);
      moveAxis(0, dz / steps);
    }

    const moving = Math.hypot(player.velX, player.velZ);
    if (moving > 0.22 && len > 0.05) {
      player.bobPhase += dt * (running ? 11.0 : 8.3) * (0.55 + 0.45 * Math.min(1, moving / maxSpeed));
      player.bobAmt += (1 - player.bobAmt) * (1 - Math.exp(-9 * dt));
      player.roll += (Math.sin(player.bobPhase) * 0.0038 - player.roll) * (1 - Math.exp(-10 * dt));
      player.stepAcc += moving * dt;
      if (player.stepAcc > (running ? 1.35 : 1.05)) {
        player.stepAcc = 0;
        if (audio) audio.step(running);
      }
    } else {
      player.bobAmt += (0 - player.bobAmt) * (1 - Math.exp(-9 * dt));
      player.roll += (0 - player.roll) * (1 - Math.exp(-10 * dt));
      if (player.bobAmt < 0.002) player.bobAmt = 0;
    }
    applyCamera();
  }

  /* =======================================================================
     BUCLE PRINCIPAL
     ======================================================================= */
  function loop() {
    if (!renderer) return;
    const dt = Math.min(gameClock.getDelta(), 0.05);
    const t = gameClock.elapsedTime;
    if (state.mode === 'playing' && !document.hidden) updatePlayer(dt);
    if (world) world.update(t, dt);
    renderer.render(scene, camera);
  }

  function tickHudClock() {
    const el = $('hudClock');
    if (!el) return;
    const d = new Date();
    el.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  /* =======================================================================
     FLUJO DE PANTALLAS
     ======================================================================= */
  function resetHintTimer() {
    if (!hintBar) return;
    hintBar.classList.remove('dim');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { hintBar.classList.add('dim'); }, 10000);
  }

  function clearInput() {
    for (const k in keys) keys[k] = false;
    state.dragging = false;
    document.body.classList.remove('dragging');
    touch.joyX = 0; touch.joyY = 0;
    const knob = $('joyKnob'); if (knob) knob.style.transform = 'translate(0px, 0px)';
  }

  function startGame() {
    if (!world) return;
    if (audio) {
      audio.start();
      audio.setEnabled(audio.enabled);
    }
    state.started = true;
    state.mode = 'playing';
    state.cameFromPause = false;
    state.needRetryLock = false;
    clearInput();
    resetHintTimer();
    startScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    hud.setAttribute('aria-hidden', 'false');
    if (state.touch) {
      touchUI.classList.remove('hidden');
      touchUI.setAttribute('aria-hidden', 'false');
    } else if (!state.locked && !state.fallback) {
      requestLock();
    }
  }

  function pauseGame() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    clearInput();
    if (state.touch) { touchUI.classList.add('hidden'); touchUI.setAttribute('aria-hidden', 'true'); }
    pauseScreen.classList.remove('hidden');
    if (document.pointerLockElement === canvas) {
      state.locked = false;
      try { document.exitPointerLock(); } catch (e) { /* ignorar */ }
    }
  }

  function resumeGame() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    state.cameFromPause = true;
    clearInput();
    resetHintTimer();
    pauseScreen.classList.add('hidden');
    if (state.touch) {
      touchUI.classList.remove('hidden');
      touchUI.setAttribute('aria-hidden', 'false');
    } else if (!state.locked && !state.fallback) {
      state.needRetryLock = true;
      requestLock();
    }
    if (audio) audio.resume();
  }

  function goToMenu() {
    state.mode = 'menu';
    state.cameFromPause = false;
    state.needRetryLock = false;
    clearTimeout(lockFallbackTimer); lockFallbackTimer = null;
    clearInput();
    if (document.pointerLockElement === canvas) {
      state.locked = false;
      try { document.exitPointerLock(); } catch (e) { /* ignorar */ }
    }
    pauseScreen.classList.add('hidden');
    hud.classList.add('hidden');
    hud.setAttribute('aria-hidden', 'true');
    touchUI.classList.add('hidden');
    touchUI.setAttribute('aria-hidden', 'true');
    resetPlayer();
    startScreen.classList.remove('hidden');
    // reiniciar animación del panel
    const panel = startScreen.querySelector('.start-panel');
    if (panel) { panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = ''; }
  }

  function toggleSound() {
    if (!audio) return;
    if (!audio.started) { audio.start(); }
    const on = audio.toggle();
    document.body.classList.toggle('sound-off', !on);
    try { localStorage.setItem('habitacion3d_sound', on ? 'on' : 'off'); } catch (e) { /* ignorar */ }
    if (state.mode === 'playing') showToast(on ? 'Sonido activado' : 'Sonido silenciado', 1500);
  }

  function toggleFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (req) {
        try {
          const p = req.call(el);
          if (p && typeof p.catch === 'function') p.catch(function () { showToast('No se pudo activar la pantalla completa', 1800); });
        } catch (e) { /* ignorar */ }
      }
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (exit) { try { exit.call(document); } catch (e) { /* ignorar */ } }
    }
  }

  /* =======================================================================
     POINTER LOCK / MIRADA
     ======================================================================= */
  function enableFallback() {
    clearTimeout(lockFallbackTimer); lockFallbackTimer = null;
    if (state.fallback) return;
    state.fallback = true;
    state.needRetryLock = false;
    document.body.classList.add('drag-look');
    if (state.mode === 'playing' && !state.touch) {
      showToast('Mantén pulsado el ratón y arrastra para mirar', 3800);
    }
  }

  function handleLockError() {
    if (state.touch || state.locked || state.fallback || state.mode !== 'playing') return;
    if (lockFallbackTimer) return; // ya hay un reintento o un fallback en camino
    if (state.needRetryLock) {
      state.needRetryLock = false;
      lockFallbackTimer = setTimeout(function () {
        lockFallbackTimer = null;
        if (state.mode === 'playing' && !state.locked && !state.fallback) requestLock();
      }, 1350);
      return;
    }
    enableFallback();
  }

  function requestLock() {
    if (state.touch) return;
    if (!canvas.requestPointerLock) { enableFallback(); return; }
    try {
      const p = canvas.requestPointerLock();
      if (p && typeof p.then === 'function') {
        p.catch(function () { handleLockError(); });
      }
    } catch (err) {
      handleLockError();
    }
  }

  function bindInput() {
    // Ratón: cámara con Pointer Lock
    document.addEventListener('pointerlockchange', function () {
      const isLocked = document.pointerLockElement === canvas;
      if (isLocked) {
        clearTimeout(lockFallbackTimer); lockFallbackTimer = null;
        state.locked = true; state.fallback = false; state.needRetryLock = false;
        document.body.classList.remove('drag-look', 'dragging');
      } else {
        const wasLocked = state.locked;
        state.locked = false;
        if (wasLocked && state.mode === 'playing') pauseGame();
      }
    });
    document.addEventListener('pointerlockerror', function () { handleLockError(); });

    document.addEventListener('mousemove', function (e) {
      if (state.mode !== 'playing' || !state.locked) return;
      look(e.movementX || 0, e.movementY || 0);
    });

    // Eventos de puntero sobre el lienzo (ratón en modo arrastre + táctil)
    canvas.addEventListener('pointerdown', function (e) {
      if (state.mode !== 'playing') return;
      if (e.pointerType === 'touch') {
        if (touch.lookId === null) {
          touch.lookId = e.pointerId;
          touch.lastLX = e.clientX; touch.lastLY = e.clientY;
          try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        }
        e.preventDefault();
        return;
      }
      if (e.button !== 0) return;
      if (!state.locked) {
        if (state.fallback) {
          state.dragging = true;
          drag.x = e.clientX; drag.y = e.clientY;
          document.body.classList.add('dragging');
          try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        } else {
          requestLock();
        }
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (state.mode !== 'playing') return;
      if (e.pointerType === 'touch') {
        if (e.pointerId === touch.lookId) {
          const dx = e.clientX - touch.lastLX, dy = e.clientY - touch.lastLY;
          touch.lastLX = e.clientX; touch.lastLY = e.clientY;
          look(dx * 1.1, dy * 1.1, 0.0038);
        }
        return;
      }
      if (state.locked) return;
      if (state.dragging) {
        let dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY;
        dx = clamp(dx, -120, 120); dy = clamp(dy, -120, 120);
        look(dx, dy, BASE_SENS * 1.15);
      }
    });

    function endPointer(e) {
      if (e.pointerType === 'touch') {
        if (e.pointerId === touch.lookId) touch.lookId = null;
        return;
      }
      if (state.dragging) {
        state.dragging = false;
        document.body.classList.remove('dragging');
      }
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('lostpointercapture', function () {
      if (state.dragging) { state.dragging = false; document.body.classList.remove('dragging'); }
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // Teclado
    window.addEventListener('keydown', function (e) {
      const code = e.code;
      if (state.mode === 'menu') {
        if (code === 'Enter' || code === 'NumpadEnter') { e.preventDefault(); startGame(); }
        return;
      }
      if (state.mode === 'paused') {
        if (code === 'Enter' || code === 'NumpadEnter') { e.preventDefault(); resumeGame(); }
        return;
      }
      if (state.mode !== 'playing') return;

      if (code === 'Escape') {
        if (!state.locked) { e.preventDefault(); pauseGame(); }
        return;
      }
      const tracked = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space'];
      if (tracked.indexOf(code) !== -1) {
        keys[code] = true;
        if (code.indexOf('Arrow') === 0 || code === 'Space') e.preventDefault();
      }
      if (code === 'KeyM' && !e.repeat) toggleSound();
      if (code === 'KeyF' && !e.repeat) toggleFullscreen();
      if (code === 'KeyH' && !e.repeat) { hintBar.classList.toggle('dim'); }
    });

    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', function () {
      for (const k in keys) keys[k] = false;
      if (state.dragging) { state.dragging = false; document.body.classList.remove('dragging'); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (state.mode === 'playing') pauseGame();
        if (audio) audio.suspend();
      } else if (audio && audio.started) {
        audio.resume();
      }
    });

    // Joystick táctil
    const joy = $('joystick'), knob = $('joyKnob');
    if (joy) {
      function updateJoy(e) {
        const r = joy.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let dx = e.clientX - cx, dy = e.clientY - cy;
        const max = r.width * 0.32;
        const len = Math.hypot(dx, dy);
        if (len > max) { dx *= max / len; dy *= max / len; }
        touch.joyX = clamp(dx / max, -1, 1);
        touch.joyY = clamp(dy / max, -1, 1);
        if (knob) knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      }
      function endJoy(e) {
        if (e.pointerId === touch.joyId) {
          touch.joyId = null; touch.joyX = 0; touch.joyY = 0;
          if (knob) knob.style.transform = 'translate(0px, 0px)';
        }
      }
      joy.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (state.mode !== 'playing') return;
        touch.joyId = e.pointerId;
        try { joy.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        updateJoy(e);
      });
      joy.addEventListener('pointermove', function (e) {
        if (e.pointerId === touch.joyId) { e.preventDefault(); updateJoy(e); }
      });
      joy.addEventListener('pointerup', endJoy);
      joy.addEventListener('pointercancel', endJoy);
      joy.addEventListener('lostpointercapture', endJoy);
    }
  }

  function bindUI() {
    $('startBtn').addEventListener('click', function () { startGame(); });
    $('resumeBtn').addEventListener('click', function () { resumeGame(); });
    $('restartBtn').addEventListener('click', function () { goToMenu(); });
    $('btnPause').addEventListener('click', function () { if (state.mode === 'playing') pauseGame(); });
    $('btnSound').addEventListener('click', function () { toggleSound(); });
    $('btnFull').addEventListener('click', function () { toggleFullscreen(); });
  }

  /* =======================================================================
     ARRANQUE
     ======================================================================= */
  function boot() {
    init();
  }

  if (document.readyState === 'complete') {
    setTimeout(boot, 40);
  } else {
    window.addEventListener('load', function () { setTimeout(boot, 40); });
  }
})();
