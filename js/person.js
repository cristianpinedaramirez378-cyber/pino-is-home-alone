/* =========================================================================
   MI HABITACIÓN GAMER 3D — El invitado de la habitación
   Modelo 3D detallado hecho a medida a partir del vídeo aportado:
   pelo corto castaño con flequillo, cejas marcadas, ojos marrones, sonrisa
   con brackets (en el retrato), traje azul rey, camisa blanca, corbata y
   gemelos color menta, pañuelo blanco, anillo(s) de plata y puro.
   ========================================================================= */
(function () {
  'use strict';

  const PI = Math.PI;
  const T = window.GameTextures;

  /* ---------------------------------------------------------------------
     UTILIDADES DE GEOMETRÍA
     --------------------------------------------------------------------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function shapeRoundRect(sh, px, py, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    sh.moveTo(px + rr, py);
    sh.lineTo(px + w - rr, py); sh.quadraticCurveTo(px + w, py, px + w, py + rr);
    sh.lineTo(px + w, py + h - rr); sh.quadraticCurveTo(px + w, py + h, px + w - rr, py + h);
    sh.lineTo(px + rr, py + h); sh.quadraticCurveTo(px, py + h, px, py + h - rr);
    sh.lineTo(px, py + rr); sh.quadraticCurveTo(px, py, px + rr, py);
    return sh;
  }

  function roundedGeo(w, h, d, r, seg) {
    r = Math.min(r, w / 2 - 0.0015, h / 2 - 0.0015, d / 2 - 0.0015);
    const depth = Math.max(0.0015, d - 2 * r);
    const shape = new THREE.Shape();
    shapeRoundRect(shape, -w / 2 + r, -h / 2 + r, w - 2 * r, h - 2 * r, r);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg || 2, curveSegments: seg || 3 });
    geo.translate(0, 0, -depth / 2);
    return geo;
  }

  // Tronco / pierna: anillos elípticos apilados en Y. Secciones: {y, rx, rz, x?, z?}
  function loftGeometry(sections, radial, capBottom, capTop) {
    const R = radial || 24, n = sections.length;
    const pos = [], uv = [], idx = [];
    const ys = sections.map(function (s) { return s.y; });
    const yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys);
    for (let k = 0; k < n; k++) {
      const s = sections[k];
      const cx = s.x || 0, cz = s.z || 0;
      for (let j = 0; j < R; j++) {
        const a = (j / R) * PI * 2;
        pos.push(cx + Math.cos(a) * s.rx, s.y, cz + Math.sin(a) * s.rz);
        uv.push(j / R, (s.y - yMin) / (yMax - yMin || 1));
      }
    }
    for (let k = 0; k < n - 1; k++) {
      for (let j = 0; j < R; j++) {
        const j1 = (j + 1) % R;
        const a = k * R + j, b = k * R + j1, c = (k + 1) * R + j, d = (k + 1) * R + j1;
        idx.push(a, c, b, b, c, d);
      }
    }
    function cap(sec, top) {
      const ci = pos.length / 3;
      pos.push(sec.x || 0, sec.y, sec.z || 0); uv.push(0.5, top ? 1 : 0);
      const base = top ? (n - 1) * R : 0;
      for (let j = 0; j < R; j++) {
        const j1 = (j + 1) % R;
        if (top) idx.push(ci, base + j, base + j1);
        else idx.push(ci, base + j1, base + j);
      }
    }
    if (capBottom) cap(sections[0], false);
    if (capTop) cap(sections[n - 1], true);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // Tubo siguiendo una curva 3D con radios variables
  function sweepGeometry(points, radii, radial, caps) {
    const R = radial || 12;
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
    const N = (points.length - 1) * 5 + 1;
    const pos = [], uv = [], idx = [];
    let prevN = null;
    function radiusAt(t) {
      const f = t * (radii.length - 1), i = Math.min(Math.floor(f), radii.length - 2), fr = f - i;
      return lerp(radii[i], radii[i + 1], fr);
    }
    const tangents = [];
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1);
      const p = curve.getPoint(t);
      const Tn = curve.getTangent(t).normalize();
      tangents.push(Tn.clone());
      let Nn;
      if (!prevN) {
        const ref = Math.abs(Tn.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
        Nn = new THREE.Vector3().crossVectors(ref, Tn).normalize();
      } else {
        Nn = prevN.clone().sub(Tn.clone().multiplyScalar(prevN.dot(Tn))).normalize();
      }
      prevN = Nn.clone();
      const Bn = new THREE.Vector3().crossVectors(Tn, Nn).normalize();
      const r = radiusAt(t);
      for (let j = 0; j < R; j++) {
        const a = (j / R) * PI * 2;
        const ox = Math.cos(a) * r, oy = Math.sin(a) * r;
        pos.push(p.x + Nn.x * ox + Bn.x * oy, p.y + Nn.y * ox + Bn.y * oy, p.z + Nn.z * ox + Bn.z * oy);
        uv.push(j / R, t);
      }
    }
    for (let k = 0; k < N - 1; k++) {
      for (let j = 0; j < R; j++) {
        const j1 = (j + 1) % R;
        const a = k * R + j, b = k * R + j1, c = (k + 1) * R + j, d = (k + 1) * R + j1;
        idx.push(a, b, c, b, d, c);
      }
    }
    if (caps) {
      let ci = pos.length / 3; const p0 = curve.getPoint(0);
      pos.push(p0.x, p0.y, p0.z); uv.push(0.5, 0);
      for (let j = 0; j < R; j++) { const j1 = (j + 1) % R; idx.push(ci, j1, j); }
      ci = pos.length / 3; const p1 = curve.getPoint(1);
      pos.push(p1.x, p1.y, p1.z); uv.push(0.5, 1);
      const base = (N - 1) * R;
      for (let j = 0; j < R; j++) { const j1 = (j + 1) % R; idx.push(ci, base + j, base + j1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // Malla paramétrica (u horizontal, v vertical). fn(u,v) -> [x,y,z]
  function patchGeometry(nu, nv, fn) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const p = fn(u, v);
        pos.push(p[0], p[1], p[2]);
        uv.push(u, 1 - v);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function shapeOnSurface(points2d, mapFn) {
    const shape = new THREE.Shape();
    points2d.forEach(function (p, i) { if (i === 0) shape.moveTo(p[0], p[1]); else shape.lineTo(p[0], p[1]); });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false, curveSegments: 4 });
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), lz = pos.getZ(i);
      const p = mapFn(x, y, lz);
      pos.setXYZ(i, p[0], p[1], p[2]);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function makeCanvasTex(w, h, draw, linear) {
    const c = T.cv(w, h), x = c.getContext('2d');
    draw(x, w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  /* ---------------------------------------------------------------------
     TEXTURAS PROCEDURALES DE LA PERSONA
     --------------------------------------------------------------------- */
  function makeTieTexture() {
    return makeCanvasTex(256, 512, function (x, W, H) {
      const g = x.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#7edccb'); g.addColorStop(0.32, '#9aecd9'); g.addColorStop(0.55, '#6bcdbd'); g.addColorStop(0.8, '#8fe5d4'); g.addColorStop(1, '#5fc4b5');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      // brillo satinado
      x.save(); x.globalAlpha = 0.20; x.strokeStyle = '#ffffff';
      for (let i = -H; i < W + H; i += 46) { x.lineWidth = 12; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H * 0.5, H); x.stroke(); }
      x.restore();
      x.save(); x.globalAlpha = 0.10; x.strokeStyle = '#0c4d46'; x.lineWidth = 1.5;
      for (let i = 0; i < 64; i++) { const y = i * 8; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
      x.restore();
      // pequeños lunares blancos / celestes
      const rnd = T.mulberry32(5151);
      for (let row = 0; row < 28; row++) {
        for (let col = 0; col < 11; col++) {
          const px = col * 24 + (row % 2 ? 12 : 0) + (rnd() - 0.5) * 6;
          const py = row * 19 + 8 + (rnd() - 0.5) * 6;
          const r = 1.4 + rnd() * 1.8;
          x.fillStyle = 'rgba(235,255,250,' + (0.35 + rnd() * 0.5) + ')';
          x.beginPath(); x.arc(px, py, r, 0, PI * 2); x.fill();
        }
      }
      for (let i = 0; i < 1600; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,60,55,0.05)'; x.fillRect(rnd() * W, rnd() * H, 1.2, 1.2); }
    });
  }

  function makeHairTexture() {
    return makeCanvasTex(256, 256, function (x, W, H) {
      x.fillStyle = '#35261b'; x.fillRect(0, 0, W, H);
      const rnd = T.mulberry32(7171);
      const cols = ['rgba(14,9,6,0.72)', 'rgba(46,31,21,0.8)', 'rgba(82,59,40,0.6)', 'rgba(112,84,58,0.55)', 'rgba(148,116,86,0.42)', 'rgba(172,140,108,0.3)'];
      for (let i = 0; i < 680; i++) {
        const px = rnd() * W, amp = 2 + rnd() * 7, ph = rnd() * 6.28, f = 1 + Math.floor(rnd() * 3);
        x.strokeStyle = cols[Math.floor(rnd() * cols.length)];
        x.lineWidth = 0.8 + rnd() * 2.4;
        x.beginPath();
        for (let y = -10; y <= H + 10; y += 10) {
          const xx = px + Math.sin(y / H * PI * 2 * f + ph) * amp + Math.sin(y * 0.07 + ph) * 1.5;
          if (y === -10) x.moveTo(xx, y); else x.lineTo(xx, y);
        }
        x.stroke();
      }
      // reflejos suaves del flash sobre el pelo
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) {
        const px = rnd() * W, py = rnd() * H * 0.55, r = 22 + rnd() * 30;
        const g2 = x.createRadialGradient(px, py, 0, px, py, r);
        g2.addColorStop(0, 'rgba(175,146,116,0.24)'); g2.addColorStop(1, 'rgba(150,120,95,0)');
        x.fillStyle = g2; x.fillRect(px - r, py - r, r * 2, r * 2);
      }
      x.restore();
      x.globalAlpha = 0.35;
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(170,140,108,0.55)'); g.addColorStop(0.3, 'rgba(90,66,46,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.globalAlpha = 1;
    });
  }

  function makeCigarTexture() {
    return makeCanvasTex(128, 256, function (x, W, H) {
      x.fillStyle = '#8a5729'; x.fillRect(0, 0, W, H);
      const rnd = T.mulberry32(8383);
      for (let i = 0; i < 26; i++) {
        x.strokeStyle = rnd() < 0.5 ? 'rgba(60,32,12,0.35)' : 'rgba(190,130,70,0.22)';
        x.lineWidth = 1 + rnd() * 3;
        x.beginPath(); x.moveTo(0, rnd() * H);
        x.bezierCurveTo(W * 0.3, rnd() * H, W * 0.6, rnd() * H, W, rnd() * H); x.stroke();
      }
      for (let i = 0; i < 800; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(40,20,8,0.16)' : 'rgba(220,160,95,0.12)'; x.fillRect(rnd() * W, rnd() * H, 1.5, 2.5); }
    });
  }

  function makeAshTexture() {
    return makeCanvasTex(128, 128, function (x, W, H) {
      x.fillStyle = '#b9b5ac'; x.fillRect(0, 0, W, H);
      const rnd = T.mulberry32(8484);
      for (let i = 0; i < 1300; i++) {
        x.fillStyle = rnd() < 0.45 ? 'rgba(60,58,55,0.38)' : (rnd() < 0.5 ? 'rgba(245,242,235,0.5)' : 'rgba(130,125,118,0.4)');
        const r = 1 + rnd() * 4; x.beginPath(); x.arc(rnd() * W, rnd() * H, r, 0, PI * 2); x.fill();
      }
    });
  }

  function makeSmokeTexture() {
    const c = T.cv(128, 128), x = c.getContext('2d'), rnd = T.mulberry32(9911);
    for (let i = 0; i < 7; i++) {
      const px = 64 + (rnd() - 0.5) * 28, py = 64 + (rnd() - 0.5) * 28, r = 26 + rnd() * 22;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(255,255,255,0.34)'); g.addColorStop(0.5, 'rgba(255,255,255,0.13)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }

  /* ---------------------------------------------------------------------
     CONSTRUCTOR PRINCIPAL
     --------------------------------------------------------------------- */
  function build(root, opts) {
    opts = opts || {};
    const G = new THREE.Group();
    G.name = 'invitado';
    G.position.set(opts.x === undefined ? 1.72 : opts.x, 0, opts.z === undefined ? -2.42 : opts.z);
    G.rotation.y = opts.yaw === undefined ? -0.30 : opts.yaw;
    root.add(G);

    const loader = new THREE.TextureLoader();
    let pending = 0;
    function onAssetReady() { pending--; if (pending <= 0 && typeof opts.onReady === 'function') opts.onReady(); }
    // Rostro (recorte real del vídeo, con canal alfa para fundir bordes)
    let faceTex;
    if (window.PERSON_ASSETS && window.PERSON_ASSETS.face) {
      pending = 2;
      faceTex = loader.load(window.PERSON_ASSETS.face, onAssetReady, undefined, onAssetReady);
      faceTex.encoding = THREE.sRGBEncoding; faceTex.anisotropy = 8;
    } else { pending = 0; faceTex = new THREE.CanvasTexture(T.cv(4, 4)); }

    /* ---------- MATERIALES ---------- */
    function std(o) { return new THREE.MeshStandardMaterial(o); }
    function basic(o) { return new THREE.MeshBasicMaterial(o); }
    const DS = THREE.DoubleSide;

    const skinMat = std({ color: 0x9d6749, roughness: 0.58, metalness: 0.0, emissive: 0x200d07, emissiveIntensity: 0.09 });
    const skinShade = std({ color: 0x7c513a, roughness: 0.64, metalness: 0.0, emissive: 0x170a06, emissiveIntensity: 0.08 });
    const suitMat = std({ color: 0x1f3c83, roughness: 0.6, metalness: 0.04, envMapIntensity: 0.4, emissive: 0x040918, emissiveIntensity: 0.35 });
    const suitLapel = std({ color: 0x27499a, roughness: 0.48, metalness: 0.05, side: DS, envMapIntensity: 0.45, emissive: 0x050b1e, emissiveIntensity: 0.35 });
    const suitDark = std({ color: 0x152c64, roughness: 0.66, metalness: 0.02, emissive: 0x030712, emissiveIntensity: 0.3 });
    const suitCrease = std({ color: 0x3256a8, roughness: 0.5, metalness: 0.03, emissive: 0x050b1e, emissiveIntensity: 0.3 });
    const shirtMat = std({ color: 0xf0efe9, roughness: 0.52, metalness: 0.0, side: DS, emissive: 0x1a1a18, emissiveIntensity: 0.22 });
    const cuffMat = std({ color: 0xf7f6f1, roughness: 0.46, metalness: 0.0, emissive: 0x1a1a18, emissiveIntensity: 0.22 });
    const tieTex = makeTieTexture();
    const tieMat = std({ map: tieTex, roughness: 0.34, metalness: 0.06, side: DS, envMapIntensity: 0.5, emissive: 0x0d2622, emissiveIntensity: 0.35 });
    const tiePlain = std({ color: 0x6ed3c2, roughness: 0.32, metalness: 0.08, envMapIntensity: 0.5, emissive: 0x0d2622, emissiveIntensity: 0.3 });
    const pocketMat = std({ color: 0xf8f7f2, roughness: 0.5, side: DS, emissive: 0x1a1a18, emissiveIntensity: 0.22 });
    const hairTex = makeHairTexture();
    hairTex.wrapS = hairTex.wrapT = THREE.RepeatWrapping;
    const hairMat = std({ map: hairTex, color: 0xffffff, roughness: 0.6, metalness: 0.06, side: DS, envMapIntensity: 0.35 });
    const browMat = std({ color: 0x241811, roughness: 0.7 });
    const shoeMat = std({ color: 0x17120f, roughness: 0.24, metalness: 0.1, envMapIntensity: 0.6 });
    const shoeSole = std({ color: 0x090909, roughness: 0.72 });
    const silverMat = std({ color: 0xd7dae2, roughness: 0.2, metalness: 0.95, envMapIntensity: 0.9 });
    const silverDark = std({ color: 0x8d919b, roughness: 0.3, metalness: 0.9, envMapIntensity: 0.7 });
    const tealGem = std({ color: 0x2fb3aa, roughness: 0.12, metalness: 0.55, emissive: 0x0e4a48, emissiveIntensity: 0.55, envMapIntensity: 0.9 });
    const buttonMat = std({ color: 0x17284f, roughness: 0.32, metalness: 0.15, envMapIntensity: 0.4 });
    const cigarWrapTex = makeCigarTexture();
    const cigarMat = std({ map: cigarWrapTex, roughness: 0.78, metalness: 0.0 });
    const ashMat = std({ map: makeAshTexture(), roughness: 0.96, metalness: 0.0, emissive: 0x222222, emissiveIntensity: 0.12 });
    const emberMat = basic({ color: 0xff6b2b, toneMapped: false });
    const smokeTex = makeSmokeTexture();

    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex, transparent: true, alphaTest: 0.015, roughness: 0.62, metalness: 0.0,
      emissive: 0xffffff, emissiveMap: faceTex, emissiveIntensity: 0.17, side: DS, depthWrite: false
    });

    /* ---------- HELPERS DE MESH ---------- */
    function add(parent, geo, mat, cast, receive) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !!cast; mesh.receiveShadow = !!receive;
      parent.add(mesh); return mesh;
    }
    function addRounded(parent, w, h, d, r, mat, x, y, z, o) {
      o = o || {};
      const mesh = add(parent, roundedGeo(w, h, d, r, o.seg || 2), mat, o.cast, false);
      mesh.position.set(x, y, z); if (o.rx) mesh.rotation.x = o.rx; if (o.ry) mesh.rotation.y = o.ry; if (o.rz) mesh.rotation.z = o.rz;
      return mesh;
    }
    function addCyl(parent, rt, rb, h, mat, x, y, z, o) {
      o = o || {};
      const mesh = add(parent, new THREE.CylinderGeometry(rt, rb, h, o.seg || 18, 1, !!o.open), mat, o.cast, false);
      mesh.position.set(x, y, z); mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); return mesh;
    }
    function addSphere(parent, r, mat, x, y, z, o) {
      o = o || {};
      const mesh = add(parent, new THREE.SphereGeometry(r, o.ws || 20, o.hs || 14), mat, o.cast, false);
      mesh.position.set(x, y, z); mesh.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); return mesh;
    }
    function addTorus(parent, R, tube, mat, x, y, z, o) {
      o = o || {};
      const mesh = add(parent, new THREE.TorusGeometry(R, tube, o.rs || 8, o.ts || 22, o.arc || PI * 2), mat, o.cast, false);
      mesh.position.set(x, y, z); mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); return mesh;
    }
    function addBox(parent, w, h, d, mat, x, y, z, o) {
      o = o || {};
      const mesh = add(parent, new THREE.BoxGeometry(w, h, d), mat, o.cast, false);
      mesh.position.set(x, y, z); mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); return mesh;
    }

    /* =====================================================================
       PIERNAS, PANTALÓN Y ZAPATOS
       ===================================================================== */
    [-1, 1].forEach(function (sx) {
      const xc = sx * 0.102;
      // pernera del pantalón
      const secs = [
        { y: 0.098, rx: 0.058, rz: 0.070, x: xc, z: 0.010 },
        { y: 0.215, rx: 0.060, rz: 0.073, x: xc, z: 0.004 },
        { y: 0.36, rx: 0.064, rz: 0.078, x: xc, z: 0.000 },
        { y: 0.52, rx: 0.069, rz: 0.082, x: xc, z: -0.004 },
        { y: 0.70, rx: 0.080, rz: 0.096, x: xc, z: -0.006 },
        { y: 0.84, rx: 0.090, rz: 0.108, x: xc, z: -0.006 },
        { y: 0.93, rx: 0.092, rz: 0.110, x: xc, z: -0.006 }
      ];
      const leg = add(G, loftGeometry(secs, 22, true, true), suitMat, true, false);
      // raya del pantalón
      const crease = add(G, new THREE.BoxGeometry(0.0085, 0.72, 0.005), suitCrease, false, false);
      crease.position.set(xc, 0.47, 0.075);
      // puño del pantalón
      addCyl(G, 0.060, 0.060, 0.02, suitDark, xc, 0.107, 0.010, { seg: 22 });
      // zapato
      const shoe = new THREE.Group();
      shoe.position.set(xc, 0, 0.050); shoe.rotation.y = sx * 0.13; G.add(shoe);
      const sole = add(shoe, roundedGeo(0.108, 0.026, 0.305, 0.04, 3), shoeSole, true, false);
      sole.position.set(0, 0.015, 0.035);
      const heel = add(shoe, roundedGeo(0.098, 0.04, 0.085, 0.024, 2), shoeSole, false, false);
      heel.position.set(0, 0.020, -0.085);
      const upper = add(shoe, roundedGeo(0.098, 0.078, 0.235, 0.044, 3), shoeMat, true, false);
      upper.position.set(0, 0.060, 0.030);
      const toe = add(shoe, roundedGeo(0.100, 0.062, 0.115, 0.04, 3), shoeMat, true, false);
      toe.position.set(0, 0.050, 0.125);
      const heelCap = add(shoe, roundedGeo(0.094, 0.086, 0.10, 0.032, 2), shoeMat, true, false);
      heelCap.position.set(0, 0.068, -0.070);
      // cordones
      for (let i = 0; i < 4; i++) addBox(shoe, 0.060, 0.006, 0.007, shoeSole, 0, 0.100 - i * 0.008, 0.005 + i * 0.028, { rx: -0.2 });
      // brillo de puntera
      const shine = addSphere(shoe, 0.036, std({ color: 0x2a2522, roughness: 0.15, metalness: 0.3 }), 0, 0.064, 0.145, { sx: 0.85, sy: 0.35, sz: 1.0 });
      shine.castShadow = false;
    });
    // pelvis / unión oculta bajo la chaqueta
    add(G, loftGeometry([
      { y: 0.86, rx: 0.188, rz: 0.115, z: -0.004 },
      { y: 0.90, rx: 0.198, rz: 0.122, z: -0.004 },
      { y: 0.96, rx: 0.19, rz: 0.12, z: -0.004 }
    ], 24, true, true), suitMat, true, false);

    /* =====================================================================
       PARTE SUPERIOR (respiración): torso, chaqueta, camisa, corbata, brazos
       ===================================================================== */
    const upper = new THREE.Group();
    G.add(upper);

    const torsoProfile = [
      { y: 0.842, rx: 0.194, rz: 0.130, z: 0.000 },
      { y: 0.892, rx: 0.189, rz: 0.128, z: 0.000 },
      { y: 0.975, rx: 0.175, rz: 0.118, z: 0.002 },
      { y: 1.060, rx: 0.173, rz: 0.114, z: 0.004 },
      { y: 1.140, rx: 0.179, rz: 0.117, z: 0.004 },
      { y: 1.225, rx: 0.189, rz: 0.124, z: 0.004 },
      { y: 1.310, rx: 0.198, rz: 0.130, z: 0.002 },
      { y: 1.380, rx: 0.204, rz: 0.133, z: 0.000 },
      { y: 1.435, rx: 0.200, rz: 0.124, z: -0.002 },
      { y: 1.472, rx: 0.160, rz: 0.103, z: -0.004 },
      { y: 1.500, rx: 0.080, rz: 0.078, z: -0.006 }
    ];
    const TORSO_SECS = torsoProfile;
    function profAt(y) {
      const P = TORSO_SECS;
      if (y <= P[0].y) return P[0];
      if (y >= P[P.length - 1].y) return P[P.length - 1];
      for (let i = 0; i < P.length - 1; i++) {
        if (y >= P[i].y && y <= P[i + 1].y) {
          const t = (y - P[i].y) / (P[i + 1].y - P[i].y);
          return { y: y, rx: lerp(P[i].rx, P[i + 1].rx, t), rz: lerp(P[i].rz, P[i + 1].rz, t), z: lerp(P[i].z, P[i + 1].z, t) };
        }
      }
      return P[0];
    }
    function surfZ(x, y) {
      const p = profAt(y);
      const q = clamp(1 - (x / p.rx) * (x / p.rx), 0.02, 1);
      return p.z + p.rz * Math.sqrt(q);
    }
    function surf(x, y, lift) {
      const z = surfZ(x, y) + (lift || 0);
      return [x, y, z];
    }

    // Chaqueta (cuerpo)
    const torso = add(upper, loftGeometry(torsoProfile.map(function (s) { return { y: s.y, rx: s.rx, rz: s.rz, x: 0, z: s.z }; }), 36, true, true), suitMat, true, false);

    // Costuras laterales / pinzas (líneas oscuras muy finas)
    [-1, 1].forEach(function (sx) {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const y = lerp(0.86, 1.41, i / 14);
        const p = profAt(y);
        const x = sx * p.rx * 0.56;
        pts.push(new THREE.Vector3(x, y, p.z + p.rz * Math.sqrt(Math.max(0.02, 1 - 0.56 * 0.56)) + 0.0015));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0022, 5, false);
      add(upper, geo, suitDark, false, false);
    });

    // Camisa (panel en V)
    function shirtHalfWidth(y) {
      const t = clamp((1.505 - y) / (1.505 - 1.135), 0, 1);
      return lerp(0.060, 0.012, Math.pow(t, 0.92));
    }
    const shirtV = add(upper, patchGeometry(6, 18, function (u, v) {
      const y = lerp(1.505, 1.132, v);
      const hw = shirtHalfWidth(y);
      const x = (u - 0.5) * 2 * hw;
      return [x, y, surfZ(x, y) + 0.005];
    }), shirtMat, false, false);
    // Pliegue central de la camisa
    addBox(upper, 0.004, 0.34, 0.003, std({ color: 0xd8d7d1, roughness: 0.55 }), 0, 1.3, 0.14, {}).visible = false;

    // Corbata (hoja con puntitos)
    const tie = add(upper, patchGeometry(6, 26, function (u, v) {
      const y = lerp(1.447, 1.083, v);
      let hw;
      if (v < 0.6) hw = lerp(0.020, 0.0345, v / 0.6);
      else hw = lerp(0.0345, 0.001, Math.pow((v - 0.6) / 0.4, 0.9));
      const x = (u - 0.5) * 2 * hw;
      return [x, y, surfZ(x, y) + 0.0105 + Math.sin(v * PI) * 0.002];
    }), tieMat, false, false);
    // Nudo de la corbata
    const knot = addRounded(upper, 0.039, 0.038, 0.028, 0.010, tiePlain, 0, 1.458, surfZ(0, 1.458) + 0.020, { rx: 0.14, seg: 3 });
    addBox(upper, 0.004, 0.020, 0.004, std({ color: 0x55b3a4, roughness: 0.4 }), 0.009, 1.456, surfZ(0, 1.456) + 0.0345, { rx: 0.14 });

    // Solapas (método del polígono sobre la superficie del pecho)
    function lapelPoints(sx) {
      return [
        [sx * 0.068, 1.503], [sx * 0.114, 1.460], [sx * 0.140, 1.400], [sx * 0.110, 1.386],
        [sx * 0.128, 1.338], [sx * 0.090, 1.262], [sx * 0.045, 1.150], [sx * 0.018, 1.168],
        [sx * 0.029, 1.262], [sx * 0.045, 1.360], [sx * 0.058, 1.452]
      ];
    }
    [-1, 1].forEach(function (sx) {
      const pts = lapelPoints(sx);
      const geo = shapeOnSurface(pts, function (x, y, lz) {
        return [x, y, surfZ(x, y) + 0.011 + lz];
      });
      add(upper, geo, suitLapel, false, false);
    });

    // Línea de abrochado y botones
    const closurePts = [];
    for (let i = 0; i <= 10; i++) { const y = lerp(0.85, 1.15, i / 10); closurePts.push([-0.003, y, surfZ(0, y) + 0.007]); }
    const closure = add(upper, patchGeometry(1, 10, function (u, v) {
      const y = lerp(1.152, 0.848, v);
      const x = (u - 0.5) * 0.007 - 0.002;
      return [x, y, surfZ(x, y) + 0.007];
    }), suitDark, false, false);
    // Faldón de la chaqueta: abertura inferior
    add(upper, patchGeometry(1, 4, function (u, v) {
      const y = lerp(0.845, 0.94, v);
      const x = (u - 0.5) * 0.012 + 0.002;
      return [x, y, surfZ(x, y) + 0.006];
    }), suitDark, false, false);
    // Botones
    [1.112, 0.972].forEach(function (by) {
      const btn = addCyl(upper, 0.017, 0.017, 0.008, buttonMat, 0.004, by, surfZ(0.004, by) + 0.011, { rx: PI / 2, seg: 22, cast: false });
      addTorus(upper, 0.010, 0.0018, std({ color: 0x0d1833, roughness: 0.4 }), 0.004, by, surfZ(0.004, by) + 0.0158, { rs: 5, ts: 16 });
      const b2 = addCyl(upper, 0.004, 0.004, 0.009, suitDark, 0.004 - 0.006, by, surfZ(0.004, by) + 0.0115, { rx: PI / 2, seg: 8 });
    });

    // Bolsillos de la chaqueta (solapas)
    [-1, 1].forEach(function (sx) {
      const px = sx * 0.132, py = 0.955;
      const geo = shapeOnSurface([[px - 0.058, py - 0.017], [px + 0.058, py - 0.017], [px + 0.054, py + 0.018], [px - 0.054, py + 0.018]], function (x, y, lz) {
        return [x, y, surfZ(x, y) + 0.006 + lz];
      });
      add(upper, geo, suitLapel, false, false);
      // línea de abertura
      const line = add(upper, patchGeometry(1, 2, function (u, v) {
        const yy = py + 0.019;
        const xx = lerp(px - 0.054, px + 0.054, u);
        return [xx, yy + (v - 0.5) * 0.004, surfZ(xx, yy) + 0.0135];
      }), suitDark, false, false);
    });

    // Bolsillo del pecho (lado izquierdo de él = +x) y pañuelo blanco
    const bpX = 0.136, bpY = 1.338;
    const breastWelt = add(upper, patchGeometry(1, 1, function (u, v) {
      const x = bpX + (u - 0.5) * 0.086;
      const y = bpY + (v - 0.5) * 0.013;
      return [x, y, surfZ(x, y) + 0.008];
    }), suitDark, false, false);
    // pañuelo: dos pliegues sobrios asomando
    const hankyPts = [[-0.023, 0], [-0.018, 0.021], [-0.005, 0.012], [0.004, 0.026], [0.015, 0.011], [0.021, 0.019], [0.024, 0]];
    const hankyGeo = shapeOnSurface(hankyPts.map(function (p) { return [bpX + p[0], bpY + 0.004 + p[1]]; }), function (x, y, lz) {
      return [x, y, surfZ(x, y) + 0.012 + lz];
    });
    add(upper, hankyGeo, pocketMat, false, false);

    // Pin / cinta turquesa en la solapa izquierda (+x)
    (function () {
      const px = 0.096, py = 1.392, pz = surfZ(px, py) + 0.018;
      addBox(upper, 0.008, 0.036, 0.004, tealGem, px - 0.004, py, pz, { rz: 0.32 });
      addBox(upper, 0.008, 0.036, 0.004, tealGem, px + 0.004, py, pz, { rz: -0.32 });
      addCyl(upper, 0.0045, 0.0045, 0.006, silverMat, px, py + 0.006, pz + 0.003, { rx: PI / 2, seg: 10 });
    })();

    // Cuello de la camisa: banda abierta por delante + puntas que enmarcan el nudo
    (function () {
      const band = add(upper, new THREE.CylinderGeometry(0.055, 0.060, 0.034, 28, 1, true, 0.46, PI * 2 - 0.92), cuffMat, false, false);
      band.position.set(0, 1.534, -0.003);
      function wing(sx) {
        const A = [sx * 0.050, 1.537, 0.018];
        const B = [sx * 0.008, 1.512, 0.078];
        const C = [sx * 0.031, 1.452, surfZ(sx * 0.031, 1.452) + 0.019];
        const D = [sx * 0.075, 1.496, surfZ(sx * 0.075, 1.496) + 0.014];
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([].concat(A, B, C, A, C, D), 3));
        geo.computeVertexNormals();
        return geo;
      }
      [-1, 1].forEach(function (sx) { add(upper, wing(sx), cuffMat, false, false); });
    })();

    // Cuello / nuca de piel
    addCyl(upper, 0.047, 0.054, 0.16, skinMat, 0, 1.575, -0.004, { seg: 22, cast: true });
    // manzana
    addSphere(upper, 0.016, skinMat, 0, 1.586, 0.049, { sy: 1.1, sz: 0.6 });

    /* =====================================================================
       BRAZOS
       ===================================================================== */
    // --- Brazo derecho (el suyo; x negativa) levantado sosteniendo el puro ---
    (function () {
      const S = new THREE.Vector3(-0.194, 1.425, 0.0);
      const E = new THREE.Vector3(-0.300, 1.140, 0.035);
      const SleeveEnd = new THREE.Vector3(-0.172, 1.222, 0.206);
      // hombro
      addSphere(upper, 0.060, suitMat, S.x + 0.004, S.y + 0.004, 0.0, { sx: 1.0, sy: 0.96, sz: 1.10, cast: true });
      // manga
      const sleeveGeo = sweepGeometry([
        S.clone(), new THREE.Vector3(-0.248, 1.30, -0.002), new THREE.Vector3(-0.286, 1.232, 0.014), E.clone(),
        new THREE.Vector3(-0.274, 1.170, 0.086), new THREE.Vector3(-0.220, 1.183, 0.160), SleeveEnd.clone()
      ], [0.067, 0.063, 0.058, 0.054, 0.050, 0.047, 0.043], 16, true);
      add(upper, sleeveGeo, suitMat, true, false);
      // pliegue del codo
      addTorus(upper, 0.053, 0.005, suitDark, -0.282, 1.168, 0.064, { rx: 1.2, ry: 0.4, rz: 0.5, arc: PI * 1.15 });
      // puño blanco (vuelto)
      const dir = new THREE.Vector3(-0.106, 1.258, 0.267).sub(SleeveEnd).normalize();
      const c1 = SleeveEnd.clone().addScaledVector(dir, 0.014);
      const c2 = SleeveEnd.clone().addScaledVector(dir, 0.046);
      const c3 = SleeveEnd.clone().addScaledVector(dir, 0.080);
      add(upper, sweepGeometry([c1, c2, c3], [0.0435, 0.0428, 0.041], 16, true), cuffMat, true, false);
      // gemelo turquesa en el puño
      const cLinkPos = c2.clone().add(new THREE.Vector3(-0.034, -0.012, 0.026));
      addSphere(upper, 0.013, silverMat, cLinkPos.x, cLinkPos.y, cLinkPos.z, { sx: 0.55, sy: 1.0, sz: 1.0, ry: -0.35 });
      addSphere(upper, 0.0105, tealGem, cLinkPos.x - 0.005, cLinkPos.y, cLinkPos.z + 0.004, { sx: 0.5, sy: 0.95, sz: 0.95, ry: -0.35 });

      // --- Mano derecha ---
      const hand = new THREE.Group();
      hand.position.set(-0.106, 1.258, 0.267);
      hand.rotation.set(-0.22, 0.25, -0.16);
      upper.add(hand);
      // palma
      addSphere(hand, 1, skinMat, 0, 0, 0, { sx: 0.040, sy: 0.047, sz: 0.022, cast: true });
      addSphere(hand, 1, skinMat, 0.0, -0.018, 0.006, { sx: 0.035, sy: 0.03, sz: 0.021 });
      // dedos (curvados)
      const fingers = [
        { pts: [[-0.014, 0.030, 0.000], [-0.018, 0.064, 0.004], [-0.019, 0.092, 0.016], [-0.014, 0.110, 0.034]], r: [0.0108, 0.0102, 0.0094, 0.0078] }, // índice
        { pts: [[0.006, 0.032, 0.000], [0.009, 0.066, 0.004], [0.011, 0.093, 0.018], [0.014, 0.102, 0.038]], r: [0.0112, 0.0106, 0.0096, 0.0080] }, // corazón
        { pts: [[0.024, 0.030, 0.000], [0.030, 0.060, 0.004], [0.035, 0.080, 0.020], [0.037, 0.084, 0.040]], r: [0.0105, 0.0098, 0.0090, 0.0074] }, // anular
        { pts: [[0.039, 0.024, 0.002], [0.047, 0.048, 0.007], [0.053, 0.064, 0.022], [0.055, 0.066, 0.040]], r: [0.0092, 0.0088, 0.0080, 0.0066] } // meñique
      ];
      fingers.forEach(function (f) {
        const pts = f.pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
        add(hand, sweepGeometry(pts, f.r, 9, true), skinMat, true, false);
      });
      // pulgar
      add(hand, sweepGeometry([
        new THREE.Vector3(-0.030, -0.024, 0.006), new THREE.Vector3(-0.051, 0.003, 0.022),
        new THREE.Vector3(-0.047, 0.040, 0.040), new THREE.Vector3(-0.026, 0.070, 0.050)
      ], [0.0145, 0.0135, 0.0118, 0.0092], 10, true), skinMat, true, false);
      // anillos de plata (índice y anular)
      addTorus(hand, 0.0112, 0.0034, silverMat, -0.0178, 0.060, 0.0035, { rx: PI / 2, rz: 0.16, rs: 8, ts: 20, cast: true });
      addTorus(hand, 0.0106, 0.0028, silverMat, 0.0315, 0.056, 0.0045, { rx: PI / 2, rz: -0.18, rs: 8, ts: 18 });
      addTorus(hand, 0.0112, 0.0022, silverDark, 0.0335, 0.064, 0.007, { rx: PI / 2, rz: -0.18, rs: 6, ts: 18 });
      // segundo anillo fino en el índice
      addTorus(hand, 0.0106, 0.0022, silverDark, -0.0185, 0.074, 0.0065, { rx: PI / 2, rz: 0.22, rs: 6, ts: 16 });

      // --- Puro ---
      const cigar = new THREE.Group();
      cigar.position.set(-0.024, 0.066, 0.050);
      cigar.rotation.set(0.10, 0.0, 0.15);
      hand.add(cigar);
      const wrap = add(cigar, new THREE.CylinderGeometry(0.0108, 0.0092, 0.112, 18, 1), cigarMat, true, false);
      wrap.position.y = 0.056;
      // anilla / banda plateada
      addTorus(cigar, 0.0110, 0.0022, silverMat, 0, 0.040, 0, { rx: PI / 2, rs: 6, ts: 18 });
      // brasa
      const ember = add(cigar, new THREE.CylinderGeometry(0.0104, 0.0108, 0.010, 16), emberMat, false, false);
      ember.position.y = 0.116;
      // ceniza
      const ash = add(cigar, new THREE.CylinderGeometry(0.0098, 0.0105, 0.036, 14, 1), ashMat, false, false);
      ash.position.y = 0.139;
      addSphere(cigar, 0.0102, ashMat, 0.002, 0.158, 0.002, { sy: 0.55, ws: 10, hs: 8 });
      addSphere(cigar, 0.0065, ashMat, -0.006, 0.160, 0.003, { ws: 8, hs: 6 });
      // punto de emisión del humo
      const smokeOrigin = new THREE.Object3D();
      smokeOrigin.position.set(0, 0.168, 0);
      cigar.add(smokeOrigin);
      personRefs.smokeOrigin = smokeOrigin;
      // halo de la brasa
      const emberGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), color: 0xff7a33, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
      emberGlow.position.set(0, 0.122, 0); emberGlow.scale.set(0.075, 0.075, 1);
      cigar.add(emberGlow);
      personRefs.emberGlow = emberGlow;
    })();

    // --- Brazo izquierdo (x positiva), relajado con la mano en el bolsillo ---
    (function () {
      const S = new THREE.Vector3(0.194, 1.425, 0.0);
      addSphere(upper, 0.060, suitMat, S.x - 0.004, S.y + 0.004, 0.0, { sx: 1.0, sy: 0.96, sz: 1.10, cast: true });
      const sleeveGeo = sweepGeometry([
        S.clone(), new THREE.Vector3(0.252, 1.30, 0.006), new THREE.Vector3(0.272, 1.18, 0.024),
        new THREE.Vector3(0.260, 1.09, 0.056), new THREE.Vector3(0.226, 1.005, 0.094), new THREE.Vector3(0.196, 0.966, 0.120)
      ], [0.067, 0.062, 0.056, 0.051, 0.047, 0.043], 16, true);
      add(upper, sleeveGeo, suitMat, true, false);
      // puño blanco asomando hacia el bolsillo
      add(upper, sweepGeometry([
        new THREE.Vector3(0.203, 0.974, 0.112), new THREE.Vector3(0.193, 0.944, 0.130), new THREE.Vector3(0.180, 0.915, 0.144)
      ], [0.0415, 0.040, 0.038], 16, true), cuffMat, true, false);
      // gemelo
      const cp = new THREE.Vector3(0.230, 0.949, 0.124);
      addSphere(upper, 0.013, silverMat, cp.x, cp.y, cp.z, { sx: 0.55, sz: 1.0, sy: 1.0, ry: 0.5 });
      addSphere(upper, 0.0105, tealGem, cp.x - 0.004, cp.y, cp.z + 0.005, { sx: 0.5, sz: 0.95, sy: 0.95, ry: 0.5 });
      // mano asomando en el bolsillo
      addSphere(upper, 1, skinMat, 0.175, 0.908, 0.148, { sx: 0.028, sy: 0.033, sz: 0.021, ry: 0.3 });
      // abertura del bolsillo
      addBox(upper, 0.092, 0.016, 0.012, suitDark, 0.132, 0.946, 0.126, { rz: -0.06 });
      addBox(upper, 0.096, 0.028, 0.03, suitLapel, 0.128, 0.929, 0.124, { rz: -0.06 });
    })();

    /* =====================================================================
       CABEZA
       ===================================================================== */
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.60, -0.002);
    upper.add(headPivot);
    const headC = new THREE.Group();
    headC.position.set(0, 0.112, 0.016);
    headC.scale.setScalar(1.12);
    headPivot.add(headC);

    // Cráneo base (piel) ligeramente más pequeño que la máscara
    (function () {
      const geo = new THREE.SphereGeometry(1, 40, 30);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const jaw = 1 - 0.20 * smoothstep(0.05, -0.95, y);
        x *= jaw;
        // parte posterior más plana
        if (z < -0.2) z *= 0.94;
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      const skull = add(headC, geo, skinMat, true, false);
      skull.position.set(0, -0.003, -0.026);
      skull.scale.set(0.066, 0.116, 0.088);
    })();

    // Orejas 3D
    [-1, 1].forEach(function (sx) {
      addSphere(headC, 1, skinMat, sx * 0.0705, -0.008, -0.015, { sx: 0.0120, sy: 0.0325, sz: 0.0210, ry: sx * 0.33, rz: sx * -0.10, cast: true });
      addSphere(headC, 1, skinShade, sx * 0.0745, -0.004, -0.007, { sx: 0.0068, sy: 0.0205, sz: 0.0112, ry: sx * 0.33 });
      addSphere(headC, 1, skinMat, sx * 0.0675, -0.032, -0.009, { sx: 0.0090, sy: 0.0115, sz: 0.0115 });
    });

    // Máscara facial con la foto real (parche curvo; proporciones sin deformar)
    const FACE = {
      azHalf: 1.28, latTop: 0.96, latBottom: -1.10,
      Rx: 0.0705, Ry: 0.124, Rz: 0.103
    };
    function facePoint(u, v, extra) {
      const az = (u - 0.5) * 2 * FACE.azHalf;
      const lat = FACE.latTop + v * (FACE.latBottom - FACE.latTop);
      const cl = Math.cos(lat), sl = Math.sin(lat);
      let x = FACE.Rx * cl * Math.sin(az);
      let y = FACE.Ry * sl;
      let z = FACE.Rz * cl * Math.cos(az);
      // relieve 3D: nariz, labios, mentón, cuencas
      const du = u - 0.523;
      const noseTip = Math.exp(-(du * du) / (0.075 * 0.075)) * Math.exp(-Math.pow((v - 0.675) / 0.075, 2));
      const bridge = Math.exp(-(du * du) / (0.043 * 0.043)) * smoothstep(0.34, 0.46, v) * (1 - smoothstep(0.58, 0.70, v));
      const wings = Math.exp(-Math.pow((Math.abs(du) - 0.075) / 0.032, 2)) * Math.exp(-Math.pow((v - 0.685) / 0.035, 2));
      const lips = Math.exp(-(du * du) / (0.085 * 0.085)) * Math.exp(-Math.pow((v - 0.795) / 0.038, 2));
      const chin = Math.exp(-(du * du) / (0.11 * 0.11)) * Math.exp(-Math.pow((v - 0.925) / 0.06, 2));
      const eyeL = Math.exp(-Math.pow((u - 0.395) / 0.07, 2) - Math.pow((v - 0.455) / 0.045, 2));
      const eyeR = Math.exp(-Math.pow((u - 0.638) / 0.07, 2) - Math.pow((v - 0.45) / 0.045, 2));
      let bulge = 0.025 * noseTip + 0.011 * bridge + 0.008 * wings + 0.0045 * lips + 0.0065 * chin - 0.0035 * (eyeL + eyeR);
      bulge += (extra || 0);
      z += bulge;
      return [x, y, z];
    }
    const faceGeo = patchGeometry(46, 58, facePoint);
    const faceMesh = add(headC, faceGeo, faceMat, false, false);
    faceMesh.renderOrder = 2;

    // Ceja 3D muy sutil para dar sombra (refuerza las del texto)
    // (se omite para no tapar la textura; las cejas del vídeo son muy nítidas)

    // --- Pelo: casquete con degradado y volumen ---
    function hairBoundaryLat(a) {
      a = Math.abs(a);
      if (a < 0.82) return 0.43;
      if (a < 1.36) return lerp(0.43, 0.16, smoothstep(0.82, 1.36, a));
      if (a < 1.72) return lerp(0.16, 0.08, smoothstep(1.36, 1.72, a));
      if (a < 2.35) return lerp(0.08, -0.34, smoothstep(1.72, 2.35, a));
      return lerp(-0.34, -0.52, smoothstep(2.35, PI, a));
    }
    const HX = 0.0945, HY = 0.138, HZ = 0.108;
    (function () {
      const nu = 76, nv = 20, latTop = 1.535;
      const fn = function (u, v) {
        const az = (u - 0.5) * PI * 2;
        const b = hairBoundaryLat(az);
        const lat = lerp(b, latTop, v);
        const cl = Math.cos(lat), sl = Math.sin(lat);
        // grosor: pegado en el borde (degradado), más volumen arriba/atrás
        const volume = 0.20 * Math.pow(smoothstep(0, 0.58, v), 0.85) + 0.045 * Math.sin(v * PI);
        const lumps = (Math.sin(az * 7.0 + lat * 11.0) * 0.5 + Math.sin(az * 13.0 - lat * 7.0 + 1.3) * 0.3 + Math.sin(az * 3.0 + lat * 17.0 + 0.4) * 0.28) * 0.032 * smoothstep(0.05, 0.45, v);
        const vol = 1 + volume + lumps;
        const x = HX * cl * Math.sin(az) * vol;
        const y = HY * sl * vol;
        const z = HZ * cl * Math.cos(az) * vol - 0.004;
        return [x, y, z];
      };
      const shell = add(headC, patchGeometry(nu, nv, fn), hairMat, true, false);
      // segunda capa superior para dar cuerpo al tupé
      const fn2 = function (u, v) {
        const az = (u - 0.5) * PI * 2;
        const b = Math.max(hairBoundaryLat(az) + 0.34, 0.30);
        const lat = lerp(b, latTop - 0.03, v);
        const cl = Math.cos(lat), sl = Math.sin(lat);
        const wave = 1 + 0.22 + 0.055 * Math.sin(az * 9 + lat * 12) + 0.04 * Math.sin(az * 5 - lat * 17 + 0.8);
        const x = HX * cl * Math.sin(az) * wave;
        const y = HY * sl * wave + 0.005;
        const z = HZ * cl * Math.cos(az) * wave - 0.006;
        return [x, y, z];
      };
      add(headC, patchGeometry(60, 12, fn2), hairMat, true, false);
    })();

    // --- Flequillo: mechones gruesos peinados hacia delante ---
    (function () {
      const locks = [
        { az: -0.98, tip: 0.12, top: 0.80, w: 0.058, curve: -0.02 },
        { az: -0.79, tip: 0.225, top: 0.86, w: 0.084, curve: 0.04 },
        { az: -0.56, tip: 0.195, top: 0.84, w: 0.092, curve: -0.05 },
        { az: -0.32, tip: 0.275, top: 0.88, w: 0.090, curve: 0.03 },
        { az: -0.08, tip: 0.225, top: 0.86, w: 0.098, curve: -0.04 },
        { az: 0.17, tip: 0.295, top: 0.89, w: 0.090, curve: 0.05 },
        { az: 0.41, tip: 0.21, top: 0.86, w: 0.094, curve: -0.03 },
        { az: 0.64, tip: 0.265, top: 0.87, w: 0.088, curve: 0.04 },
        { az: 0.85, tip: 0.185, top: 0.82, w: 0.076, curve: 0.02 },
        { az: 0.99, tip: 0.10, top: 0.78, w: 0.054, curve: 0.03 }
      ];
      locks.forEach(function (L, idx) {
        const geo = patchGeometry(4, 10, function (u, v) {
          const sv = Math.pow(v, 0.9);
          const lat = lerp(L.top, L.tip, sv) + 0.018 * Math.sin(v * PI);
          let half = L.w * (1 - 0.84 * Math.pow(v, 1.7)) * (0.70 + 0.30 * Math.sin(v * PI * 0.9 + 0.25));
          half = Math.max(half, 0.005);
          const az = L.az + L.curve * v * v + (u - 0.5) * 2 * half;
          const cl = Math.cos(lat), sl = Math.sin(lat);
          const rr = 1.125 + 0.07 * Math.sin(v * PI) + 0.03 * v + (u - 0.5) * 0.015;
          const x = HX * cl * Math.sin(az) * rr;
          const y = HY * sl * rr + 0.004;
          const z = HZ * cl * Math.cos(az) * rr - 0.003 + 0.007 * Math.sin((u - 0.5) * PI) * (1 - v * 0.5);
          return [x, y, z];
        });
        const lockMat = hairMat;
        add(headC, geo, lockMat, true, false);
      });
      // patillas cortas junto a las orejas
      [-1, 1].forEach(function (sx) {
        const side = add(headC, roundedGeo(0.010, 0.046, 0.018, 0.005, 2), hairMat, false, false);
        side.position.set(sx * 0.071, 0.016, 0.004);
        side.rotation.set(0.12, sx * -0.18, sx * -0.10);
      });
      // un par de mechones sueltos sobre la frente
      const loose = [{ az: 0.05, tip: 0.30, top: 0.72, w: 0.036, curve: 0.05 }, { az: -0.42, tip: 0.29, top: 0.71, w: 0.032, curve: -0.04 }];
      loose.forEach(function (L) {
        const geo = patchGeometry(3, 8, function (u, v) {
          const lat = lerp(L.top, L.tip, v);
          const half = Math.max(0.004, L.w * (1 - 0.85 * Math.pow(v, 1.8)));
          const az = L.az + L.curve * v * v + (u - 0.5) * 2 * half;
          const cl = Math.cos(lat), sl = Math.sin(lat);
          const rr = 1.19 + 0.06 * Math.sin(v * PI) + 0.02 * v;
          return [HX * cl * Math.sin(az) * rr, HY * sl * rr + 0.004, HZ * cl * Math.cos(az) * rr - 0.002];
        });
        add(headC, geo, hairMat, false, false);
      });
    })();

    /* =====================================================================
       HUMO DEL PURO
       ===================================================================== */
    const smokeSprites = [];
    const smokeGroup = new THREE.Group();
    G.add(smokeGroup);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.SpriteMaterial({ map: smokeTex, color: 0xcdd1dc, transparent: true, opacity: 0, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.renderOrder = 4;
      smokeGroup.add(sp);
      smokeSprites.push({
        sprite: sp, mat: mat,
        life: Math.random(), speed: 1 / (2.7 + Math.random() * 1.6),
        offX: (Math.random() - 0.5) * 0.035, offZ: (Math.random() - 0.5) * 0.03,
        driftX: -(0.028 + Math.random() * 0.05), driftZ: 0.012 + Math.random() * 0.03,
        rise: 0.10 + Math.random() * 0.08, sway: 0.014 + Math.random() * 0.018, phase: Math.random() * 6.28,
        rot: Math.random() * 6.28, rotSpeed: (Math.random() - 0.5) * 0.7, size: 0.062 + Math.random() * 0.042
      });
    }

    const tmpV = new THREE.Vector3();

    /* =====================================================================
       ACTUALIZACIÓN / ANIMACIÓN
       ===================================================================== */
    function update(t, dt) {
      // respiración y balanceo casi imperceptibles
      upper.position.y = Math.sin(t * 1.22) * 0.0032;
      upper.rotation.x = Math.sin(t * 1.22 + 0.7) * 0.0042;
      upper.rotation.z = Math.sin(t * 0.61 + 0.4) * 0.003;
      // cabeza: mira alrededor con calma
      headPivot.rotation.y = -0.02 + Math.sin(t * 0.43) * 0.085 + Math.sin(t * 0.17 + 1.2) * 0.035;
      headPivot.rotation.x = 0.018 + Math.sin(t * 0.31 + 0.8) * 0.028;
      headPivot.rotation.z = Math.sin(t * 0.27 + 0.3) * 0.01;

      // brasa del puro
      G.updateMatrixWorld(true);
      if (personRefs.smokeOrigin) personRefs.smokeOrigin.getWorldPosition(tmpV);
      smokeGroup.worldToLocal(tmpV);
      const em = tmpV.clone();
      if (personRefs.emberGlow) {
        personRefs.emberGlow.material.opacity = 0.58 + Math.sin(t * 5.3) * 0.12 + Math.sin(t * 13.0) * 0.05;
        const s = 0.068 + Math.sin(t * 6.1) * 0.008;
        personRefs.emberGlow.scale.set(s, s, 1);
      }
      for (let i = 0; i < smokeSprites.length; i++) {
        const p = smokeSprites[i];
        p.life += dt * p.speed;
        if (p.life >= 1) {
          p.life -= 1;
          p.phase = Math.random() * 6.28;
          p.driftX = -(0.028 + Math.random() * 0.05);
          p.driftZ = 0.012 + Math.random() * 0.03;
        }
        const a = p.life;
        const age = a * 3.5;
        const x = em.x + p.offX + p.driftX * age + Math.sin(a * 6.0 + p.phase) * p.sway * (0.4 + a);
        const y = em.y + 0.01 + p.rise * age * (0.7 + 0.3 * a);
        const z = em.z + p.offZ + p.driftZ * age + Math.cos(a * 4.6 + p.phase * 1.3) * p.sway * 0.6;
        p.sprite.position.set(x, y, z);
        const fadeIn = smoothstep(0, 0.12, a), fadeOut = 1 - smoothstep(0.45, 1, a);
        p.mat.opacity = 0.34 * fadeIn * fadeOut;
        const sc = p.size * (0.5 + a * 2.5);
        p.sprite.scale.set(sc * 1.15, sc, 1);
        p.mat.rotation = p.rot + a * (0.8 + p.rotSpeed);
      }
    }

    return { group: G, update: update, height: 1.86 };
  }

  // referencias auxiliares compartidas durante la construcción
  const personRefs = {};

  window.RoomPerson = { build: build };
})();
