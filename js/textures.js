/* =========================================================================
   MI HABITACIÓN GAMER 3D — Texturas procedurales (Canvas 2D)
   Todo el arte del juego se genera en tiempo de carga: no hace falta internet.
   ========================================================================= */
(function () {
  'use strict';

  const registry = [];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function cv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function makeTexture(canvas, opts) {
    opts = opts || {};
    const t = new THREE.CanvasTexture(canvas);
    t.encoding = opts.linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    if (opts.repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(opts.repeat[0], opts.repeat[1]);
    }
    if (opts.wrapS) t.wrapS = THREE.RepeatWrapping;
    if (opts.wrapT) t.wrapT = THREE.RepeatWrapping;
    if (opts.offset) t.offset.set(opts.offset[0], opts.offset[1]);
    t.anisotropy = 4;
    t.needsUpdate = true;
    registry.push(t);
    return t;
  }

  function refine(aniso) {
    const a = Math.min(aniso || 8, 8);
    registry.forEach(function (t) { t.anisotropy = a; t.needsUpdate = true; });
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    const c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function mix(h1, h2, t) {
    const a = hexToRgb(h1), b = hexToRgb(h2);
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
  }

  function rrectPath(x, px, py, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    x.beginPath();
    x.moveTo(px + rr, py);
    x.lineTo(px + w - rr, py); x.quadraticCurveTo(px + w, py, px + w, py + rr);
    x.lineTo(px + w, py + h - rr); x.quadraticCurveTo(px + w, py + h, px + w - rr, py + h);
    x.lineTo(px + rr, py + h); x.quadraticCurveTo(px, py + h, px, py + h - rr);
    x.lineTo(px, py + rr); x.quadraticCurveTo(px, py, px + rr, py);
    x.closePath();
  }
  function fillRR(x, px, py, w, h, r, fill, stroke, lw) {
    rrectPath(x, px, py, w, h, r);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 2; x.stroke(); }
  }

  function grain(x, w, h, rnd, count, a) {
    for (let i = 0; i < count; i++) {
      x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,' + (a * (0.4 + rnd())) + ')' : 'rgba(0,0,0,' + (a * (0.4 + rnd())) + ')';
      x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
  }

  /* ----------------------------------------------------------------------
     GLOW / SPRITES
     ---------------------------------------------------------------------- */
  function glow() {
    const c = cv(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.24)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return makeTexture(c, { linear: true });
  }

  function rainDrop() {
    const c = cv(16, 64), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(210,230,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(6, 0, 4, 64);
    return makeTexture(c, { linear: true });
  }

  /* ----------------------------------------------------------------------
     PARED / TECHO / TEJIDOS
     ---------------------------------------------------------------------- */
  function plaster() {
    const c = cv(256, 256), x = c.getContext('2d'), rnd = mulberry32(11);
    x.fillStyle = '#e2e2e2'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) {
      const bx = rnd() * 256, by = rnd() * 256, br = 24 + rnd() * 60;
      const g = x.createRadialGradient(bx, by, 0, bx, by, br);
      const d = rnd() < 0.5;
      g.addColorStop(0, d ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    grain(x, 256, 256, rnd, 5000, 0.05);
    return makeTexture(c, { linear: true, repeat: [3, 1.6] });
  }

  function weave() {
    const c = cv(128, 128), x = c.getContext('2d'), rnd = mulberry32(21);
    x.fillStyle = '#cfcfcf'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) {
      x.fillStyle = 'rgba(0,0,0,' + (0.05 + 0.05 * ((i / 2) % 2)) + ')';
      x.fillRect(0, i, 128, 1);
      x.fillStyle = 'rgba(255,255,255,0.07)';
      x.fillRect(i, 0, 1, 128);
    }
    for (let j = 0; j < 64; j += 2) {
      for (let i = (j % 4 === 0 ? 0 : 2); i < 128; i += 4) {
        x.fillStyle = 'rgba(0,0,0,0.08)'; x.fillRect(i, j, 2, 2);
      }
    }
    grain(x, 128, 128, rnd, 1400, 0.04);
    return makeTexture(c, { linear: true, repeat: [3, 3] });
  }

  /* ----------------------------------------------------------------------
     MADERA
     ---------------------------------------------------------------------- */
  function woodTexture(seed, pal) {
    const c = cv(512, 512), x = c.getContext('2d'), rnd = mulberry32(seed);
    x.fillStyle = pal.base; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) {
      const w = 18 + rnd() * 80, px = rnd() * 512;
      const g = x.createLinearGradient(px, 0, px + w, 0);
      const col = rnd() < 0.5 ? pal.light : pal.dark;
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, 0.16 + rnd() * 0.12)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g; x.fillRect(px, 0, w, 512);
    }
    for (let i = 0; i < 190; i++) {
      const px = rnd() * 512, amp = 1.5 + rnd() * 5, f = 1 + Math.floor(rnd() * 3), ph = rnd() * 6.28;
      const dark = rnd() < 0.58;
      x.beginPath();
      x.strokeStyle = dark ? rgba(pal.dark, 0.07 + rnd() * 0.17) : rgba(pal.light, 0.05 + rnd() * 0.11);
      x.lineWidth = 0.5 + rnd() * 1.7;
      for (let y = -20; y <= 532; y += 14) {
        const xx = px + Math.sin(y / 512 * Math.PI * 2 * f + ph) * amp + Math.sin(y * 0.025 + ph * 2) * amp * 0.4;
        if (y === -20) x.moveTo(xx, y); else x.lineTo(xx, y);
      }
      x.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const kx = 60 + rnd() * 390, ky = 70 + rnd() * 370;
      for (let r = 20; r > 1; r -= 2.5) {
        x.beginPath(); x.ellipse(kx, ky, r * 0.42, r * 1.15, 0, 0, Math.PI * 2);
        x.strokeStyle = rgba(pal.dark, 0.08 + 0.3 * (1 - r / 20)); x.lineWidth = 1.1; x.stroke();
      }
    }
    const sheen = x.createLinearGradient(0, 0, 512, 0);
    sheen.addColorStop(0, 'rgba(255,235,210,0.06)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.7, 'rgba(255,240,220,0.04)'); sheen.addColorStop(1, 'rgba(0,0,0,0.06)');
    x.fillStyle = sheen; x.fillRect(0, 0, 512, 512);
    grain(x, 512, 512, rnd, 9000, 0.028);
    return makeTexture(c);
  }

  const woods = {
    walnut: { base: '#6b4731', dark: '#3c2518', light: '#966745' },
    dark: { base: '#3d2c22', dark: '#1f1510', light: '#5a4132' },
    oak: { base: '#a57d57', dark: '#725137', light: '#c9a077' },
    door: { base: '#583a2a', dark: '#2f1d14', light: '#7d5640' },
    light: { base: '#c2a486', dark: '#917357', light: '#e0c7ab' }
  };
  const texWoodWalnut = function () { return woodTexture(101, woods.walnut); };
  const texWoodDark = function () { return woodTexture(202, woods.dark); };
  const texWoodOak = function () { return woodTexture(303, woods.oak); };
  const texWoodDoor = function () { return woodTexture(404, woods.door); };
  const texWoodLight = function () { return woodTexture(505, woods.light); };

  /* ----------------------------------------------------------------------
     SUELO — parqué en espiga recta (tablas de roble cálido)
     ---------------------------------------------------------------------- */
  function floorWood() {
    const c = cv(1024, 1024), x = c.getContext('2d'), rnd = mulberry32(77);
    const pal = ['#6f4a32', '#66422d', '#7b543a', '#5b3a27', '#835b3e', '#704b34', '#5f3d2a'];
    x.fillStyle = '#3a2418'; x.fillRect(0, 0, 1024, 1024);
    const rows = 10, rh = 1024 / rows;
    for (let r = 0; r < rows; r++) {
      let px = 0;
      while (px < 1024) {
        let len = 190 + rnd() * 250;
        if (px + len > 1000) len = 1024 - px;
        if (px + len < 1020 && 1024 - (px + len) < 120) len = 1024 - px;
        const base = pal[Math.floor(rnd() * pal.length)];
        const g = x.createLinearGradient(px, r * rh, px + len, (r + 1) * rh);
        g.addColorStop(0, mix(base, '#ffffff', rnd() * 0.08));
        g.addColorStop(0.5, base);
        g.addColorStop(1, mix(base, '#000000', 0.12 + rnd() * 0.1));
        x.fillStyle = g; x.fillRect(px, r * rh, len, rh);
        // vetas
        const n = 24;
        for (let i = 0; i < n; i++) {
          const gy = r * rh + rnd() * rh;
          x.beginPath();
          x.strokeStyle = rnd() < 0.6 ? 'rgba(30,16,8,' + (0.06 + rnd() * 0.16) + ')' : 'rgba(255,215,170,' + (0.025 + rnd() * 0.07) + ')';
          x.lineWidth = 0.6 + rnd() * 1.8;
          const amp = rnd() * 4;
          x.moveTo(px, gy);
          x.bezierCurveTo(px + len * 0.3, gy + (rnd() - 0.5) * amp * 2, px + len * 0.6, gy + (rnd() - 0.5) * amp * 2, px + len, gy + (rnd() - 0.5) * amp);
          x.stroke();
        }
        if (rnd() < 0.3) {
          const kx = px + 30 + rnd() * (len - 60), ky = r * rh + 20 + rnd() * (rh - 40);
          for (let q = 9; q > 1; q -= 2) {
            x.beginPath(); x.ellipse(kx, ky, q * 2.2, q * 0.8, 0, 0, Math.PI * 2);
            x.strokeStyle = 'rgba(32,17,9,' + (0.1 + 0.3 * (1 - q / 9)) + ')'; x.lineWidth = 1; x.stroke();
          }
        }
        // junta vertical
        x.fillStyle = 'rgba(10,6,4,0.72)'; x.fillRect(px, r * rh, 2.2, rh);
        x.fillStyle = 'rgba(255,225,190,0.07)'; x.fillRect(px + 2.2, r * rh, 1, rh);
        px += len;
      }
      // junta horizontal
      x.fillStyle = 'rgba(10,6,4,0.62)'; x.fillRect(0, r * rh, 1024, 2);
      x.fillStyle = 'rgba(255,225,190,0.06)'; x.fillRect(0, r * rh + 2, 1024, 1);
      x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, (r + 1) * rh - 3, 1024, 3);
    }
    // variación de luz general
    const gl = x.createLinearGradient(0, 0, 1024, 1024);
    gl.addColorStop(0, 'rgba(255,200,140,0.06)'); gl.addColorStop(0.5, 'rgba(0,0,0,0)'); gl.addColorStop(1, 'rgba(0,0,0,0.10)');
    x.fillStyle = gl; x.fillRect(0, 0, 1024, 1024);
    grain(x, 1024, 1024, rnd, 18000, 0.025);
    return makeTexture(c, { repeat: [4, 3.5] });
  }

  /* ----------------------------------------------------------------------
     ALFOMBRA
     ---------------------------------------------------------------------- */
  function rugTexture() {
    const W = 1024, H = 720, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(501);
    const bg = x.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#111a2c'); bg.addColorStop(0.5, '#18233a'); bg.addColorStop(1, '#0f1524');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);

    // marco exterior
    x.strokeStyle = '#d7cfbf'; x.lineWidth = 7; x.strokeRect(26, 26, W - 52, H - 52);
    x.strokeStyle = 'rgba(215,207,191,0.45)'; x.lineWidth = 2; x.strokeRect(42, 42, W - 84, H - 84);
    x.strokeStyle = '#4de8ff'; x.lineWidth = 3.5; x.strokeRect(58, 58, W - 116, H - 116);

    // esquinas decorativas
    function corner(cx, cy, sx, sy) {
      x.save(); x.translate(cx, cy); x.scale(sx, sy);
      x.strokeStyle = '#d7cfbf'; x.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        x.beginPath(); x.moveTo(20 + i * 16, 100); x.lineTo(20 + i * 16, 20 + i * 16); x.lineTo(100, 20 + i * 16); x.stroke();
      }
      x.fillStyle = '#ff6b6b'; x.beginPath(); x.moveTo(64, 64); x.lineTo(84, 80); x.lineTo(64, 96); x.lineTo(44, 80); x.closePath(); x.fill();
      x.restore();
    }
    corner(70, 70, 1, 1); corner(W - 70, 70, -1, 1); corner(70, H - 70, 1, -1); corner(W - 70, H - 70, -1, -1);

    // campo interior
    x.save();
    x.beginPath(); x.rect(86, 86, W - 172, H - 172); x.clip();

    // líneas verticales de fondo
    x.strokeStyle = 'rgba(77,232,255,0.09)'; x.lineWidth = 2;
    for (let gx = 86; gx < W - 86; gx += 38) { x.beginPath(); x.moveTo(gx, 86); x.lineTo(gx, H - 86); x.stroke(); }

    // círculo central
    const cx = W / 2, cy = H / 2;
    function poly(pts) { x.beginPath(); pts.forEach(function (p, i) { if (i === 0) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); }); x.closePath(); }
    function diamond(r, sy) { return [[cx, cy - r * (sy || 1)], [cx + r, cy], [cx, cy + r * (sy || 1)], [cx - r, cy]]; }

    // rombo exterior
    poly(diamond(255, 0.78)); x.fillStyle = 'rgba(255,107,107,0.10)'; x.fill();
    x.strokeStyle = '#d7cfbf'; x.lineWidth = 3; x.stroke();
    poly(diamond(225, 0.78)); x.strokeStyle = 'rgba(77,232,255,0.75)'; x.lineWidth = 3; x.stroke();
    poly(diamond(150, 0.78)); x.fillStyle = 'rgba(10,16,30,0.65)'; x.fill();
    x.strokeStyle = '#ff6b6b'; x.lineWidth = 4; x.stroke();

    // sol central
    const sg = x.createLinearGradient(0, cy - 82, 0, cy + 82);
    sg.addColorStop(0, '#ffe08a'); sg.addColorStop(0.55, '#ff8a5c'); sg.addColorStop(1, '#ff4f8a');
    x.beginPath(); x.arc(cx, cy, 82, 0, Math.PI * 2); x.fillStyle = sg; x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, 82, 0, Math.PI * 2); x.clip();
    x.fillStyle = '#18233a';
    for (let i = 0; i < 6; i++) x.fillRect(cx - 90, cy + 14 + i * 14, 180, 2 + i * 1.6);
    x.restore();
    x.strokeStyle = 'rgba(215,207,191,0.8)'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, 92, 0, Math.PI * 2); x.stroke();

    // ondas laterales
    x.strokeStyle = 'rgba(215,207,191,0.55)'; x.lineWidth = 3;
    for (let side = -1; side <= 1; side += 2) {
      for (let k = 0; k < 4; k++) {
        x.beginPath();
        const off = 330 + k * 30;
        for (let t = 0; t <= 1; t += 0.04) {
          const xx = cx + side * (off + Math.sin(t * Math.PI) * 42);
          const yy = 120 + t * (H - 240);
          if (t === 0) x.moveTo(xx, yy); else x.lineTo(xx, yy);
        }
        x.strokeStyle = k % 2 === 0 ? 'rgba(77,232,255,0.32)' : 'rgba(215,207,191,0.34)';
        x.stroke();
      }
    }

    // estrellas / cruces
    for (let i = 26; i > 0; i--) {
      const sx = 110 + rnd() * (W - 220), sy = 110 + rnd() * (H - 220);
      if (Math.abs(sx - cx) < 300 && Math.abs(sy - cy) < 220) continue;
      const s = 4 + rnd() * 7;
      x.strokeStyle = rnd() < 0.35 ? 'rgba(255,107,107,0.8)' : 'rgba(215,207,191,0.65)'; x.lineWidth = 2.5;
      x.beginPath(); x.moveTo(sx - s, sy); x.lineTo(sx + s, sy); x.moveTo(sx, sy - s); x.lineTo(sx, sy + s); x.stroke();
    }
    x.restore();

    // textura de tejido y desgaste
    for (let yy = 0; yy < H; yy += 3) { x.fillStyle = 'rgba(0,0,0,0.055)'; x.fillRect(0, yy, W, 1); }
    for (let xx = 0; xx < W; xx += 4) { x.fillStyle = 'rgba(255,255,255,0.022)'; x.fillRect(xx, 0, 1, H); }
    grain(x, W, H, rnd, 16000, 0.035);
    // ligero degradado de luz
    const vg = x.createRadialGradient(cx, cy, 120, cx, cy, 620);
    vg.addColorStop(0, 'rgba(255,255,255,0.05)'); vg.addColorStop(1, 'rgba(0,0,0,0.20)');
    x.fillStyle = vg; x.fillRect(0, 0, W, H);
    return makeTexture(c);
  }

  /* ----------------------------------------------------------------------
     PÓSTERS
     ---------------------------------------------------------------------- */
  function posterFinish(x, W, H, rnd, dark) {
    const v = x.createLinearGradient(0, 0, W, H);
    v.addColorStop(0, 'rgba(255,255,255,0.05)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + (dark || 0.10) + ')');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    grain(x, W, H, rnd, 2400, 0.03);
  }

  function sunDisc(size, c1, c2, c3, stripes) {
    const c = cv(size, size), x = c.getContext('2d'), r = size / 2;
    const g = x.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c3);
    x.fillStyle = g; x.beginPath(); x.arc(r, r, r - 2, 0, Math.PI * 2); x.fill();
    if (stripes) {
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 7; i++) {
        const yy = size * (0.56 + i * 0.058), hh = size * (0.012 + i * 0.008);
        x.fillRect(0, yy, size, hh);
      }
      x.globalCompositeOperation = 'source-over';
    }
    return c;
  }

  function drawStars(x, W, H, rnd, count, maxY) {
    for (let i = 0; i < count; i++) {
      const sx = rnd() * W, sy = rnd() * (maxY || H), s = rnd() * 1.8 + 0.4;
      x.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd() * 0.7) + ')';
      x.beginPath(); x.arc(sx, sy, s, 0, Math.PI * 2); x.fill();
    }
  }

  function palm(x, bx, by, scale, flip) {
    x.save(); x.translate(bx, by); x.scale(flip ? -scale : scale, scale);
    x.strokeStyle = '#080416'; x.fillStyle = '#080416'; x.lineCap = 'round';
    x.lineWidth = 16; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(38, -170, 6, -330); x.stroke();
    x.lineWidth = 10;
    const fronds = [[-1, -0.35], [-0.75, -0.85], [-0.2, -1.05], [0.45, -0.9], [0.9, -0.5], [1.05, 0.05], [-0.95, 0.25]];
    fronds.forEach(function (f) {
      x.beginPath(); x.moveTo(6, -330);
      x.quadraticCurveTo(6 + f[0] * 110, -330 + f[1] * 100 - 40, 6 + f[0] * 185, -330 + f[1] * 100 + 55);
      x.stroke();
      for (let k = 1; k <= 4; k++) {
        const t = k / 5, px = 6 + f[0] * 175 * t, py = -330 + f[1] * 95 * t;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + f[0] * 30, py + 34 + k * 3); x.stroke();
      }
    });
    x.restore();
  }

  function posterNeon() {
    const W = 512, H = 768, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(900);
    const sky = x.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#0b0324'); sky.addColorStop(0.38, '#35105c'); sky.addColorStop(0.72, '#b32b75'); sky.addColorStop(1, '#ff6b6b');
    x.fillStyle = sky; x.fillRect(0, 0, W, 560);
    drawStars(x, W, 520, rnd, 120);
    const sun = sunDisc(280, '#ffe98a', '#ff5c7a', '#a3168f', true);
    x.drawImage(sun, 256 - 140, 300, 280, 280);
    // montañas
    x.fillStyle = '#1b0c3c';
    x.beginPath(); x.moveTo(0, 540);
    [[0, 500], [60, 470], [120, 505], [190, 455], [260, 512], [330, 462], [400, 500], [460, 468], [512, 500], [512, 560], [0, 560]].forEach(function (p) { x.lineTo(p[0], p[1]); });
    x.closePath(); x.fill();
    // rejilla
    const holeY = 545;
    const grid = x.createLinearGradient(0, holeY, 0, H);
    grid.addColorStop(0, '#1a0938'); grid.addColorStop(1, '#05020d');
    x.fillStyle = grid; x.fillRect(0, holeY, W, H - holeY);
    x.save(); x.beginPath(); x.rect(0, holeY, W, H - holeY); x.clip();
    x.lineWidth = 2.2;
    for (let i = -14; i <= 14; i++) {
      x.strokeStyle = i % 2 === 0 ? 'rgba(77,232,255,0.85)' : 'rgba(255,79,200,0.7)';
      x.beginPath(); x.moveTo(256 + i * 13, holeY); x.lineTo(256 + i * 92, H); x.stroke();
    }
    let y = holeY + 6, step = 4;
    while (y < H) {
      x.strokeStyle = 'rgba(255,79,200,0.65)'; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke();
      step *= 1.32; y += step;
    }
    x.restore();
    // carretera central
    x.fillStyle = 'rgba(6,2,16,0.9)';
    x.beginPath(); x.moveTo(236, holeY); x.lineTo(276, holeY); x.lineTo(470, H); x.lineTo(42, H); x.closePath(); x.fill();
    x.strokeStyle = '#4de8ff'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(236, holeY); x.lineTo(42, H); x.stroke();
    x.beginPath(); x.moveTo(276, holeY); x.lineTo(470, H); x.stroke();
    x.strokeStyle = 'rgba(255,230,120,0.95)'; x.lineWidth = 3; x.setLineDash([16, 18]);
    x.beginPath(); x.moveTo(256, holeY); x.lineTo(256, H); x.stroke(); x.setLineDash([]);
    // palmeras
    palm(x, 58, 610, 0.82, false); palm(x, 458, 630, 0.95, true);
    // título
    x.textAlign = 'center';
    x.font = '900 118px "Arial Black", Impact, sans-serif';
    x.shadowColor = '#ff3cb4'; x.shadowBlur = 34; x.fillStyle = '#ffe9fb';
    x.fillText('NEON', 256, 148); x.shadowBlur = 0;
    x.fillStyle = '#ffffff'; x.fillText('NEON', 256, 148);
    x.strokeStyle = '#4de8ff'; x.lineWidth = 3; x.strokeText('NEON', 256, 148);
    x.font = '700 54px "Arial Black", Impact, sans-serif';
    x.fillStyle = '#4de8ff'; x.shadowColor = '#4de8ff'; x.shadowBlur = 22;
    x.fillText('ODYSSEY', 256, 212); x.shadowBlur = 0;
    x.font = '600 20px Consolas, monospace'; x.fillStyle = '#ffd8a8';
    x.fillText('M I A M I   ·   1 9 8 7', 256, 252);
    // marco
    x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20);
    posterFinish(x, W, H, rnd, 0.16);
    return makeTexture(c);
  }

  function posterLevelUp() {
    const W = 512, H = 768, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(901);
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#120a2e'); bg.addColorStop(1, '#070512');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    // rejilla de fondo
    x.strokeStyle = 'rgba(138,107,255,0.12)'; x.lineWidth = 1;
    for (let i = 0; i < W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
    for (let j = 0; j < H; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
    // estrellas pixel
    for (let i = 0; i < 46; i++) {
      const s = 4 + Math.floor(rnd() * 3) * 4, sx = Math.floor(rnd() * (W / 8)) * 8, sy = Math.floor(rnd() * (H / 8)) * 8;
      x.fillStyle = rnd() < 0.3 ? '#4de8ff' : (rnd() < 0.5 ? '#ffd166' : '#ffffff');
      x.globalAlpha = 0.3 + rnd() * 0.6; x.fillRect(sx, sy, s, s);
    }
    x.globalAlpha = 1;
    // corazones pixel
    function heart(px, py, s, col) {
      const rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
      x.fillStyle = col;
      rows.forEach(function (row, j) { row.split('').forEach(function (ch, i) { if (ch === '1') x.fillRect(px + i * s, py + j * s, s, s); }); });
    }
    heart(150, 86, 9, '#ff4f7d'); heart(206, 86, 9, '#ff4f7d'); heart(262, 86, 9, '#ff4f7d');
    x.strokeStyle = '#ff4f7d'; x.lineWidth = 5; x.strokeRect(138, 74, 195, 82);
    // trofeo pixel 16x16
    const tro = [
      '0001111111111000',
      '0001111111111000',
      '0111000000001110',
      '0110000000000110',
      '0110000000000110',
      '0110000000000110',
      '0111000000001110',
      '0001100000011000',
      '0000110000110000',
      '0000011111100000',
      '0000001111000000',
      '0000001111000000',
      '0000001111000000',
      '0000111111110000',
      '0011111111111100',
      '0111111111111110'
    ];
    const ps = 19, ox = (W - tro[0].length * ps) / 2, oy = 232;
    tro.forEach(function (row, j) {
      row.split('').forEach(function (ch, i) {
        if (ch === '1') {
          x.fillStyle = j < 3 ? '#fff2a8' : (j < 9 ? '#ffd166' : '#ffb347');
          x.fillRect(ox + i * ps, oy + j * ps, ps - 1, ps - 1);
          x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(ox + i * ps + 2, oy + j * ps + 2, 4, 4);
        }
      });
    });
    x.fillStyle = '#ff4f7d'; x.fillRect(ox + 6 * ps, oy + 5 * ps, 4 * ps, ps);
    x.fillStyle = '#4de8ff'; x.fillRect(ox + 7 * ps, oy + 6 * ps, 2 * ps, ps);
    // texto pixel
    x.textAlign = 'center';
    x.font = '900 78px Consolas, "Courier New", monospace';
    x.fillStyle = '#ff3cb4'; x.fillText('LEVEL', 260, 572); x.fillText('UP!', 260, 648);
    x.fillStyle = '#ffe66d'; x.fillText('LEVEL', 256, 568); x.fillText('UP!', 256, 644);
    x.strokeStyle = '#6b2cff'; x.lineWidth = 3; x.strokeText('LEVEL', 256, 568); x.strokeText('UP!', 256, 644);
    // pie
    fillRR(x, 118, 682, 276, 42, 4, '#0e1b2a', '#4de8ff', 3);
    x.fillStyle = '#4de8ff'; x.font = '700 22px Consolas, monospace';
    x.fillText('INSERT COIN', 256, 711);
    // marco pixelado
    x.strokeStyle = '#ff4f7d'; x.lineWidth = 8; x.strokeRect(14, 14, W - 28, H - 28);
    posterFinish(x, W, H, rnd, 0.12);
    return makeTexture(c);
  }

  function posterCyber() {
    const W = 512, H = 768, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(902);
    const sky = x.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#07041a'); sky.addColorStop(0.45, '#2a0f55'); sky.addColorStop(0.8, '#c03582'); sky.addColorStop(1, '#ff8a5c');
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    drawStars(x, W, 420, rnd, 90);
    // luna
    const mg = x.createRadialGradient(360, 190, 10, 360, 190, 110);
    mg.addColorStop(0, '#fff3d6'); mg.addColorStop(0.7, '#ffc48a'); mg.addColorStop(1, '#ff8a8a');
    x.fillStyle = mg; x.beginPath(); x.arc(360, 190, 108, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(40,10,60,0.55)'; x.beginPath(); x.arc(330, 160, 22, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(395, 220, 30, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(375, 130, 12, 0, Math.PI * 2); x.fill();
    // nubes
    x.fillStyle = 'rgba(10,5,30,0.55)';
    fillRR(x, 20, 300, 250, 22, 11, 'rgba(16,7,42,0.7)');
    fillRR(x, 280, 330, 220, 18, 9, 'rgba(20,7,42,0.6)');
    // skyline (3 capas)
    function skyline(baseY, col, minH, maxH, lit, winCol) {
      let px = 0;
      while (px < W) {
        const w = 28 + rnd() * 46, h = minH + rnd() * (maxH - minH);
        x.fillStyle = col; x.fillRect(px, baseY - h, w, h + 10);
        if (rnd() < 0.4) x.fillRect(px + w * 0.2, baseY - h - 14, w * 0.6, 14);
        if (rnd() < 0.25) { x.fillRect(px + w / 2 - 2, baseY - h - 42, 4, 42); x.fillStyle = '#ff4f7d'; x.fillRect(px + w / 2 - 4, baseY - h - 46, 8, 6); }
        if (lit) {
          for (let wy = baseY - h + 12; wy < baseY - 10; wy += 16) {
            for (let wx = px + 6; wx < px + w - 8; wx += 12) {
              if (rnd() < 0.38) { x.fillStyle = rnd() < 0.5 ? winCol : '#ffd58a'; x.fillRect(wx, wy, 6, 8); }
            }
          }
        }
        px += w + 2;
      }
    }
    skyline(590, '#2a1552', 150, 310, false);
    skyline(650, '#160b34', 140, 330, true, '#4de8ff');
    skyline(760, '#0a0620', 190, 360, true, '#ff7ad9');
    // letreros verticales
    function vSign(sx, sy, text, col) {
      x.save(); x.shadowColor = col; x.shadowBlur = 18; x.strokeStyle = col; x.lineWidth = 3; x.strokeRect(sx, sy, 34, 112);
      x.fillStyle = 'rgba(5,4,18,0.85)'; x.fillRect(sx + 2, sy + 2, 30, 108);
      x.fillStyle = col; x.font = '900 24px Consolas, monospace'; x.textAlign = 'center';
      text.split('').forEach(function (ch, i) { x.fillText(ch, sx + 17, sy + 27 + i * 24); });
      x.restore();
    }
    vSign(72, 470, 'BAR', '#ff4fc8'); vSign(420, 430, 'ホテル', '#4de8ff');
    // niebla baja
    const fog = x.createLinearGradient(0, 590, 0, H);
    fog.addColorStop(0, 'rgba(255,79,200,0)'); fog.addColorStop(0.6, 'rgba(255,79,200,0.28)'); fog.addColorStop(1, 'rgba(10,6,32,0.9)');
    x.fillStyle = fog; x.fillRect(0, 590, W, H - 590);
    // texto
    x.textAlign = 'center';
    x.font = '900 82px "Arial Black", Impact, sans-serif';
    x.shadowColor = '#4de8ff'; x.shadowBlur = 26; x.fillStyle = '#dff9ff'; x.fillText('NEO TOKYO', 256, 118); x.shadowBlur = 0;
    x.strokeStyle = '#ff4fc8'; x.lineWidth = 3; x.strokeText('NEO TOKYO', 256, 118);
    x.font = '700 26px Consolas, monospace'; x.fillStyle = '#ffb3e6'; x.fillText('2 0 9 9  ·  S E C T O R  7', 256, 158);
    x.font = '900 132px "Arial Black", Impact, sans-serif';
    x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.65)'; x.strokeText('2099', 256, 716);
    x.fillStyle = 'rgba(255,79,200,0.16)'; x.fillText('2099', 256, 716);
    x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20);
    posterFinish(x, W, H, rnd, 0.16);
    return makeTexture(c);
  }

  function posterAstronaut() {
    const W = 512, H = 768, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(903);
    const bg = x.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#050a1d'); bg.addColorStop(0.6, '#0d1b3d'); bg.addColorStop(1, '#1d2b58');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    drawStars(x, W, H, rnd, 170);
    // planeta
    const pg = x.createLinearGradient(0, 540, 0, 880);
    pg.addColorStop(0, '#ff9a7a'); pg.addColorStop(0.5, '#c4558e'); pg.addColorStop(1, '#4b2a86');
    x.fillStyle = pg; x.beginPath(); x.arc(256, 850, 310, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 12;
    x.beginPath(); x.ellipse(256, 820, 295, 74, -0.08, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = 'rgba(20,10,50,0.28)'; x.lineWidth = 16;
    x.beginPath(); x.ellipse(256, 880, 320, 64, 0.1, 0, Math.PI); x.stroke();
    // astronauta
    x.save(); x.translate(256, 420); x.rotate(-0.18);
    // mochila
    fillRR(x, 42, -78, 86, 152, 18, '#cfd6e6', '#8c96ad', 6);
    // cuerpo
    fillRR(x, -58, -70, 116, 150, 34, '#f4f6fb', '#aab4c8', 6);
    // piernas
    fillRR(x, -48, 58, 42, 120, 20, '#eef1f8', '#aab4c8', 6);
    fillRR(x, 8, 58, 42, 120, 20, '#eef1f8', '#aab4c8', 6);
    fillRR(x, 2, 166, 48, 22, 9, '#5b6580', '#3d465e', 5);
    fillRR(x, -48, 166, 48, 22, 9, '#5b6580', '#3d465e', 5);
    // brazos
    x.save(); x.translate(-56, -48); x.rotate(0.85); fillRR(x, -22, 0, 44, 118, 21, '#f4f6fb', '#aab4c8', 6); fillRR(x, -21, 98, 42, 30, 13, '#ff8a5c', '#b95832', 5); x.restore();
    x.save(); x.translate(56, -48); x.rotate(-0.95); fillRR(x, -22, 0, 44, 118, 21, '#f4f6fb', '#aab4c8', 6); fillRR(x, -21, 98, 42, 30, 13, '#ff8a5c', '#b95832', 5); x.restore();
    // casco
    x.beginPath(); x.arc(0, -112, 74, 0, Math.PI * 2); x.fillStyle = '#f7f9fd'; x.fill(); x.strokeStyle = '#aab4c8'; x.lineWidth = 6; x.stroke();
    const vg = x.createLinearGradient(-50, -160, 50, -70);
    vg.addColorStop(0, '#ffb36b'); vg.addColorStop(0.45, '#4de8ff'); vg.addColorStop(1, '#3b2a8c');
    x.beginPath(); x.ellipse(4, -112, 50, 44, 0, 0, Math.PI * 2); x.fillStyle = vg; x.fill(); x.strokeStyle = '#7784a0'; x.lineWidth = 7; x.stroke();
    x.beginPath(); x.ellipse(-14, -130, 20, 10, -0.5, 0, Math.PI * 2); x.fillStyle = 'rgba(255,255,255,0.55)'; x.fill();
    // panel pecho
    fillRR(x, -30, -22, 60, 34, 8, '#2a3350', '#5b6580', 4);
    x.fillStyle = '#4de8ff'; x.fillRect(-20, -12, 14, 6); x.fillStyle = '#ff6b6b'; x.fillRect(0, -12, 8, 6); x.fillStyle = '#ffd166'; x.fillRect(12, -12, 8, 6);
    x.restore();
    // cable
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(316, 408); x.bezierCurveTo(440, 380, 440, 540, 520, 520); x.stroke();
    // textos
    x.textAlign = 'center';
    x.font = '700 30px "Segoe UI", Arial, sans-serif'; x.fillStyle = '#e9f3ff';
    x.fillText('L O S T   I N   S P A C E', 256, 96);
    x.font = '600 16px Consolas, monospace'; x.fillStyle = '#7fd8ff';
    x.fillText('M I S S I O N   0 7   ·   O R B I T A L', 256, 132);
    x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(196, 146, 120, 2);
    x.fillStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20);
    posterFinish(x, W, H, rnd, 0.14);
    return makeTexture(c);
  }

  function posterQuote() {
    const W = 512, H = 768, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(904);
    x.fillStyle = '#101321'; x.fillRect(0, 0, W, H);
    // formas geométricas
    x.fillStyle = '#ff5c6c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(210, 0); x.lineTo(0, 180); x.closePath(); x.fill();
    x.fillStyle = '#4de8ff'; x.beginPath(); x.arc(430, 610, 150, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#8a6bff'; x.beginPath(); x.moveTo(512, 300); x.lineTo(512, 500); x.lineTo(320, 500); x.closePath(); x.fill();
    x.fillStyle = '#ffd166'; x.beginPath(); x.moveTo(40, 640); x.lineTo(130, 580); x.lineTo(130, 700); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 2;
    for (let i = 0; i < W; i += 26) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
    for (let j = 0; j < H; j += 26) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
    // textos
    x.textAlign = 'left';
    x.font = '900 102px "Arial Black", Impact, sans-serif';
    x.lineWidth = 5; x.strokeStyle = '#ffffff';
    x.strokeText('STAY', 42, 330); x.strokeText('FOCUSED', 42, 424);
    x.fillStyle = '#ff5c6c'; x.fillText('STAY', 42, 330);
    x.fillStyle = '#4de8ff'; x.fillText('FOCUSED', 42, 424);
    x.fillStyle = '#ffffff'; x.font = '900 86px "Arial Black", Impact, sans-serif';
    x.fillText('PLAY', 42, 528); x.fillText('HARD.', 42, 610);
    x.fillStyle = '#ffd166'; x.fillRect(42, 636, 176, 8);
    x.font = '600 18px Consolas, monospace'; x.fillStyle = '#d7e3f4';
    x.fillText('NO EXCUSAS · SOLO RESULTADOS', 42, 676);
    x.fillStyle = 'rgba(255,255,255,0.25)'; x.strokeStyle = 'rgba(255,255,255,0.32)'; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20);
    posterFinish(x, W, H, rnd, 0.12);
    return makeTexture(c);
  }

  function poster(type) {
    switch (type) {
      case 'neon': return posterNeon();
      case 'levelup': return posterLevelUp();
      case 'cyber': return posterCyber();
      case 'astronaut': return posterAstronaut();
      default: return posterQuote();
    }
  }

  /* ----------------------------------------------------------------------
     LETRERO NEÓN
     ---------------------------------------------------------------------- */
  function neonSign() {
    const W = 768, H = 320, c = cv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(6,4,14,0.55)'; fillRR(x, 26, 26, W - 52, H - 52, 36, 'rgba(8,5,20,0.72)', null);
    x.lineCap = 'round'; x.lineJoin = 'round';
    // marco de tubo
    x.shadowColor = '#4de8ff'; x.shadowBlur = 26; x.strokeStyle = '#7df1ff'; x.lineWidth = 9;
    rrectPath(x, 34, 34, W - 68, H - 68, 34); x.stroke();
    x.shadowBlur = 0; x.strokeStyle = '#eaffff'; x.lineWidth = 2.5; rrectPath(x, 34, 34, W - 68, H - 68, 34); x.stroke();
    // texto
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 142px "Arial Black", Impact, sans-serif';
    x.shadowColor = '#ff2fb4'; x.shadowBlur = 46; x.fillStyle = '#ff4fce';
    x.fillText('GAME ON', W / 2, H / 2 - 4);
    x.shadowBlur = 22; x.fillText('GAME ON', W / 2, H / 2 - 4);
    x.shadowBlur = 0; x.lineWidth = 4; x.strokeStyle = '#ffe6fb'; x.strokeText('GAME ON', W / 2, H / 2 - 4);
    x.fillStyle = '#fff4fd'; x.fillText('GAME ON', W / 2, H / 2 - 4);
    // destellos
    [[72, 72], [W - 72, 80], [84, H - 78], [W - 80, H - 74]].forEach(function (p) {
      x.fillStyle = '#fff'; x.shadowColor = '#4de8ff'; x.shadowBlur = 14; x.beginPath(); x.arc(p[0], p[1], 4, 0, Math.PI * 2); x.fill();
    });
    return makeTexture(c);
  }

  /* ----------------------------------------------------------------------
     TECLADO RGB, ALFOMBRILLA, FELPUDO
     ---------------------------------------------------------------------- */
  function keyboard() {
    const W = 512, H = 256, c = cv(W, H), x = c.getContext('2d');
    x.fillStyle = '#0a0b11'; x.fillRect(0, 0, W, H);
    const cols = 15, rows = 5, mx = 10, my = 8, gap = 4;
    const kw = (W - mx * 2 - gap * (cols - 1)) / cols;
    const kh = (H - my * 2 - gap * (rows - 1)) / rows;
    function drawKey(col, row, wMult, legend) {
      const px = mx + col * (kw + gap), py = my + row * (kh + gap);
      const w = kw * wMult + gap * (wMult - 1);
      const hue = (col / cols) * 300 + row * 26 + 190;
      x.shadowColor = 'hsl(' + (hue % 360) + ',100%,60%)'; x.shadowBlur = 8;
      fillRR(x, px, py, w, kh, 6, 'hsl(' + (hue % 360) + ',95%,58%)', 'rgba(255,255,255,0.55)', 1.2);
      x.shadowBlur = 0;
      const g = x.createLinearGradient(px, py, px, py + kh);
      g.addColorStop(0, 'rgba(255,255,255,0.34)'); g.addColorStop(0.45, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.34)');
      fillRR(x, px, py, w, kh, 6, g, null);
      fillRR(x, px + 4, py + 4, w - 8, kh - 12, 4, 'rgba(8,10,18,0.52)', null);
      if (legend) {
        x.fillStyle = 'rgba(255,255,255,0.9)'; x.font = '700 11px Consolas, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(legend, px + w / 2, py + kh / 2 - 1);
      }
      x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 1.5; rrectPath(x, px, py, w, kh, 6); x.stroke();
    }
    const legends = [
      ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'BKSP', 'DEL'],
      ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\', 'PG'],
      ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'ENTER', '↑', 'END'],
      ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'SHIFT', '←', '↓', '→'],
      ['CTRL', '', '', 'WIN', '', '', '', '', '', '', '', 'ALT', 'FN', 'MENU', 'CTRL']
    ];
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < cols; k++) drawKey(k, r, 1, legends[r][k]);
    }
    // fila inferior con barra espaciadora ancha
    drawKey(0, 4, 1.3, 'CTRL');
    drawKey(1.3, 4, 1.15, 'WIN');
    drawKey(2.45, 4, 1.15, 'ALT');
    drawKey(3.6, 4, 6.3, '');
    drawKey(9.9, 4, 1.2, 'ALT');
    drawKey(11.1, 4, 1, 'FN');
    drawKey(12.1, 4, 1, 'MENU');
    drawKey(13.1, 4, 1.9, 'CTRL');
    // marco metálico
    x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 3; x.strokeRect(2, 2, W - 4, H - 4);
    return makeTexture(c, { wrapS: THREE.RepeatWrapping });
  }

  function deskmat() {
    const W = 1024, H = 448, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(31);
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0c1019'); g.addColorStop(0.55, '#121827'); g.addColorStop(1, '#0a0d15');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // hexágonos tenues
    x.strokeStyle = 'rgba(77,232,255,0.07)'; x.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 13; col++) {
        const hx = col * 92 + (row % 2) * 46, hy = row * 84 - 20, r = 48;
        x.beginPath();
        for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; const px = hx + Math.cos(a) * r, py = hy + Math.sin(a) * r; if (i === 0) x.moveTo(px, py); else x.lineTo(px, py); }
        x.closePath(); x.stroke();
      }
    }
    // diagonales
    x.save(); x.globalAlpha = 0.9;
    x.fillStyle = '#ff3fb4'; x.beginPath(); x.moveTo(740, 0); x.lineTo(860, 0); x.lineTo(700, 448); x.lineTo(580, 448); x.closePath(); x.fill();
    x.fillStyle = '#4de8ff'; x.beginPath(); x.moveTo(870, 0); x.lineTo(905, 0); x.lineTo(745, 448); x.lineTo(710, 448); x.closePath(); x.fill();
    x.restore();
    // borde cosido
    x.strokeStyle = '#4de8ff'; x.lineWidth = 5; fillRR(x, 22, 22, W - 44, H - 44, 26, null, '#4de8ff', 5);
    x.setLineDash([10, 9]); x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 2; rrectPath(x, 38, 38, W - 76, H - 76, 16); x.stroke(); x.setLineDash([]);
    // logo
    x.save(); x.beginPath(); x.moveTo(86, 130); x.lineTo(128, 216); x.lineTo(86, 302); x.lineTo(44, 216); x.closePath(); x.fillStyle = '#4de8ff'; x.fill();
    x.beginPath(); x.moveTo(86, 186); x.lineTo(112, 216); x.lineTo(86, 246); x.lineTo(60, 216); x.closePath(); x.fillStyle = '#0c1019'; x.fill(); x.restore();
    x.textAlign = 'left'; x.fillStyle = '#f4f7ff'; x.font = '900 104px "Arial Black", Impact, sans-serif';
    x.shadowColor = 'rgba(77,232,255,0.55)'; x.shadowBlur = 18; x.fillText('RIFT', 154, 252); x.shadowBlur = 0;
    x.fillStyle = '#ff3fb4'; x.font = '700 22px Consolas, monospace'; x.fillText('PRO SERIES  //  CONTROL SURFACE', 160, 290);
    x.fillStyle = 'rgba(255,255,255,0.5)'; x.font = '600 18px Consolas, monospace'; x.fillText('900 × 400 MM', 160, 320);
    grain(x, W, H, rnd, 7000, 0.04);
    return makeTexture(c);
  }

  function doormat() {
    const W = 512, H = 256, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(61);
    x.fillStyle = '#211a16'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 5200; i++) {
      x.strokeStyle = rnd() < 0.5 ? 'rgba(255,220,180,0.10)' : 'rgba(0,0,0,0.25)';
      x.lineWidth = 1; const px = rnd() * W, py = rnd() * H;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 6, py + (rnd() - 0.5) * 6); x.stroke();
    }
    x.strokeStyle = '#ffd166'; x.lineWidth = 5; x.setLineDash([14, 8]); rrectPath(x, 18, 18, W - 36, H - 36, 18); x.stroke(); x.setLineDash([]);
    x.textAlign = 'center'; x.fillStyle = '#f3ead9'; x.font = '900 74px "Arial Black", Impact, sans-serif';
    x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 6; x.fillText('RESPAWN', 256, 132); x.shadowBlur = 0;
    x.fillStyle = '#ff5c6c'; x.font = '700 26px Consolas, monospace'; x.fillText('◆  PLAYER 1  ◆', 256, 186);
    return makeTexture(c);
  }

  /* ----------------------------------------------------------------------
     PANTALLAS DE LA CALLE: RÓTULOS, VALLAS, FACHADAS
     ---------------------------------------------------------------------- */
  function shopSign(text, color, vertical) {
    const W = vertical ? 160 : 512, H = vertical ? 512 : 160;
    const c = cv(W, H), x = c.getContext('2d');
    x.fillStyle = '#070912'; x.fillRect(0, 0, W, H);
    x.shadowColor = color; x.shadowBlur = 22;
    x.strokeStyle = color; x.lineWidth = 7; fillRR(x, 12, 12, W - 24, H - 24, 16, null, color, 7);
    x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 2; rrectPath(x, 12, 12, W - 24, H - 24, 16); x.stroke();
    x.fillStyle = '#ffffff'; x.shadowColor = color; x.shadowBlur = 26; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (vertical) {
      const chars = text.split('');
      const step = Math.min(86, (H - 80) / chars.length);
      x.font = '900 70px "Arial Black", Impact, sans-serif';
      const startY = H / 2 - (chars.length - 1) * step / 2;
      chars.forEach(function (ch, i) { x.fillText(ch, W / 2, startY + i * step); });
    } else {
      x.font = '900 ' + (text.length > 7 ? 78 : 96) + 'px "Arial Black", Impact, sans-serif';
      x.fillText(text, W / 2, H / 2 + 4);
    }
    return makeTexture(c);
  }

  function billboard() {
    const W = 1024, H = 512, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(808);
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#1b0b4f'); g.addColorStop(0.48, '#5a1a8a'); g.addColorStop(1, '#ff3fa4');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // rayos
    x.save(); x.translate(740, 256);
    for (let i = 0; i < 22; i++) {
      x.rotate(Math.PI * 2 / 22); x.fillStyle = i % 2 ? 'rgba(77,232,255,0.22)' : 'rgba(255,255,255,0.06)';
      x.beginPath(); x.moveTo(0, 0); x.lineTo(540, -34); x.lineTo(540, 34); x.closePath(); x.fill();
    }
    x.restore();
    // lata de energía
    x.save(); x.translate(760, 278); x.rotate(0.18);
    fillRR(x, -96, -172, 192, 344, 28, '#0b1020', '#4de8ff', 8);
    const cg = x.createLinearGradient(-96, 0, 96, 0);
    cg.addColorStop(0, '#4de8ff'); cg.addColorStop(0.5, '#8a6bff'); cg.addColorStop(1, '#ff3fa4');
    fillRR(x, -80, -140, 160, 280, 18, cg, null);
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.font = '900 88px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('N', 0, 24);
    x.fillStyle = '#0b1020'; x.beginPath(); x.moveTo(34, -128); x.lineTo(-2, -36); x.lineTo(28, -36); x.lineTo(-18, 78); x.lineTo(30, -18); x.lineTo(0, -18); x.closePath(); x.fill();
    x.restore();
    // texto
    x.textAlign = 'left';
    x.font = '900 190px "Arial Black", Impact, sans-serif';
    x.shadowColor = '#4de8ff'; x.shadowBlur = 30; x.fillStyle = '#f4fbff'; x.fillText('NOVA', 56, 228); x.shadowBlur = 0;
    x.fillStyle = '#ffd166'; x.font = '700 44px Consolas, monospace'; x.fillText('ENERGY DRINK', 66, 300);
    fillRR(x, 66, 344, 390, 76, 38, '#ffd166', null);
    x.fillStyle = '#1b0b4f'; x.font = '900 38px "Arial Black", Impact, sans-serif'; x.fillText('RECARGA TU PARTIDA', 90, 395);
    x.fillStyle = 'rgba(255,255,255,0.75)'; x.font = '600 24px Consolas, monospace'; x.fillText('SIN AZÚCAR · CON ENERGÍA', 66, 462);
    // marco
    x.strokeStyle = '#0a0b14'; x.lineWidth = 22; x.strokeRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 4; x.strokeRect(14, 14, W - 28, H - 28);
    grain(x, W, H, rnd, 3000, 0.03);
    return makeTexture(c);
  }

  function facade(seed, opts) {
    opts = opts || {};
    const W = 512, H = 1024, c = cv(W, H), x = c.getContext('2d'), rnd = mulberry32(seed);
    const baseCol = opts.base || '#1c2236';
    const litProb = opts.lit === undefined ? 0.36 : opts.lit;
    const cols = opts.cols || 6, rows = opts.rows || 13;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix(baseCol, '#000000', 0.22)); g.addColorStop(0.15, baseCol); g.addColorStop(1, mix(baseCol, '#000000', 0.4));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // bandas horizontales de planta
    for (let r = 0; r < rows; r++) {
      const y0 = 40 + r * ((H - 160) / rows);
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, y0 - 5, W, 6);
      x.fillStyle = 'rgba(255,255,255,0.055)'; x.fillRect(0, y0 + 1, W, 2);
    }
    // pilastras
    for (let i = 0; i <= cols; i++) {
      const px = (i / cols) * W;
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(px - 3, 36, 6, H - 140);
      x.fillStyle = 'rgba(255,255,255,0.04)'; x.fillRect(px + 3, 36, 2, H - 140);
    }
    const topY = 42, usableH = H - 190, cellW = W / cols, cellH = usableH / rows;
    const winCols = ['#ffd68a', '#ffc46b', '#ffe4b0', '#ffd68a', '#a8dcff', '#8fc7ff', '#ffb3d9'];
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const wx = col * cellW + cellW * 0.2, wy = topY + r * cellH + cellH * 0.2;
        const ww = cellW * 0.6, wh = cellH * 0.62;
        const lit = rnd() < litProb;
        // marco
        x.fillStyle = 'rgba(5,8,16,0.9)'; x.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        if (lit) {
          const colr = winCols[Math.floor(rnd() * winCols.length)];
          const wg = x.createLinearGradient(wx, wy, wx, wy + wh);
          wg.addColorStop(0, mix(colr, '#ffffff', 0.22)); wg.addColorStop(1, mix(colr, '#000000', 0.28));
          x.fillStyle = wg; x.fillRect(wx, wy, ww, wh);
          if (rnd() < 0.45) {
            x.fillStyle = 'rgba(20,16,30,' + (0.25 + rnd() * 0.3) + ')';
            const bh = wh * (0.25 + rnd() * 0.45);
            if (rnd() < 0.5) x.fillRect(wx, wy, ww, bh); else x.fillRect(wx + ww * (0.2 + rnd() * 0.4), wy, ww * 0.4, wh);
          }
          if (rnd() < 0.3) {
            x.fillStyle = 'rgba(8,10,20,0.55)';
            const shx = wx + ww * (0.25 + rnd() * 0.45);
            x.beginPath(); x.arc(shx, wy + wh * 0.68, ww * 0.11, 0, Math.PI * 2); x.fill();
            x.fillRect(shx - ww * 0.16, wy + wh * 0.8, ww * 0.32, wh * 0.2);
          }
        } else {
          const dg = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
          dg.addColorStop(0, '#0a1122'); dg.addColorStop(0.55, '#141d33'); dg.addColorStop(1, '#080c18');
          x.fillStyle = dg; x.fillRect(wx, wy, ww, wh);
          x.strokeStyle = 'rgba(140,180,255,0.12)'; x.lineWidth = 3; x.beginPath(); x.moveTo(wx + ww * 0.15, wy + wh * 0.75); x.lineTo(wx + ww * 0.7, wy + wh * 0.2); x.stroke();
        }
        // carpintería
        x.fillStyle = 'rgba(8,10,18,0.85)';
        x.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); x.fillRect(wx, wy + wh * 0.36, ww, 3);
        x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(wx - 4, wy + wh + 3, ww + 8, 3);
        // aire acondicionado ocasional
        if (rnd() < 0.12) {
          x.fillStyle = '#5b6274'; x.fillRect(wx + ww * 0.55, wy + wh + 8, ww * 0.42, wh * 0.2);
          x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(wx + ww * 0.58, wy + wh + 12, ww * 0.36, wh * 0.08);
        }
      }
    }
    // planta baja: escaparate
    const gy = H - 144;
    x.fillStyle = '#090c16'; x.fillRect(0, gy - 14, W, 158);
    x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(0, gy - 20, W, 6);
    const shopCols = ['#ffb86b', '#ff6f91', '#6fe3ff', '#ffe27a', '#b38cff'];
    const sc = shopCols[Math.floor(rnd() * shopCols.length)];
    // escaparate
    const sg = x.createLinearGradient(0, gy + 6, 0, H - 10);
    sg.addColorStop(0, mix(sc, '#ffffff', 0.35)); sg.addColorStop(1, mix(sc, '#1b0b2e', 0.45));
    x.fillStyle = sg; x.fillRect(24, gy + 10, 286, 84);
    // estantes dentro
    x.fillStyle = 'rgba(20,10,30,0.45)';
    for (let i = 0; i < 3; i++) x.fillRect(24, gy + 30 + i * 22, 286, 3);
    for (let i = 0; i < 22; i++) { x.fillStyle = 'rgba(30,14,40,0.55)'; x.fillRect(32 + i * 12.5, gy + 18 + (i % 3) * 22, 7, 11); }
    x.strokeStyle = '#0a0c15'; x.lineWidth = 6; x.strokeRect(24, gy + 10, 286, 84); x.beginPath(); x.moveTo(167, gy + 10); x.lineTo(167, gy + 94); x.stroke();
    // puerta
    x.fillStyle = '#111726'; x.fillRect(336, gy + 8, 80, 104);
    x.fillStyle = sg; x.fillRect(346, gy + 18, 60, 70);
    x.fillStyle = '#ffd166'; x.fillRect(346, gy + 46, 60, 4);
    // toldo
    const awn = opts.awning || '#c83f5b';
    x.fillStyle = awn; x.fillRect(14, gy - 6, 330, 20);
    for (let i = 0; i < 11; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.16)'; x.fillRect(14 + i * 30, gy - 6, 15, 20); }
    // rótulo tienda
    if (opts.shop) {
      x.fillStyle = '#0a0d18'; x.fillRect(422, gy + 8, 80, 96);
      x.strokeStyle = sc; x.lineWidth = 3; x.strokeRect(426, gy + 12, 72, 88);
      x.fillStyle = '#fff'; x.shadowColor = sc; x.shadowBlur = 12; x.textAlign = 'center'; x.font = '900 24px Consolas, monospace';
      const ch = opts.shop.split('');
      ch.slice(0, 5).forEach(function (cc, i) { x.fillText(cc, 462, gy + 38 + i * 18); });
      x.shadowBlur = 0;
    }
    // manchas y ruido
    for (let i = 0; i < 26; i++) {
      const bx = rnd() * W, by = rnd() * H, br = 20 + rnd() * 70;
      const bg2 = x.createRadialGradient(bx, by, 0, bx, by, br);
      bg2.addColorStop(0, rnd() < 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.035)'); bg2.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = bg2; x.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    grain(x, W, H, rnd, 6500, 0.035);
    return makeTexture(c);
  }

  function sidewalk() {
    const c = cv(256, 256), x = c.getContext('2d'), rnd = mulberry32(44);
    x.fillStyle = '#3a3e4b'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      x.fillStyle = 'rgba(' + (rnd() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (rnd() * 0.07) + ')';
      x.fillRect(i * 64, j * 64, 64, 64);
    }
    x.strokeStyle = 'rgba(8,10,16,0.55)'; x.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
    grain(x, 256, 256, rnd, 9000, 0.06);
    return makeTexture(c, { repeat: [24, 1] });
  }

  /* ----------------------------------------------------------------------
     OBJETOS PEQUEÑOS
     ---------------------------------------------------------------------- */
  function canLabel() {
    const W = 512, H = 256, c = cv(W, H), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#0b1020'); g.addColorStop(0.18, '#11324a'); g.addColorStop(0.34, '#4de8ff'); g.addColorStop(0.5, '#8a6bff'); g.addColorStop(0.68, '#ff3fa4'); g.addColorStop(0.86, '#2a1240'); g.addColorStop(1, '#0b1020');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(8,8,18,0.55)'; x.fillRect(0, 0, W, 26); x.fillRect(0, H - 26, W, 26);
    x.strokeStyle = '#4de8ff'; x.lineWidth = 4;
    for (let k = 0; k < 2; k++) {
      const cx = 130 + k * 256;
      x.save(); x.translate(cx, 132); x.rotate(-0.16);
      x.fillStyle = 'rgba(5,8,20,0.8)'; x.beginPath(); x.moveTo(18, -64); x.lineTo(-8, -8); x.lineTo(14, -8); x.lineTo(-16, 52); x.lineTo(26, -18); x.lineTo(4, -18); x.closePath(); x.fill();
      x.restore();
      x.textAlign = 'center'; x.fillStyle = '#ffffff'; x.shadowColor = '#4de8ff'; x.shadowBlur = 16; x.font = '900 62px "Arial Black", Impact, sans-serif'; x.fillText('NOVA', cx - 12, 96); x.shadowBlur = 0;
      x.fillStyle = '#ffe27a'; x.font = '700 17px Consolas, monospace'; x.fillText('ENERGY · 500 ML', cx - 12, 204);
    }
    // burbujas
    const rnd = mulberry32(9);
    for (let i = 0; i < 46; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.1 + rnd() * 0.25) + ')'; x.beginPath(); x.arc(rnd() * W, rnd() * H, 1 + rnd() * 3, 0, Math.PI * 2); x.fill(); }
    return makeTexture(c);
  }

  function recordLabel() {
    const c = cv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#0c0c11'; x.fillRect(0, 0, 256, 256);
    for (let r = 124; r > 46; r -= 5) { x.beginPath(); x.arc(128, 128, r, 0, Math.PI * 2); x.strokeStyle = 'rgba(255,255,255,' + (0.03 + (r % 3) * 0.02) + ')'; x.lineWidth = 1.4; x.stroke(); }
    const g = x.createLinearGradient(70, 70, 190, 190);
    g.addColorStop(0, '#ffd166'); g.addColorStop(0.5, '#ff5c7a'); g.addColorStop(1, '#7b3cff');
    x.beginPath(); x.arc(128, 128, 46, 0, Math.PI * 2); x.fillStyle = g; x.fill();
    x.fillStyle = '#1a0b2e'; x.font = '900 17px "Arial Black", sans-serif'; x.textAlign = 'center'; x.fillText('SVMMER', 128, 122); x.font = '700 11px Consolas, monospace'; x.fillText('MIDNIGHT', 128, 138);
    x.beginPath(); x.arc(128, 128, 5, 0, Math.PI * 2); x.fillStyle = '#0c0c11'; x.fill();
    return makeTexture(c);
  }

  function phoneScreen() {
    const W = 256, H = 512, c = cv(W, H), x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#25145e'); g.addColorStop(0.5, '#5b2a8a'); g.addColorStop(1, '#ff5c8a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.arc(200, 110, 100, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(77,232,255,0.18)'; x.beginPath(); x.arc(30, 350, 110, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#0b0818'; fillRR(x, 92, 14, 72, 20, 10, '#0b0818', null);
    x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = '600 15px "Segoe UI", Arial, sans-serif'; x.fillText('SÁBADO 16 · 21:47', 128, 74);
    x.fillStyle = '#ffffff'; x.font = '200 86px "Segoe UI", Arial, sans-serif'; x.fillText('21:47', 128, 160);
    fillRR(x, 24, 402, 208, 58, 16, 'rgba(12,10,28,0.62)', 'rgba(255,255,255,0.15)', 2);
    x.fillStyle = '#4de8ff'; x.beginPath(); x.arc(46, 431, 12, 0, Math.PI * 2); x.fill();
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '700 14px "Segoe UI", sans-serif'; x.fillText('Nova Gaming', 68, 426); x.font = '600 12px "Segoe UI", sans-serif'; x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillText('Nueva partida guardada', 68, 444);
    return makeTexture(c);
  }

  function windowSheen() {
    const c = cv(256, 256), x = c.getContext('2d');
    x.clearRect(0, 0, 256, 256);
    x.save(); x.translate(128, 128); x.rotate(-0.6);
    const g = x.createLinearGradient(-220, 0, 220, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(0.58, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(-240, -24, 480, 48);
    x.globalAlpha = 0.5; x.fillRect(-240, 48, 480, 14); x.fillRect(-240, -62, 480, 8);
    x.restore();
    return makeTexture(c, { linear: true });
  }

  function rainTexture() { return rainDrop(); }

  window.GameTextures = {
    mulberry32: mulberry32,
    cv: cv,
    fillRR: fillRR,
    rrectPath: rrectPath,
    refine: refine,
    glow: glow,
    plaster: plaster,
    weave: weave,
    woodWalnut: texWoodWalnut,
    woodDark: texWoodDark,
    woodOak: texWoodOak,
    woodDoor: texWoodDoor,
    woodLight: texWoodLight,
    floorWood: floorWood,
    rug: rugTexture,
    poster: poster,
    neonSign: neonSign,
    keyboard: keyboard,
    deskmat: deskmat,
    doormat: doormat,
    shopSign: shopSign,
    billboard: billboard,
    facade: facade,
    sidewalk: sidewalk,
    canLabel: canLabel,
    recordLabel: recordLabel,
    phoneScreen: phoneScreen,
    windowSheen: windowSheen,
    rainDrop: rainDrop
  };
})();
