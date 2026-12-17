/* =========================================================================
   MI HABITACIÓN GAMER 3D — Construcción del mundo
   Habitación 8 x 7 m, con setup gamer, armario, cama, ventana a la calle...
   ========================================================================= */
(function () {
  'use strict';

  const T = window.GameTextures;
  const ROOM = { minX: -4, maxX: 4, minZ: -3.5, maxZ: 3.5, height: 3.0 };
  const PI = Math.PI;

  function build(scene, renderer) {
    const root = new THREE.Group();
    root.name = 'room';
    scene.add(root);

    const colliders = [];
    const mirrorMeshes = [];
    const shinyMats = [];
    const updaters = [];
    const flashMats = [];
    const glowTex = T.glow();
    const weaveTex = T.weave();
    const plasterTex = T.plaster();

    T.refine(renderer.capabilities.getMaxAnisotropy());

    /* ---------------------------------------------------------------------
       HELPERS
       --------------------------------------------------------------------- */
    function std(o) { return new THREE.MeshStandardMaterial(o); }
    function basic(o) { return new THREE.MeshBasicMaterial(o); }
    function emis(hex, intensity, roughness) {
      return new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: intensity, roughness: roughness === undefined ? 0.4 : roughness, metalness: 0.0 });
    }
    function addBox(parent, w, h, d, material, x, y, z, o) {
      o = o || {};
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = !!o.cast;
      mesh.receiveShadow = !!o.receive;
      parent.add(mesh);
      return mesh;
    }
    function addCyl(parent, rt, rb, h, material, x, y, z, o) {
      o = o || {};
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 24, 1, !!o.open), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = !!o.cast; mesh.receiveShadow = !!o.receive;
      parent.add(mesh);
      return mesh;
    }
    function addSphere(parent, r, material, x, y, z, o) {
      o = o || {};
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, o.ws || 20, o.hs || 14, o.phiStart || 0, o.phiLen || PI * 2, o.thetaStart || 0, o.thetaLen || PI), material);
      mesh.position.set(x, y, z);
      if (o.sx || o.sy || o.sz) mesh.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = !!o.cast; mesh.receiveShadow = !!o.receive;
      parent.add(mesh);
      return mesh;
    }
    function addPlane(parent, w, h, material, x, y, z, o) {
      o = o || {};
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
      mesh.castShadow = !!o.cast; mesh.receiveShadow = !!o.receive;
      parent.add(mesh);
      return mesh;
    }
    function addTorus(parent, r, tube, material, x, y, z, o) {
      o = o || {};
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, o.rs || 10, o.ts || 36, o.arc || PI * 2), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = !!o.cast; mesh.receiveShadow = !!o.receive;
      parent.add(mesh);
      return mesh;
    }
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
      r = Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002);
      const depth = Math.max(0.002, d - 2 * r);
      const shape = new THREE.Shape();
      shapeRoundRect(shape, -w / 2 + r, -h / 2 + r, w - 2 * r, h - 2 * r, r);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: seg || 2, curveSegments: seg || 3 });
      geo.translate(0, 0, -depth / 2);
      return geo;
    }
    function addRounded(parent, w, h, d, r, material, x, y, z, o) {
      o = o || {};
      const mesh = new THREE.Mesh(roundedGeo(w, h, d, r, o.seg || 2), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = !!o.cast; mesh.receiveShadow = !!o.receive;
      parent.add(mesh);
      return mesh;
    }
    function plateGeo(w, h, d, r) {
      r = Math.min(r, w / 2 - 0.002, h / 2 - 0.002);
      const shape = new THREE.Shape();
      shapeRoundRect(shape, -w / 2, -h / 2, w, h, r);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 5 });
      geo.translate(0, 0, -d / 2);
      return geo;
    }
    function addPlate(parent, w, h, d, r, material, x, y, z, o) {
      o = o || {};
      const mesh = new THREE.Mesh(plateGeo(w, h, d, r), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
      mesh.castShadow = !!o.cast; mesh.receiveShadow = !!o.receive;
      parent.add(mesh);
      return mesh;
    }
    function addPoster(tex, w, h, x, y, z, ry, frameMat) {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = ry || 0;
      root.add(g);
      const fw = 0.035, fd = 0.036;
      const fm = frameMat || M.matteBlack;
      addBox(g, w + fw * 2, fw, fd, fm, 0, h / 2 + fw / 2, fd / 2 - 0.008, {});
      addBox(g, w + fw * 2, fw, fd, fm, 0, -h / 2 - fw / 2, fd / 2 - 0.008, {});
      addBox(g, fw, h, fd, fm, -w / 2 - fw / 2, 0, fd / 2 - 0.008, {});
      addBox(g, fw, h, fd, fm, w / 2 + fw / 2, 0, fd / 2 - 0.008, {});
      const artMat = std({ map: tex, roughness: 0.52, metalness: 0.0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.13 });
      addPlane(g, w, h, artMat, 0, 0, fd / 2 - 0.0085, {});
      const sheen = new THREE.MeshBasicMaterial({ map: T.windowSheen(), transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false });
      addPlane(g, w, h, sheen, 0, 0, fd / 2 - 0.006, {});
      return g;
    }
    function addGlow(parent, hex, size, x, y, z, opacity, o) {
      o = o || {};
      // depthTest siempre activo: los halos del exterior no deben atravesar las paredes
      const m = new THREE.SpriteMaterial({ map: glowTex, color: hex, transparent: true, opacity: opacity === undefined ? 0.6 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true });
      const sp = new THREE.Sprite(m);
      sp.position.set(x, y, z);
      sp.scale.set(size * (o.sx || 1), size * (o.sy || 1), 1);
      parent.add(sp);
      return sp;
    }
    function addGlowPlane(parent, hex, w, h, x, y, z, rx, ry, opacity) {
      const m = new THREE.MeshBasicMaterial({ map: glowTex, color: hex, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      mesh.position.set(x, y, z); mesh.rotation.set(rx || 0, ry || 0, 0);
      parent.add(mesh);
      return mesh;
    }
    function tubeBetween(parent, p1, p2, radius, material, seg) {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, seg || 10), material);
      mesh.position.copy(p1).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      parent.add(mesh);
      return mesh;
    }
    function v(x, y, z) { return new THREE.Vector3(x, y, z); }
    function arcShape(r, cx, cy, shape) {
      // arco casi completo para curvas de lathe / perfiles
      shape.absarc(cx, cy, r, 0, PI * 2, false);
    }

    /* ---------------------------------------------------------------------
       MATERIALES
       --------------------------------------------------------------------- */
    const M = {};
    M.matteBlack = std({ color: 0x101116, roughness: 0.78, metalness: 0.15 });
    M.plasticBlack = std({ color: 0x15161c, roughness: 0.5, metalness: 0.08 });
    M.blackMetal = std({ color: 0x17191f, roughness: 0.32, metalness: 0.85, envMapIntensity: 0.55 });
    M.darkMetal = std({ color: 0x2b2e38, roughness: 0.42, metalness: 0.8, envMapIntensity: 0.5 });
    M.chrome = std({ color: 0xc9ced8, roughness: 0.16, metalness: 0.96, envMapIntensity: 0.9 });
    M.gold = std({ color: 0xc9995a, roughness: 0.28, metalness: 0.92, envMapIntensity: 0.8 });
    M.cream = std({ color: 0xd4ccbe, roughness: 0.88, metalness: 0.02 });
    M.plasticWhite = std({ color: 0xe9e6df, roughness: 0.45, metalness: 0.02 });
    M.woodWalnut = std({ map: T.woodWalnut(), roughness: 0.52, metalness: 0.05 });
    M.woodDark = std({ map: T.woodDark(), roughness: 0.56, metalness: 0.05 });
    M.woodOak = std({ map: T.woodOak(), roughness: 0.6, metalness: 0.04 });
    M.woodDoor = std({ map: T.woodDoor(), roughness: 0.48, metalness: 0.05 });
    M.woodLight = std({ map: T.woodLight(), roughness: 0.62, metalness: 0.03 });
    M.leather = std({ color: 0x101116, roughness: 0.46, metalness: 0.1 });
    M.leatherAccent = std({ color: 0x1e212c, roughness: 0.5, metalness: 0.08 });
    M.fabricNavy = std({ color: 0x20365f, roughness: 0.96, map: weaveTex });
    M.fabricNavyDark = std({ color: 0x142440, roughness: 0.96, map: weaveTex });
    M.fabricMid = std({ color: 0x30517f, roughness: 0.95, map: weaveTex });
    M.fabricWhite = std({ color: 0xd6d1c8, roughness: 0.96, map: weaveTex });
    M.fabricGrey = std({ color: 0x3f4454, roughness: 0.97, map: weaveTex });
    M.fabricGreyDark = std({ color: 0x2a2e3b, roughness: 0.97, map: weaveTex });
    M.fabricMustard = std({ color: 0xcf9542, roughness: 0.95, map: weaveTex });
    M.velvetHead = std({ color: 0x1b2d50, roughness: 0.93, map: weaveTex });
    M.hoodie = std({ color: 0x27505e, roughness: 0.96, map: weaveTex });
    M.hoodieDark = std({ color: 0x1a3540, roughness: 0.96, map: weaveTex });
    M.curtain = std({ color: 0x36578a, roughness: 0.97, map: weaveTex, side: THREE.DoubleSide });
    M.rug = std({ map: T.rug(), roughness: 0.98, metalness: 0.0 });
    M.plantGreen = std({ color: 0x3f8a55, roughness: 0.78, metalness: 0.02 });
    M.plantDark = std({ color: 0x2a6a42, roughness: 0.8 });
    M.soil = std({ color: 0x2a1d15, roughness: 0.98 });
    M.terracotta = std({ color: 0xb66a4c, roughness: 0.85 });
    M.ceramic = std({ color: 0xe3ded4, roughness: 0.35, metalness: 0.02 });
    M.basket = std({ color: 0xa98762, roughness: 0.93, map: weaveTex });
    M.paper = std({ color: 0xebe4d6, roughness: 0.85 });

    // Emisivos / RGB (MeshBasicMaterial con toneMapped:false para que el color neón no se lavado por ACES)
    M.cyan = basic({ color: 0x35e4ff, toneMapped: false });
    M.cyanSoft = basic({ color: 0x26b9d4, toneMapped: false });
    M.magenta = basic({ color: 0xff3fc4, toneMapped: false });
    M.magentaSoft = basic({ color: 0xd637ac, toneMapped: false });
    M.purple = basic({ color: 0x8a63ff, toneMapped: false });
    M.warm = basic({ color: 0xffcf8a, toneMapped: false });
    M.warmSoft = basic({ color: 0xe6ad68, toneMapped: false });
    M.red = basic({ color: 0xff4055, toneMapped: false });
    M.green = basic({ color: 0x42f58f, toneMapped: false });
    M.whiteGlow = basic({ color: 0xfff3df, toneMapped: false });
    M.amber = basic({ color: 0xffb14d, toneMapped: false });
    M.pinkCoral = std({ color: 0xd45f62, roughness: 0.75 });

    // Cristales
    M.glassCase = new THREE.MeshPhysicalMaterial({ color: 0xa9dcff, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 0.8 });
    M.glassFridge = new THREE.MeshPhysicalMaterial({ color: 0xa9dcff, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.15, depthWrite: false, envMapIntensity: 0.8 });
    shinyMats.push(M.blackMetal, M.darkMetal, M.chrome, M.gold, M.glassCase, M.glassFridge);

    const wallMatLeft = std({ color: 0x3c4967, map: plasterTex, roughness: 0.93 });
    const wallMatRight = std({ color: 0x36415c, map: plasterTex, roughness: 0.93 });
    const wallMatFront = std({ color: 0x3c4865, map: plasterTex, roughness: 0.93 });
    const wallMatBack = std({ color: 0x435274, map: plasterTex, roughness: 0.93 });
    const ceilingMat = std({ color: 0xc9c3b7, map: plasterTex, roughness: 0.95 });
    const ceilingDropMat = std({ color: 0xb6b0a4, map: plasterTex, roughness: 0.95 });
    const baseboardMat = std({ color: 0xd2ccc0, roughness: 0.6 });

    /* ---------------------------------------------------------------------
       SUELO, PAREDES, TECHO
       --------------------------------------------------------------------- */
    const floorMat = std({ map: T.floorWood(), roughness: 0.47, metalness: 0.04, envMapIntensity: 0.25 });
    floorMat.bumpMap = floorMat.map; floorMat.bumpScale = 0.018;
    addPlane(root, 8, 7, floorMat, 0, 0, 0, { rx: -PI / 2, receive: true });

    // Paredes (las caras interiores quedan en x=±4, z=±3.5)
    addBox(root, 0.2, 3.15, 7.4, wallMatLeft, -4.1, 1.55, 0, { receive: true });
    addBox(root, 0.2, 3.15, 7.4, wallMatRight, 4.1, 1.55, 0, { receive: true });
    addBox(root, 8.4, 3.15, 0.2, wallMatFront, 0, 1.55, 3.6, { receive: true });

    // Pared del fondo con hueco para la ventana
    const WX0 = -0.35, WX1 = 2.25, WY0 = 0.82, WY1 = 2.56;
    const BZ = -3.61;
    addBox(root, 3.8, 3.15, 0.22, wallMatBack, -2.25, 1.55, BZ, { receive: true });
    addBox(root, 1.9, 3.15, 0.22, wallMatBack, 3.2, 1.55, BZ, { receive: true });
    addBox(root, 2.6, WY0, 0.22, wallMatBack, 0.95, WY0 / 2, BZ, { receive: true });
    addBox(root, 2.6, 3.15 - WY1, 0.22, wallMatBack, 0.95, (3.15 + WY1) / 2, BZ, { receive: true });

    // Techo con bandeja perimetral
    addPlane(root, 8.4, 7.4, ceilingMat, 0, 3.10, 0, { rx: PI / 2 });
    addBox(root, 8.4, 0.20, 1.15, ceilingDropMat, 0, 3.0, -3.125, {});
    addBox(root, 8.4, 0.20, 1.15, ceilingDropMat, 0, 3.0, 3.125, {});
    addBox(root, 1.15, 0.20, 5.10, ceilingDropMat, -3.625, 3.0, 0, {});
    addBox(root, 1.15, 0.20, 5.10, ceilingDropMat, 3.625, 3.0, 0, {});
    // Luz LED perimetral de la bandeja
    const coveMat = basic({ color: 0x8f78ff, toneMapped: false });
    addBox(root, 0.03, 0.022, 5.06, coveMat, -3.035, 2.93, 0, {});
    addBox(root, 0.03, 0.022, 5.06, coveMat, 3.035, 2.93, 0, {});
    addBox(root, 6.1, 0.022, 0.03, coveMat, 0, 2.93, -2.535, {});
    addBox(root, 6.1, 0.022, 0.03, coveMat, 0, 2.93, 2.535, {});
    // Focos empotrados (decorativos)
    [-2.2, 0, 2.2].forEach(function (z) {
      [-3.62, 3.62].forEach(function (x) {
        addCyl(root, 0.062, 0.062, 0.016, M.blackMetal, x, 2.894, z, { seg: 20 });
        addCyl(root, 0.044, 0.044, 0.006, M.whiteGlow, x, 2.884, z, { seg: 20 });
      });
    });
    // Rejilla de ventilación y detector de humo
    addBox(root, 0.34, 0.014, 0.34, M.cream, 2.3, 3.085, 1.6, {});
    for (let i = 0; i < 5; i++) addBox(root, 0.28, 0.01, 0.018, M.matteBlack, 2.3, 3.076, 1.6 + (i - 2) * 0.055, {});
    addCyl(root, 0.055, 0.06, 0.028, M.plasticWhite, 2.3, 3.075, -1.1, { seg: 20 });
    addSphere(root, 0.012, M.red, 2.3, 3.058, -1.1, {});

    // Zócalos
    addBox(root, 0.03, 0.11, 7.0, baseboardMat, -3.985, 0.055, 0, { receive: true });
    addBox(root, 0.03, 0.11, 7.0, baseboardMat, 3.985, 0.055, 0, { receive: true });
    addBox(root, 8.0, 0.11, 0.03, baseboardMat, 0, 0.055, -3.485, { receive: true });
    addBox(root, 1.26, 0.11, 0.03, baseboardMat, -3.37, 0.055, 3.485, { receive: true });
    addBox(root, 5.74, 0.11, 0.03, baseboardMat, 1.13, 0.055, 3.485, { receive: true });

    /* ---------------------------------------------------------------------
       PARED IZQUIERDA: PANEL DE LISTONES DE MADERA (slat wall)
       --------------------------------------------------------------------- */
    const slatZ0 = -2.37, slatZ1 = 1.13, slatH = 1.72, slatYc = 1.72;
    addBox(root, 0.025, slatH, slatZ1 - slatZ0, std({ color: 0x0d0f16, roughness: 0.9 }), -3.985, slatYc, (slatZ0 + slatZ1) / 2, { receive: true });
    (function () {
      const count = 44;
      const geo = new THREE.BoxGeometry(0.035, slatH, 0.05);
      const mat = std({ map: T.woodWalnut(), roughness: 0.5, metalness: 0.06 });
      const inst = new THREE.InstancedMesh(geo, mat, count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        dummy.position.set(-3.955, slatYc, -2.34 + i * 0.08);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.castShadow = true; inst.receiveShadow = true;
      root.add(inst);
    })();
    // Tira LED superior del panel
    addBox(root, 0.018, 0.018, 3.44, M.magenta, -3.925, 2.555, -0.62, {});
    addGlowPlane(root, 0xff4fc8, 3.8, 0.5, -3.93, 2.56, -0.62, 0, PI / 2, 0.16);

    /* ---------------------------------------------------------------------
       VENTANA Y CORTINAS
       --------------------------------------------------------------------- */
    const frameMat = M.blackMetal;
    const wxMid = (WX0 + WX1) / 2, wyMid = (WY0 + WY1) / 2;
    const winW = WX1 - WX0, winH = WY1 - WY0;
    const fz = -3.56;
    addBox(root, winW, 0.06, 0.10, frameMat, wxMid, WY1 - 0.03, fz, { cast: false });
    addBox(root, winW, 0.06, 0.10, frameMat, wxMid, WY0 + 0.03, fz, { cast: false });
    addBox(root, 0.06, winH, 0.10, frameMat, WX0 + 0.03, wyMid, fz, { cast: false });
    addBox(root, 0.06, winH, 0.10, frameMat, WX1 - 0.03, wyMid, fz, { cast: false });
    const mullX = [WX0 + winW / 3, WX0 + winW * 2 / 3];
    mullX.forEach(function (mx) { addBox(root, 0.048, winH - 0.12, 0.085, frameMat, mx, wyMid, -3.578, {}); });
    addBox(root, winW - 0.12, 0.048, 0.085, frameMat, wxMid, WY0 + 1.30, -3.578, {});
    // Cristales
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.4 });
    const sheenTex = T.windowSheen();
    for (let i = 0; i < 3; i++) {
      const cx = WX0 + winW * (i + 0.5) / 3;
      addPlane(root, winW / 3 - 0.07, winH - 0.12, glassMat, cx, wyMid, -3.665, {});
      const sm = new THREE.MeshBasicMaterial({ map: sheenTex, transparent: true, opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false });
      addPlane(root, winW / 3 - 0.08, winH - 0.14, sm, cx, wyMid, -3.66, {});
    }
    shinyMats.push(glassMat);

    // Alféizar
    addBox(root, 2.95, 0.045, 0.30, std({ color: 0xd8d0c2, roughness: 0.42, metalness: 0.02 }), 0.95, WY0 - 0.005, -3.37, { cast: true, receive: true });
    // Persiana (recogida) y cajetín
    addRounded(root, 2.76, 0.10, 0.10, 0.03, M.plasticBlack, 0.95, 2.635, -3.315, { cast: true });
    addBox(root, 0.22, 0.014, 0.01, M.cyanSoft, 2.1, 2.635, -3.263, {});

    // Barra de cortina
    addCyl(root, 0.018, 0.018, 3.58, M.blackMetal, 0.95, 2.81, -3.23, { rz: PI / 2, seg: 12 });
    addSphere(root, 0.04, M.blackMetal, -0.86, 2.81, -3.23, {});
    addSphere(root, 0.04, M.blackMetal, 2.76, 2.81, -3.23, {});
    [0.05, 0.95, 1.9].forEach(function (bx) { addBox(root, 0.026, 0.026, 0.25, M.blackMetal, bx, 2.81, -3.37, {}); });

    function curtainGeometry(width, height, folds, amp, phase) {
      const geo = new THREE.PlaneGeometry(width, height, 64, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i), u = lx / width + 0.5;
        const env = 0.72 + 0.28 * Math.sin(u * PI);
        const z = (Math.sin(u * PI * 2 * folds + phase) * amp + Math.sin(u * PI * 2 * folds * 2.3 + phase * 2) * amp * 0.28) * env;
        pos.setZ(i, z);
        pos.setX(i, lx + Math.sin(u * PI * 2 * folds + phase + 1.1) * amp * 0.3);
      }
      geo.computeVertexNormals();
      return geo;
    }
    function addCurtain(cx, width) {
      const h = 2.74, cy = 0.06 + h / 2;
      const mesh = new THREE.Mesh(curtainGeometry(width, h, 2.6, 0.042, 0.4), M.curtain);
      mesh.position.set(cx, cy, -3.23);
      mesh.receiveShadow = true;
      root.add(mesh);
      // anillas
      for (let i = 0; i < 7; i++) {
        const rx = cx - width / 2 + 0.04 + i * (width - 0.08) / 6;
        addTorus(root, 0.028, 0.006, M.blackMetal, rx, 2.81, -3.23, { ry: PI / 2, rs: 6, ts: 18 });
      }
    }
    addCurtain(-0.58, 0.58);
    addCurtain(2.48, 0.58);

    // Objetos del alféizar
    (function () {
      const baseY = WY0 - 0.042;
      // Cactus
      const cx = 0.10, cz = -3.37;
      addCyl(root, 0.062, 0.046, 0.09, M.terracotta, cx, baseY + 0.045, cz, { seg: 20, cast: true });
      addCyl(root, 0.052, 0.052, 0.008, M.soil, cx, baseY + 0.09, cz, { seg: 20 });
      addCyl(root, 0.036, 0.038, 0.14, M.plantGreen, cx, baseY + 0.15, cz, { seg: 16, cast: true });
      addSphere(root, 0.036, M.plantGreen, cx, baseY + 0.22, cz, { sy: 0.8 });
      addCyl(root, 0.02, 0.02, 0.06, M.plantGreen, cx + 0.05, baseY + 0.17, cz - 0.01, { rz: -0.45, seg: 12 });
      addCyl(root, 0.018, 0.02, 0.055, M.plantGreen, cx + 0.077, baseY + 0.195, cz - 0.01, { seg: 12 });
      addSphere(root, 0.016, M.magentaSoft, cx, baseY + 0.252, cz, {});
      // Libros
      addBox(root, 0.26, 0.028, 0.19, std({ color: 0x274a5c, roughness: 0.8 }), 1.69, baseY + 0.014, -3.37, { ry: 0.12, cast: true });
      addBox(root, 0.23, 0.024, 0.17, std({ color: 0xd0c4ad, roughness: 0.85 }), 1.68, baseY + 0.04, -3.37, { ry: -0.08, cast: true });
      addBox(root, 0.18, 0.02, 0.14, std({ color: 0xb8554f, roughness: 0.8 }), 1.68, baseY + 0.062, -3.37, { ry: 0.05 });
      addBox(root, 0.002, 0.014, 0.10, M.paper, 1.69 + 0.113, baseY + 0.044, -3.365, { ry: -0.08 });
      // Mini astronauta
      const ax = 0.86, az = -3.39;
      addCyl(root, 0.034, 0.038, 0.012, M.plasticBlack, ax, baseY + 0.006, az, { seg: 18 });
      addRounded(root, 0.052, 0.07, 0.04, 0.014, M.plasticWhite, ax, baseY + 0.055, az, { cast: true });
      addSphere(root, 0.036, M.plasticWhite, ax, baseY + 0.113, az, {});
      addSphere(root, 0.027, std({ color: 0x25324d, roughness: 0.15, metalness: 0.6 }), ax, baseY + 0.113, az + 0.018, {});
      addRounded(root, 0.056, 0.06, 0.022, 0.008, std({ color: 0xcfd3dc, roughness: 0.7 }), ax, baseY + 0.063, az - 0.026, {});
      addRounded(root, 0.016, 0.05, 0.018, 0.006, M.plasticWhite, ax - 0.032, baseY + 0.05, az + 0.005, { rz: -0.3 });
      addRounded(root, 0.016, 0.05, 0.018, 0.006, M.plasticWhite, ax + 0.032, baseY + 0.05, az + 0.005, { rz: 0.3 });
      addBox(root, 0.01, 0.03, 0.004, M.cyanSoft, ax, baseY + 0.062, az + 0.022, {});
    })();

    /* ---------------------------------------------------------------------
       EXTERIOR: CIELO, CALLE, EDIFICIOS, COCHES, LLUVIA
       --------------------------------------------------------------------- */
    const outside = new THREE.Group();
    root.add(outside);
    const STREET_Y = -4.2;
    (function buildOutside() {
      const rnd = T.mulberry32(4242);
      // Cielo
      const skyC = T.cv(256, 512), sx = skyC.getContext('2d');
      const sg = sx.createLinearGradient(0, 0, 0, 512);
      sg.addColorStop(0, '#05081c'); sg.addColorStop(0.38, '#151a45'); sg.addColorStop(0.66, '#472763'); sg.addColorStop(0.84, '#9c3f72'); sg.addColorStop(1, '#e0766c');
      sx.fillStyle = sg; sx.fillRect(0, 0, 256, 512);
      // nubes estilizadas
      for (let i = 0; i < 14; i++) {
        const gy = 200 + rnd() * 200, gx = rnd() * 256, gw = 50 + rnd() * 100;
        const cg = sx.createRadialGradient(gx, gy, 0, gx, gy, gw);
        cg.addColorStop(0, rnd() < 0.5 ? 'rgba(20,14,52,0.5)' : 'rgba(255,130,140,0.16)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
        sx.save(); sx.translate(gx, gy); sx.scale(1, 0.24); sx.translate(-gx, -gy); sx.fillStyle = cg; sx.fillRect(gx - gw, gy - gw, gw * 2, gw * 2); sx.restore();
      }
      const skyTex = new THREE.CanvasTexture(skyC); skyTex.encoding = THREE.sRGBEncoding;
      addPlane(outside, 180, 80, basic({ map: skyTex, fog: false, toneMapped: false }), 0, 22, -78, {});
      // Estrellas
      const starPos = [];
      for (let i = 0; i < 260; i++) starPos.push(-70 + rnd() * 140, 6 + rnd() * 44, -74 + rnd() * 2);
      const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
      outside.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe9ff, size: 0.34, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })));
      // Luna
      addSphere(outside, 2.5, basic({ color: 0xffe9c2, toneMapped: false }), -16, 26, -73, { ws: 24, hs: 16 });
      addGlow(outside, 0xffd9a0, 17, -16, 26, -72.5, 0.35, { depthTest: false });
      // Resplandor urbano
      addGlow(outside, 0xff4fa0, 60, 4, 2, -50, 0.16, { depthTest: false, sy: 0.4 });
      addGlow(outside, 0x4de8ff, 45, -12, 0, -49, 0.10, { depthTest: false, sy: 0.4 });

      // Suelo de la calle
      addPlane(outside, 100, 10.5, basic({ color: 0x151821, toneMapped: false }), 0, STREET_Y, -10.1, { rx: -PI / 2 });
      // Aceras
      const walkTex = T.sidewalk();
      const walkMat = basic({ map: walkTex, color: 0xa4a8b8, toneMapped: false });
      addBox(outside, 100, 0.16, 1.5, walkMat, 0, STREET_Y + 0.08, -5.35, {});
      addBox(outside, 100, 0.16, 2.0, walkMat, 0, STREET_Y + 0.08, -15.25, {});
      // Bordillos
      addBox(outside, 100, 0.035, 0.14, basic({ color: 0x5b6070, toneMapped: false }), 0, STREET_Y + 0.165, -6.12, {});
      addBox(outside, 100, 0.035, 0.14, basic({ color: 0x5b6070, toneMapped: false }), 0, STREET_Y + 0.165, -14.25, {});
      // Marcas viales
      const whiteLine = basic({ color: 0xd8d4c4, toneMapped: false });
      const yellowLine = basic({ color: 0xe7b84a, toneMapped: false });
      for (let x = -48; x <= 48; x += 4.2) {
        addBox(outside, 2.0, 0.012, 0.11, yellowLine, x, STREET_Y + 0.012, -10.15, {});
      }
      for (let x = -48; x <= 48; x += 5.5) {
        addBox(outside, 2.4, 0.012, 0.09, whiteLine, x, STREET_Y + 0.012, -8.15, {});
        addBox(outside, 2.4, 0.012, 0.09, whiteLine, x + 1.2, STREET_Y + 0.012, -12.15, {});
      }
      addBox(outside, 100, 0.012, 0.09, whiteLine, 0, STREET_Y + 0.012, -6.4, {});
      addBox(outside, 100, 0.012, 0.09, whiteLine, 0, STREET_Y + 0.012, -13.95, {});
      // Paso de cebra
      for (let i = 0; i < 9; i++) addBox(outside, 0.46, 0.014, 7.2, whiteLine, 5.4 + i * 0.92, STREET_Y + 0.014, -10.2, {});

      // Edificios
      const buildings = [
        { x: -30.5, w: 13, h: 20, z: -20.2, d: 9, tex: T.facade(1101, { base: '#1a2036', cols: 7, rows: 9, lit: 0.42, shop: 'BAR', awning: '#8b3d5a' }) },
        { x: -19.5, w: 9.2, h: 15, z: -18.2, d: 8, tex: T.facade(1102, { base: '#1e2338', cols: 5, rows: 7, lit: 0.46, shop: 'CAFÉ', awning: '#2f6f6a' }) },
        { x: -11.3, w: 7.0, h: 22, z: -19.0, d: 8, tex: T.facade(1103, { base: '#181c31', cols: 4, rows: 9, lit: 0.48, shop: 'NEON', awning: '#b33d6c' }) },
        { x: -4.2, w: 7.2, h: 16.5, z: -17.6, d: 8, tex: T.facade(1104, { base: '#20253b', cols: 4, rows: 7, lit: 0.52, shop: 'RAMEN', awning: '#b5483e' }) },
        { x: 3.3, w: 6.8, h: 20.5, z: -18.6, d: 8, tex: T.facade(1105, { base: '#1b2035', cols: 4, rows: 8, lit: 0.50, shop: 'HOTEL', awning: '#4c3a8e' }) },
        { x: 10.6, w: 7.2, h: 15.5, z: -17.5, d: 8, tex: T.facade(1106, { base: '#23283c', cols: 4, rows: 7, lit: 0.46, shop: '24H', awning: '#3f7f8f' }) },
        { x: 18.5, w: 8.8, h: 23, z: -19.0, d: 9, tex: T.facade(1107, { base: '#191d33', cols: 5, rows: 9, lit: 0.44, shop: 'ARCADE', awning: '#a83c8b' }) },
        { x: 28.2, w: 10.2, h: 17.5, z: -18.2, d: 8, tex: T.facade(1108, { base: '#20253a', cols: 6, rows: 8, lit: 0.42, shop: 'PIZZA', awning: '#b84a3c' }) },
        { x: 40.0, w: 13, h: 21, z: -19.8, d: 9, tex: T.facade(1109, { base: '#181c31', cols: 7, rows: 9, lit: 0.40, shop: 'CLUB', awning: '#5a3aa8' }) }
      ];
      const bMat = basic({ color: 0x0d1120, toneMapped: false });
      buildings.forEach(function (b, idx) {
        const baseY = STREET_Y;
        const cy = baseY + b.h / 2;
        const backZ = b.z - b.d / 2;
        // cuerpo principal
        addBox(outside, b.w, b.h, b.d, bMat, b.x, cy, b.z, {});
        // fachada
        const frontZ = b.z + b.d / 2 + 0.02;
        addPlane(outside, b.w, b.h, basic({ map: b.tex, toneMapped: false }), b.x, cy, frontZ, {});
        // remate / cornisa
        addBox(outside, b.w + 0.3, 0.38, b.d + 0.3, basic({ color: 0x101423, toneMapped: false }), b.x, baseY + b.h + 0.19, b.z, {});
        // detalles de azotea
        if (idx % 2 === 0) {
          addBox(outside, 1.6, 0.9, 1.6, basic({ color: 0x161b2e, toneMapped: false }), b.x - b.w * 0.22, baseY + b.h + 0.8, b.z - 1.2, {});
          addCyl(outside, 0.09, 0.11, 2.2, basic({ color: 0x1a2034, toneMapped: false }), b.x + b.w * 0.25, baseY + b.h + 1.5, b.z - 1.5, { seg: 8 });
          addGlow(outside, 0xff3b4e, 1.2, b.x + b.w * 0.25, baseY + b.h + 2.65, b.z - 1.5, 0.9, { depthTest: false });
        }
        if (idx % 3 === 0) {
          // depósito de agua
          addCyl(outside, 0.9, 0.9, 1.7, basic({ color: 0x1b2033, toneMapped: false }), b.x - b.w * 0.15, baseY + b.h + 1.25, b.z - 1.6, { seg: 10 });
          addCyl(outside, 0.05, 0.05, 0.7, basic({ color: 0x141828, toneMapped: false }), b.x - b.w * 0.15, baseY + b.h + 0.75, b.z - 1.6, { seg: 6 });
        }
      });

      // Rótulos luminosos verticales y vallas
      function addOutsideSign(tex, w, h, x, y, z, glowHex, glowSize) {
        addPlane(outside, w, h, basic({ map: tex, toneMapped: false }), x, y, z, {});
        addBox(outside, w + 0.16, h + 0.16, 0.16, basic({ color: 0x0a0c16, toneMapped: false }), x, y, z - 0.085, {});
        addGlow(outside, glowHex, glowSize || 4.2, x, y, z + 0.35, 0.42, { depthTest: false, sx: 0.8, sy: 1.3 });
        // reflejo vertical en el asfalto
        addGlowPlane(outside, glowHex, w * 1.6, 6.5, x, STREET_Y + 0.02, -8.4, -PI / 2, 0, 0.14);
      }
      addOutsideSign(T.shopSign('HOTEL', '#ff4fc8', true), 1.15, 3.7, 6.08, 2.0, -12.55, 0xff4fc8, 4.6);
      addOutsideSign(T.shopSign('RAMEN', '#4de8ff', true), 0.82, 2.6, -1.20, 1.22, -12.85, 0x4de8ff, 3.6);
      addOutsideSign(T.shopSign('BAR', '#ffb14d', true), 0.82, 2.6, -7.12, 1.18, -12.8, 0xffb14d, 3.6);
      addOutsideSign(T.shopSign('24H', '#b78cff', true), 0.82, 2.4, -15.7, 1.25, -12.9, 0xb78cff, 3.4);
      addOutsideSign(T.shopSign('ARCADE', '#b78cff', true), 1.05, 3.3, 14.25, 1.7, -13.35, 0xa57bff, 4.2);
      addOutsideSign(T.shopSign('CLUB', '#ff5c7a', true), 0.9, 2.9, 35.6, 1.5, -14.0, 0xff5c7a, 4.0);
      // Valla publicitaria NOVA en la fachada central
      const bbX = 2.62, bbY = 2.42, bbZ = -14.25;
      addPlane(outside, 5.2, 2.6, basic({ map: T.billboard(), toneMapped: false }), bbX, bbY, bbZ, {});
      addBox(outside, 5.42, 2.82, 0.2, basic({ color: 0x080a12, toneMapped: false }), bbX, bbY, bbZ - 0.11, {});
      addBox(outside, 0.12, 3.3, 0.14, basic({ color: 0x151926, toneMapped: false }), 0.42, 0.55, bbZ - 0.2, {});
      addBox(outside, 0.12, 3.3, 0.14, basic({ color: 0x151926, toneMapped: false }), 4.82, 0.55, bbZ - 0.2, {});
      addBox(outside, 4.5, 0.1, 0.12, basic({ color: 0x151926, toneMapped: false }), bbX, 0.82, bbZ - 0.21, {});
      addBox(outside, 4.5, 0.1, 0.12, basic({ color: 0x151926, toneMapped: false }), bbX, 1.42, bbZ - 0.21, {});
      addGlow(outside, 0xff4fb0, 8.5, bbX, bbY, bbZ + 0.45, 0.12, { sx: 1.0, sy: 0.55 });
      addGlow(outside, 0x4de8ff, 5.5, bbX - 1.6, bbY, bbZ + 0.5, 0.08, { sx: 1.0, sy: 0.55 });

      // Farolas
      function lampPost(x, z, h, dir) {
        const base = STREET_Y + 0.16;
        addCyl(outside, 0.08, 0.11, 0.5, basic({ color: 0x1a1e2b, toneMapped: false }), x, base + 0.25, z, { seg: 8 });
        addCyl(outside, 0.055, 0.075, h, basic({ color: 0x1b2030, toneMapped: false }), x, base + h / 2, z, { seg: 8 });
        const armY = base + h - 0.1;
        tubeBetween(outside, v(x, armY, z), v(x, armY + 0.35, z + dir * 0.9), 0.045, basic({ color: 0x1b2030, toneMapped: false }), 8);
        const hx = x, hy = armY + 0.3, hz = z + dir * 0.95;
        addBox(outside, 0.55, 0.1, 0.22, basic({ color: 0x202536, toneMapped: false }), hx, hy, hz, {});
        addBox(outside, 0.42, 0.045, 0.16, basic({ color: 0xffe1a8, toneMapped: false }), hx, hy - 0.065, hz, {});
        addGlow(outside, 0xffc77a, 4.4, hx, hy - 0.12, hz, 0.65, { depthTest: false });
        addGlowPlane(outside, 0xffc77a, 4.6, 4.2, hx, STREET_Y + 0.018, hz, -PI / 2, 0, 0.15);
      }
      [-16, -8, 0, 8, 16, 24].forEach(function (x) { lampPost(x, -14.45, 4.9, 1); });
      [-12, -4, 4, 12, 20].forEach(function (x) { lampPost(x, -5.95, 4.6, -1); });

      // Cables entre farolas
      const wireMat = new THREE.LineBasicMaterial({ color: 0x090b14, transparent: true, opacity: 0.7 });
      for (let k = 0; k < 2; k++) {
        const pts = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24, x = -30 + t * 62, y = 0.25 - Math.sin(t * PI) * 1.15 + k * 0.22, z = -13.8 + k * 0.45;
          pts.push(v(x, y, z));
        }
        const lg = new THREE.BufferGeometry().setFromPoints(pts);
        outside.add(new THREE.Line(lg, wireMat));
      }

      // Coches animados
      const cars = [];
      const carColors = [0xd94b5b, 0x2f6fb5, 0xe4c14c, 0xe9edf2, 0x3a3e4a, 0x38a69a, 0x9a4fc4];
      function makeCar(laneZ, dir, speed, baseX, color, seed) {
        const g = new THREE.Group();
        const y0 = STREET_Y + 0.38;
        const bodyMat = basic({ color: color, toneMapped: false });
        addRounded(g, 4.1, 0.62, 1.78, 0.26, bodyMat, 0, y0, 0, { seg: 2 });
        addRounded(g, 2.15, 0.52, 1.55, 0.24, basic({ color: 0x0d1322, toneMapped: false }), -0.12, y0 + 0.5, 0, { seg: 2 });
        addBox(g, 1.9, 0.06, 1.42, basic({ color: color, toneMapped: false }), -0.12, y0 + 0.74, 0, {});
        // faros / pilotos
        const hx = dir > 0 ? 2.03 : -2.03;
        [-0.58, 0.58].forEach(function (dz) {
          addSphere(g, 0.13, basic({ color: dir > 0 ? 0xfff2cf : 0xff2e42, toneMapped: false }), hx, y0 + 0.06, dz, { ws: 8, hs: 6 });
          addGlow(g, dir > 0 ? 0xfff0c0 : 0xff3348, 1.3, hx + dir * 0.15, y0 + 0.06, dz, 0.8, { depthTest: false });
        });
        // ruedas
        [-1.25, 1.25].forEach(function (wx) {
          [-0.88, 0.88].forEach(function (wz) {
            addCyl(g, 0.34, 0.34, 0.22, basic({ color: 0x07080c, toneMapped: false }), wx, STREET_Y + 0.36, wz, { rx: PI / 2, seg: 12 });
          });
        });
        // luz sobre el asfalto
        addGlowPlane(g, dir > 0 ? 0xffe4ae : 0xff3b4e, 5.0, 2.4, hx + dir * 1.8, -0.355, 0, -PI / 2, 0, 0.2);
        g.position.set(baseX, 0, laneZ);
        if (dir < 0) g.rotation.y = PI;
        outside.add(g);
        cars.push({ group: g, dir: dir, speed: speed, z: laneZ });
      }
      const laneDefs = [
        { z: -7.25, dir: 1 }, { z: -9.05, dir: 1 }, { z: -11.25, dir: -1 }, { z: -13.05, dir: -1 }
      ];
      for (let i = 0; i < 8; i++) {
        const lane = laneDefs[i % 4];
        makeCar(lane.z + (rnd() - 0.5) * 0.25, lane.dir, 6.5 + rnd() * 5.0, -42 + i * 11 + rnd() * 4, carColors[i % carColors.length], i);
      }

      // Peatones diminutos
      const peds = [];
      const pedColors = [0xff6b6b, 0x4de8ff, 0xffd166, 0xb78cff, 0xf2f2f2, 0x58d68d];
      for (let i = 0; i < 9; i++) {
        const g = new THREE.Group();
        const col = basic({ color: pedColors[i % pedColors.length], toneMapped: false });
        addCyl(g, 0.15, 0.19, 0.72, col, 0, 0.62, 0, { seg: 7 });
        addSphere(g, 0.15, basic({ color: 0x2a2130, toneMapped: false }), 0, 1.12, 0, { ws: 8, hs: 6 });
        // paraguas ocasional
        if (i % 3 === 0) {
          addCyl(g, 0.02, 0.02, 0.9, basic({ color: 0x222634, toneMapped: false }), 0.13, 1.35, 0, { seg: 5 });
          const um = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.26, 10, 1, true), basic({ color: 0x4de8ff, side: THREE.DoubleSide, toneMapped: false }));
          um.position.set(0.13, 1.85, 0); g.add(um);
        }
        const far = i % 2 === 0;
        const pz = far ? -14.55 - rnd() * 0.8 : -5.45 - rnd() * 0.5;
        g.position.set(-22 + rnd() * 44, STREET_Y + 0.16, pz);
        outside.add(g);
        peds.push({ group: g, speed: (0.8 + rnd() * 0.9) * (i % 2 === 0 ? 1 : -1), phase: rnd() * 6.28 });
      }
      updaters.push(function (t, dt) {
        peds.forEach(function (p) {
          p.group.position.x += p.speed * dt;
          if (p.group.position.x > 36) p.group.position.x = -36;
          if (p.group.position.x < -36) p.group.position.x = 36;
          p.group.position.y = STREET_Y + 0.16 + Math.abs(Math.sin(t * 5 + p.phase)) * 0.035;
        });
        cars.forEach(function (c) {
          c.group.position.x += c.speed * c.dir * dt;
          if (c.dir > 0 && c.group.position.x > 50) c.group.position.x = -50;
          if (c.dir < 0 && c.group.position.x < -50) c.group.position.x = 50;
        });
      });

      // Lluvia (líneas aditivas)
      const RAIN_N = 520;
      const rainPos = new Float32Array(RAIN_N * 3);
      const rainSpeed = new Float32Array(RAIN_N);
      for (let i = 0; i < RAIN_N; i++) {
        rainPos[i * 3] = -24 + rnd() * 48;
        rainPos[i * 3 + 1] = -4 + rnd() * 19;
        rainPos[i * 3 + 2] = -25 + rnd() * 20.5;
        rainSpeed[i] = 9 + rnd() * 7;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
      const rainMat = new THREE.PointsMaterial({ map: T.rainDrop(), color: 0xb8d4ff, size: 0.42, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false });
      const rain = new THREE.Points(rainGeo, rainMat);
      outside.add(rain);
      updaters.push(function (t, dt) {
        const arr = rainGeo.attributes.position.array;
        for (let i = 0; i < RAIN_N; i++) {
          arr[i * 3 + 1] -= rainSpeed[i] * dt;
          arr[i * 3] -= 1.35 * dt;
          if (arr[i * 3 + 1] < STREET_Y) {
            arr[i * 3 + 1] = 13 + rnd() * 4;
            arr[i * 3] = -24 + rnd() * 48;
            arr[i * 3 + 2] = -25 + rnd() * 20.5;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      });
    })();

    /* ---------------------------------------------------------------------
       ZONA DE ESCRITORIO / SETUP GAMER
       --------------------------------------------------------------------- */
    const deskTopMat = M.woodWalnut;
    const DESK_Y = 0.79; // superficie útil
    (function buildDesk() {
      // Tablero
      addBox(root, 0.94, 0.05, 2.72, deskTopMat, -3.48, 0.765, -0.65, { cast: true, receive: true });
      addBox(root, 0.014, 0.06, 2.72, M.matteBlack, -3.006, 0.764, -0.65, { cast: false });
      // Perfil LED frontal
      addBox(root, 0.012, 0.014, 2.64, M.cyan, -2.995, 0.735, -0.65, {});
      // Patas metálicas
      [-1.93, 0.63].forEach(function (lz) {
        addBox(root, 0.05, 0.74, 0.05, M.blackMetal, -3.89, 0.37, lz, { cast: true });
        addBox(root, 0.05, 0.74, 0.05, M.blackMetal, -3.09, 0.37, lz, { cast: true });
        addBox(root, 0.84, 0.045, 0.05, M.blackMetal, -3.49, 0.0225, lz, { cast: true });
        addBox(root, 0.84, 0.04, 0.05, M.blackMetal, -3.49, 0.712, lz, {});
      });
      addBox(root, 0.035, 0.34, 2.48, M.matteBlack, -3.885, 0.56, -0.65, {});
      // Cajonera
      addBox(root, 0.62, 0.54, 0.40, M.matteBlack, -3.53, 0.35, 0.40, { cast: true, receive: true });
      for (let i = 0; i < 3; i++) {
        addBox(root, 0.02, 0.16, 0.37, M.woodDark, -3.211, 0.17 + i * 0.175, 0.40, {});
        addBox(root, 0.022, 0.018, 0.16, M.gold, -3.195, 0.225 + i * 0.175, 0.40, {});
      }
      // Tira LED bajo el escritorio
      addBox(root, 0.016, 0.016, 2.3, M.cyanSoft, -3.02, 0.70, -0.65, {});
      // Luz ambiental del escritorio
      addGlowPlane(root, 0x4de8ff, 2.9, 0.5, -3.02, 0.707, -0.65, PI / 2, 0, 0.10);

      // --- Monitores ---
      const screenUpdaters = [];
      function makeMonitor(w, h, pos, rotY) {
        const g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.y = rotY; root.add(g);
        addRounded(g, w + 0.036, h + 0.036, 0.034, 0.014, M.plasticBlack, 0, 0, 0, { seg: 2 });
        addBox(g, w + 0.02, 0.014, 0.012, M.darkMetal, 0, -h / 2 - 0.022, 0.004, {});
        const cw = 512, ch = Math.round(512 * h / w);
        const canvas = T.cv(cw, ch), ctx = canvas.getContext('2d');
        const tex = new THREE.CanvasTexture(canvas); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
        const mat = basic({ map: tex, toneMapped: false });
        addPlane(g, w, h, mat, 0, 0, 0.0185, {});
        return { canvas: canvas, ctx: ctx, tex: tex, w: cw, h: ch, group: g, on: true };
      }
      const monCenter = makeMonitor(0.78, 0.44, [-3.665, 1.25, -0.72], PI / 2);
      const monLeft = makeMonitor(0.64, 0.37, [-3.585, 1.25, -0.12], PI / 2 + 0.36);
      const monRight = makeMonitor(0.64, 0.37, [-3.585, 1.25, -1.32], PI / 2 - 0.36);
      // Brazos de monitor
      addBox(root, 0.05, 0.05, 0.62, M.blackMetal, -3.94, 0.83, -0.72, {});
      addCyl(root, 0.024, 0.024, 0.62, M.blackMetal, -3.93, 1.12, -0.72, { seg: 12 });
      tubeBetween(root, v(-3.93, 1.18, -0.72), v(-3.74, 1.25, -0.72), 0.028, M.blackMetal);
      tubeBetween(root, v(-3.93, 1.13, -0.72), v(-3.70, 1.25, -0.12), 0.026, M.blackMetal);
      tubeBetween(root, v(-3.93, 1.13, -0.72), v(-3.70, 1.25, -1.32), 0.026, M.blackMetal);
      // Halos en el panel de listones
      addGlowPlane(root, 0x4de8ff, 2.0, 1.2, -3.972, 1.28, -0.72, 0, PI / 2, 0.34);
      addGlowPlane(root, 0xff4fc8, 1.35, 0.95, -3.972, 1.25, -0.10, 0, PI / 2, 0.20);
      addGlowPlane(root, 0x8a6bff, 1.35, 0.95, -3.972, 1.25, -1.34, 0, PI / 2, 0.22);
      // Barras LED verticales detrás de los monitores (referencia)
      addBox(root, 0.02, 0.86, 0.02, M.purple, -3.938, 1.5, -1.86, {});
      addBox(root, 0.02, 0.72, 0.02, M.cyanSoft, -3.938, 1.46, 0.38, {});
      addGlow(root, 0x8a6bff, 0.42, -3.86, 1.5, -1.86, 0.24);
      addGlow(root, 0x4de8ff, 0.38, -3.86, 1.46, 0.38, 0.2);

      /* --- Dibujo animado de las pantallas --- */
      function drawMainScreen(t) {
        const c = monCenter.ctx, W = monCenter.w, H = monCenter.h;
        const hz = H * 0.53;
        // cielo
        const sky = c.createLinearGradient(0, 0, 0, hz);
        sky.addColorStop(0, '#0c0326'); sky.addColorStop(0.45, '#3b1165'); sky.addColorStop(0.82, '#c63586'); sky.addColorStop(1, '#ff8f6b');
        c.fillStyle = sky; c.fillRect(0, 0, W, hz);
        // estrellas
        for (let i = 0; i < 34; i++) {
          const sx = (i * 97 + 31) % W, sy = ((i * 53) % Math.floor(hz * 0.58));
          c.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.4 * Math.abs(Math.sin(t * 1.3 + i))) + ')';
          c.fillRect(sx, sy, 2, 2);
        }
        // sol
        const sunX = W * 0.5, sunY = hz - 8, sunR = 66;
        c.save(); c.beginPath(); c.arc(sunX, sunY, sunR, 0, PI * 2); c.clip();
        const sunG = c.createLinearGradient(0, sunY - sunR, 0, sunY + 20);
        sunG.addColorStop(0, '#fff08a'); sunG.addColorStop(0.55, '#ff6b7d'); sunG.addColorStop(1, '#a4158f');
        c.fillStyle = sunG; c.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR + 20);
        c.fillStyle = '#3b1165';
        for (let i = 0; i < 5; i++) c.fillRect(sunX - sunR, sunY - 38 + i * 12, sunR * 2, 3 + i * 1.2);
        c.restore();
        // montañas
        c.fillStyle = '#1b0b3c';
        c.beginPath(); c.moveTo(0, hz);
        c.lineTo(0, hz - 26); c.lineTo(42, hz - 50); c.lineTo(86, hz - 18); c.lineTo(140, hz - 58); c.lineTo(190, hz - 24); c.lineTo(248, hz - 46);
        c.lineTo(300, hz - 20); c.lineTo(360, hz - 54); c.lineTo(420, hz - 22); c.lineTo(470, hz - 42); c.lineTo(W, hz - 18); c.lineTo(W, hz);
        c.closePath(); c.fill();
        // suelo
        const ground = c.createLinearGradient(0, hz, 0, H);
        ground.addColorStop(0, '#1c0738'); ground.addColorStop(1, '#05020d');
        c.fillStyle = ground; c.fillRect(0, hz, W, H - hz);
        // rejilla en perspectiva
        c.save(); c.beginPath(); c.rect(0, hz, W, H - hz); c.clip();
        const speed = (t * 0.9) % 1;
        for (let i = -11; i <= 11; i++) {
          c.strokeStyle = i % 2 === 0 ? 'rgba(77,232,255,0.7)' : 'rgba(255,79,200,0.55)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(W / 2 + i * 9, hz); c.lineTo(W / 2 + i * 62, H); c.stroke();
        }
        for (let i = 0; i < 11; i++) {
          const f = (i + speed) / 11, yy = hz + (H - hz) * f * f;
          c.strokeStyle = 'rgba(255,79,200,0.55)'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke();
        }
        // carretera
        c.fillStyle = 'rgba(5,2,14,0.9)';
        c.beginPath(); c.moveTo(W / 2 - 26, hz); c.lineTo(W / 2 + 26, hz); c.lineTo(W / 2 + 176, H); c.lineTo(W / 2 - 176, H); c.closePath(); c.fill();
        c.strokeStyle = '#4de8ff'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(W / 2 - 26, hz); c.lineTo(W / 2 - 176, H); c.stroke();
        c.beginPath(); c.moveTo(W / 2 + 26, hz); c.lineTo(W / 2 + 176, H); c.stroke();
        // líneas centrales en movimiento
        for (let i = 0; i < 5; i++) {
          const f = (i + (t * 1.5) % 1) / 5;
          const y1 = hz + (H - hz) * f * f, y2 = hz + (H - hz) * (f + 0.055) * (f + 0.055);
          c.strokeStyle = 'rgba(255,232,140,0.9)'; c.lineWidth = 2 + f * 5;
          c.beginPath(); c.moveTo(W / 2, y1); c.lineTo(W / 2, y2); c.stroke();
        }
        // árboles/edificios laterales pasando
        for (let i = 0; i < 6; i++) {
          const f = ((i / 6) + (t * 0.35) % (1 / 6)) % 1, yy = hz + (H - hz) * f * f;
          const sz = 6 + f * 46;
          c.fillStyle = 'rgba(10,5,26,0.85)';
          c.fillRect(W / 2 - 180 * f - 40 - sz * 0.45, yy - sz * 1.7, sz * 0.9, sz * 1.7);
          c.fillRect(W / 2 + 180 * f + 40 - sz * 0.45, yy - sz * 1.9, sz * 0.9, sz * 1.9);
          c.fillStyle = i % 2 ? 'rgba(77,232,255,0.6)' : 'rgba(255,79,200,0.6)';
          for (let wdw = 0; wdw < 3; wdw++) c.fillRect(W / 2 - 180 * f - 40 - sz * 0.3 + (wdw % 2) * sz * 0.35, yy - sz * 1.45 + wdw * sz * 0.42, sz * 0.16, sz * 0.2);
        }
        c.restore();
        // coche / nave del jugador
        c.fillStyle = '#0b1020';
        c.beginPath(); c.moveTo(W / 2 - 98, H); c.lineTo(W / 2 - 68, H - 36); c.lineTo(W / 2 - 42, H - 44); c.lineTo(W / 2 - 30, H - 58); c.lineTo(W / 2 + 30, H - 58); c.lineTo(W / 2 + 42, H - 44); c.lineTo(W / 2 + 68, H - 36); c.lineTo(W / 2 + 98, H); c.closePath(); c.fill();
        c.fillStyle = '#182742'; c.fillRect(W / 2 - 46, H - 58, 92, 10);
        c.fillStyle = '#4de8ff'; c.fillRect(W / 2 - 86, H - 8, 30, 5); c.fillRect(W / 2 + 56, H - 8, 30, 5);
        c.fillStyle = '#ff3fa4'; c.fillRect(W / 2 - 70, H - 44, 22, 5); c.fillRect(W / 2 + 48, H - 44, 22, 5);
        // HUD
        c.fillStyle = 'rgba(8,6,24,0.55)'; c.fillRect(0, 0, W, 30);
        c.fillStyle = '#dff8ff'; c.font = 'bold 13px Consolas, monospace'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('NEON DRIFT', 12, 15);
        c.fillStyle = '#ff6bd6'; c.fillText('◈', 104, 15);
        c.fillStyle = '#bfefff'; c.textAlign = 'right'; c.fillText('LAP 3/5   ' + (32 - Math.floor(t) % 30) + '"', W - 12, 15);
        c.textAlign = 'left'; c.fillStyle = '#4de8ff'; c.fillText('POS 2/8', 12, 42);
        c.fillStyle = 'rgba(8,6,24,0.55)'; c.fillRect(W - 130, H - 60, 122, 52);
        c.fillStyle = '#4de8ff'; c.font = 'bold 10px Consolas, monospace'; c.fillText('VELOCIDAD', W - 122, H - 46);
        c.fillStyle = '#ffffff'; c.font = 'bold 28px Consolas, monospace'; c.fillText(String(238 + Math.round(Math.sin(t * 2.1) * 12)), W - 122, H - 24);
        c.fillStyle = '#ff6bd6'; c.font = 'bold 9px Consolas, monospace'; c.fillText('KM/H', W - 54, H - 18);
        // barras de nitro
        c.fillStyle = '#bfefff'; c.font = 'bold 9px Consolas, monospace'; c.fillText('NITRO', 12, H - 30);
        c.strokeStyle = '#4de8ff'; c.lineWidth = 1.5; c.strokeRect(12, H - 22, 110, 8);
        c.fillStyle = '#4de8ff'; c.fillRect(14, H - 20, 106 * (0.6 + 0.3 * Math.sin(t * 1.2)), 4);
        // scanlines
        c.fillStyle = 'rgba(0,0,0,0.08)';
        for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
      }

      function drawMusicScreen(t) {
        const c = monLeft.ctx, W = monLeft.w, H = monLeft.h;
        const bg = c.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#13091f'); bg.addColorStop(0.55, '#24123f'); bg.addColorStop(1, '#0c1a2f');
        c.fillStyle = bg; c.fillRect(0, 0, W, H);
        // cabecera
        c.fillStyle = 'rgba(8,6,22,0.5)'; c.fillRect(0, 0, W, 34);
        c.fillStyle = '#ff6bd6'; c.font = 'bold 14px Consolas, monospace'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('SYNTH FM', 14, 17);
        c.fillStyle = '#8fdfff'; c.font = 'bold 11px Consolas, monospace'; c.fillText('98.7', 94, 17);
        c.fillStyle = '#4de8ff'; c.fillText('● EN DIRECTO', W - 106, 17);
        // carátula
        const ax = 22, ay = 56, as = 126;
        const ag = c.createLinearGradient(ax, ay, ax + as, ay + as);
        ag.addColorStop(0, '#2a0f5c'); ag.addColorStop(0.5, '#ff3fa4'); ag.addColorStop(1, '#ffb14d');
        T.fillRR(c, ax, ay, as, as, 10, ag, 'rgba(255,255,255,0.25)', 2);
        c.save(); c.beginPath(); c.arc(ax + as / 2, ay + as * 0.56, 36, 0, PI * 2); c.clip();
        const s2 = c.createLinearGradient(0, ay + 30, 0, ay + as * 0.56 + 36);
        s2.addColorStop(0, '#ffe98a'); s2.addColorStop(1, '#ff3fa4'); c.fillStyle = s2; c.fillRect(ax + 20, ay + 20, as, as);
        c.fillStyle = '#2a0f5c'; for (let i = 0; i < 4; i++) c.fillRect(ax, ay + 86 + i * 8, as, 2 + i);
        c.restore();
        c.fillStyle = '#0b0a18'; c.beginPath(); c.moveTo(ax, ay + as); c.lineTo(ax + as * 0.36, ay + as * 0.66); c.lineTo(ax + as * 0.52, ay + as * 0.82); c.lineTo(ax + as * 0.72, ay + as * 0.6); c.lineTo(ax + as, ay + as * 0.86); c.lineTo(ax + as, ay + as); c.closePath(); c.fill();
        c.fillStyle = '#dff8ff'; c.font = 'bold 10px Consolas, monospace'; c.fillText('SVMMER//DRIVE', ax + 6, ay + 8);
        // texto canción
        c.textAlign = 'left'; c.fillStyle = '#ff9be5'; c.font = 'bold 11px Consolas, monospace'; c.fillText('SONANDO AHORA', 166, 68);
        c.fillStyle = '#ffffff'; c.font = 'bold 24px "Arial Black", Impact, sans-serif'; c.fillText('MIDNIGHT', 166, 96);
        c.fillText('CIRCUIT', 166, 122);
        c.fillStyle = '#a8b9d6'; c.font = 'bold 12px Consolas, monospace'; c.fillText('SVMMER//DRIVE · SYNTHWAVE', 166, 146);
        // progreso
        const prog = (t * 0.035) % 1;
        c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(166, 164, W - 190, 5);
        c.fillStyle = '#4de8ff'; c.fillRect(166, 164, (W - 190) * prog, 5);
        c.beginPath(); c.arc(166 + (W - 190) * prog, 166.5, 5, 0, PI * 2); c.fillStyle = '#ffffff'; c.fill();
        const sec = Math.floor(prog * 214), tot = 214;
        function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
        c.fillStyle = '#9fb4d4'; c.font = 'bold 10px Consolas, monospace'; c.fillText(fmt(sec), 166, 184); c.textAlign = 'right'; c.fillText(fmt(tot), W - 24, 184); c.textAlign = 'left';
        // ecualizador
        const bars = 17, bx0 = 166, bw = (W - 190) / bars;
        for (let i = 0; i < bars; i++) {
          const hgt = 10 + Math.abs(Math.sin(t * (3.1 + i * 0.27) + i * 1.3) * Math.cos(t * 1.7 + i * 0.6)) * 44;
          const g = c.createLinearGradient(0, H - 22 - hgt, 0, H - 22);
          g.addColorStop(0, '#ff6bd6'); g.addColorStop(1, '#4de8ff');
          c.fillStyle = g; T.fillRR(c, bx0 + i * bw, H - 22 - hgt, bw - 4, hgt, 2, g, null);
        }
        // controles
        c.fillStyle = 'rgba(8,6,22,0.5)'; c.fillRect(0, H - 18, W, 18);
        c.fillStyle = '#cfeaff'; c.font = 'bold 9px Consolas, monospace'; c.fillText('◀◀     ▶     ▶▶     ♪ ALEATORIO', 22, H - 9);
      }

      function drawSystemScreen(t) {
        const c = monRight.ctx, W = monRight.w, H = monRight.h;
        c.fillStyle = '#06101a'; c.fillRect(0, 0, W, H);
        // rejilla
        c.strokeStyle = 'rgba(77,232,255,0.07)'; c.lineWidth = 1;
        for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
        for (let y = 0; y < H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        c.fillStyle = 'rgba(5,14,24,0.85)'; c.fillRect(0, 0, W, 32);
        c.fillStyle = '#4de8ff'; c.font = 'bold 13px Consolas, monospace'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('NEXUS // SYSTEM', 12, 16);
        c.fillStyle = '#49ff9a'; c.textAlign = 'right'; c.fillText('● ONLINE', W - 12, 16);
        // gráfica
        c.strokeStyle = 'rgba(77,232,255,0.35)'; c.lineWidth = 1.2; c.strokeRect(14, 46, 292, 102);
        c.beginPath();
        for (let i = 0; i <= 70; i++) {
          const x = 14 + i / 70 * 292;
          const y = 118 - (Math.sin(i * 0.33 + t * 1.6) * 14 + Math.sin(i * 0.71 + t * 0.9) * 10 + Math.sin(i * 1.4 + t * 2.2) * 5 + 24);
          if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.strokeStyle = '#49ff9a'; c.lineWidth = 2; c.stroke();
        c.lineTo(306, 148); c.lineTo(14, 148); c.closePath(); c.fillStyle = 'rgba(73,255,154,0.10)'; c.fill();
        c.fillStyle = '#7fe8ff'; c.font = 'bold 9px Consolas, monospace'; c.fillText('RENDIMIENTO EN TIEMPO REAL', 20, 58);
        c.fillStyle = '#ffffff'; c.font = 'bold 20px Consolas, monospace'; c.fillText(String(138 + Math.round(Math.sin(t * 1.3) * 6)) + ' FPS', 20, 80);
        // gauges
        function gauge(cx, cy, r, pct, col, label, val) {
          c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,0.1)'; c.beginPath(); c.arc(cx, cy, r, PI * 0.75, PI * 2.25); c.stroke();
          c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, r, PI * 0.75, PI * 0.75 + PI * 1.5 * pct); c.stroke();
          c.fillStyle = '#ffffff'; c.font = 'bold 15px Consolas, monospace'; c.textAlign = 'center'; c.fillText(val, cx, cy - 2);
          c.fillStyle = '#8aa6c4'; c.font = 'bold 9px Consolas, monospace'; c.fillText(label, cx, cy + 14);
        }
        const g1 = 0.55 + 0.16 * Math.sin(t * 0.8), g2 = 0.7 + 0.1 * Math.sin(t * 1.1 + 1), g3 = 0.42 + 0.06 * Math.sin(t * 0.6 + 2);
        gauge(54, 198, 31, g1, '#4de8ff', 'CPU', Math.round(g1 * 100) + '%');
        gauge(132, 198, 31, g2, '#ff5ccf', 'GPU', Math.round(g2 * 100) + '%');
        gauge(210, 198, 31, g3, '#ffd166', 'RAM', Math.round(g3 * 100) + '%');
        // mini chat
        c.fillStyle = 'rgba(9,24,38,0.85)'; T.fillRR(c, 252, 160, 248, 102, 8, 'rgba(9,24,38,0.85)', 'rgba(77,232,255,0.3)', 1.5);
        c.textAlign = 'left'; c.fillStyle = '#4de8ff'; c.font = 'bold 10px Consolas, monospace'; c.fillText('# CLAN NEXUS', 262, 174);
        const msgs = [
          ['Kira', '¿Otra ranked?', '#ff6bd6'],
          ['Dante', 'Entro en 2 min', '#ffd166'],
          ['Nox', 'Llevo 12 wins seguidas', '#49ff9a'],
          ['Kira', 'GG ez', '#ff6bd6'],
          ['Dante', 'Vamos al lobby', '#ffd166']
        ];
        for (let i = 0; i < 4; i++) {
          const m = msgs[(Math.floor(t * 0.16) + i) % msgs.length];
          c.fillStyle = m[2]; c.font = 'bold 10px Consolas, monospace'; c.fillText(m[0] + ':', 262, 194 + i * 17);
          c.fillStyle = '#d7e7f8'; c.fillText(m[1], 304, 194 + i * 17);
        }
        // nota inferior
        c.fillStyle = '#6f8fb0'; c.font = 'bold 10px Consolas, monospace'; c.fillText('SESIÓN 04:27:16 · RED 1 GB/S · SIN PROBLEMAS', 14, H - 14);
        // scanlines
        c.fillStyle = 'rgba(0,0,0,0.09)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
      }

      let lastScreen = -10;
      updaters.push(function (t) {
        if (t - lastScreen < 0.068) return;
        lastScreen = t;
        drawMainScreen(t); monCenter.tex.needsUpdate = true;
        drawMusicScreen(t); monLeft.tex.needsUpdate = true;
        drawSystemScreen(t); monRight.tex.needsUpdate = true;
      });
      drawMainScreen(0); drawMusicScreen(0); drawSystemScreen(0);

      // --- Alfombrilla, teclado, ratón ---
      const matGroup = new THREE.Group();
      matGroup.position.set(-3.22, DESK_Y + 0.001, -0.68);
      matGroup.rotation.y = PI / 2;
      root.add(matGroup);
      const matBase = T.deskmat();
      addPlane(matGroup, 0.90, 0.38, std({ map: matBase, roughness: 0.86, metalness: 0.02 }), 0, 0.006, 0, { rx: -PI / 2, receive: true });
      addBox(matGroup, 0.905, 0.006, 0.385, M.plasticBlack, 0, 0.002, 0, { receive: true });

      // Teclado
      const kb = new THREE.Group();
      kb.position.set(-0.08, 0.0, -0.045);
      matGroup.add(kb);
      addRounded(kb, 0.43, 0.022, 0.142, 0.009, M.plasticBlack, 0, 0.018, 0, { cast: false });
      const keyTex = T.keyboard();
      addPlane(kb, 0.412, 0.124, basic({ map: keyTex, toneMapped: false }), 0, 0.0305, 0, { rx: -PI / 2 });
      addBox(kb, 0.39, 0.006, 0.008, M.magentaSoft, 0, 0.012, 0.072, {});
      addGlow(kb, 0xff4fc8, 0.15, 0, 0.02, 0.03, 0.16, { depthTest: false });
      updaters.push(function (t) { keyTex.offset.x = (t * 0.035) % 1; });
      // Reposamuñecas
      addRounded(kb, 0.42, 0.024, 0.072, 0.011, M.fabricGreyDark, 0, 0.014, 0.106, { cast: false });
      addBox(kb, 0.375, 0.005, 0.006, M.cyanSoft, 0, 0.027, 0.075, {});

      // Ratón
      const mouse = new THREE.Group(); mouse.position.set(0.29, 0.0, 0.055); matGroup.add(mouse);
      addRounded(mouse, 0.070, 0.034, 0.118, 0.017, M.plasticBlack, 0, 0.030, 0, { cast: true, seg: 3 });
      addRounded(mouse, 0.058, 0.012, 0.060, 0.014, M.leatherAccent, 0, 0.047, -0.014, { seg: 2 });
      addCyl(mouse, 0.012, 0.012, 0.014, M.cyan, 0, 0.050, 0.028, { rz: PI / 2, seg: 14 });
      addBox(mouse, 0.076, 0.005, 0.090, M.cyan, 0, 0.015, 0, {});
      addGlow(mouse, 0x4de8ff, 0.12, 0, 0.02, 0.0, 0.18, { depthTest: false });

      // --- Altavoces ---
      function makeSpeaker(z) {
        addRounded(root, 0.13, 0.24, 0.16, 0.024, M.woodDark, -3.90, DESK_Y + 0.12, z, { cast: true, receive: true });
        addCyl(root, 0.058, 0.058, 0.018, M.plasticBlack, -3.83, DESK_Y + 0.095, z, { rz: PI / 2, seg: 24 });
        addCyl(root, 0.044, 0.050, 0.012, M.darkMetal, -3.82, DESK_Y + 0.095, z, { rz: PI / 2, seg: 24 });
        addTorus(root, 0.056, 0.006, M.cyanSoft, -3.817, DESK_Y + 0.095, z, { ry: PI / 2, rs: 8, ts: 28 });
        addCyl(root, 0.025, 0.025, 0.012, M.plasticBlack, -3.83, DESK_Y + 0.20, z, { rz: PI / 2, seg: 18 });
        addTorus(root, 0.024, 0.004, M.magentaSoft, -3.818, DESK_Y + 0.20, z, { ry: PI / 2, rs: 6, ts: 20 });
        addBox(root, 0.004, 0.03, 0.05, M.gold, -3.83, DESK_Y + 0.038, z, {});
      }
      makeSpeaker(-1.83);
      makeSpeaker(0.53);

      // --- Soporte y auriculares ---
      (function () {
        const g = new THREE.Group(); g.position.set(-3.79, DESK_Y, 0.14); g.rotation.y = PI / 2; root.add(g);
        addCyl(g, 0.068, 0.082, 0.02, M.plasticBlack, 0, 0.01, 0, { seg: 24, cast: true });
        addCyl(g, 0.013, 0.013, 0.30, M.blackMetal, 0, 0.16, 0, { seg: 12 });
        addBox(g, 0.05, 0.02, 0.022, M.blackMetal, 0, 0.318, 0, {});
        addCyl(g, 0.02, 0.02, 0.012, M.cyanSoft, 0, 0.022, 0, { seg: 16 });
        // auriculares
        addTorus(g, 0.102, 0.012, M.plasticBlack, 0, 0.226, 0, { arc: PI, ts: 24, rs: 8, cast: true });
        addTorus(g, 0.088, 0.007, M.leatherAccent, 0, 0.222, 0, { arc: PI, ts: 24, rs: 6 });
        [-1, 1].forEach(function (sx) {
          addCyl(g, 0.052, 0.048, 0.036, M.plasticBlack, sx * 0.105, 0.202, 0, { rz: PI / 2, seg: 20, cast: true });
          addTorus(g, 0.037, 0.014, M.leather, sx * 0.079, 0.202, 0, { ry: PI / 2, rs: 8, ts: 22 });
          addTorus(g, 0.036, 0.006, M.magenta, sx * 0.124, 0.202, 0, { ry: PI / 2, rs: 8, ts: 24 });
          addCyl(g, 0.024, 0.024, 0.008, M.leatherAccent, sx * 0.128, 0.202, 0, { rz: PI / 2, seg: 16 });
        });
        tubeBetween(g, v(0.105, 0.185, 0.03), v(0.055, 0.135, 0.095), 0.0045, M.plasticBlack, 6);
        tubeBetween(g, v(0.055, 0.135, 0.095), v(0.022, 0.126, 0.104), 0.0045, M.plasticBlack, 6);
        addSphere(g, 0.014, M.plasticBlack, 0.012, 0.124, 0.106, {});
        addGlow(g, 0xff4fc8, 0.16, 0, 0.2, 0.06, 0.2, { depthTest: false });
      })();

      // --- Micrófono con brazo articulado ---
      (function () {
        addBox(root, 0.06, 0.065, 0.065, M.plasticBlack, -3.90, 0.82, 0.585, { cast: false });
        addCyl(root, 0.02, 0.02, 0.05, M.blackMetal, -3.90, 0.865, 0.585, { seg: 10 });
        const p0 = v(-3.90, 0.88, 0.585), p1 = v(-3.76, 1.21, 0.585), p2 = v(-3.49, 1.31, 0.38), p3 = v(-3.23, 1.14, 0.02);
        tubeBetween(root, p0, p1, 0.012, M.blackMetal);
        tubeBetween(root, p1, p2, 0.011, M.blackMetal);
        tubeBetween(root, p2, p3, 0.011, M.blackMetal);
        addSphere(root, 0.026, M.plasticBlack, p1.x, p1.y, p1.z, {});
        addSphere(root, 0.026, M.plasticBlack, p2.x, p2.y, p2.z, {});
        addSphere(root, 0.02, M.blackMetal, p3.x, p3.y, p3.z, {});
        const p4 = v(-3.10, 1.07, -0.10);
        const dir = v(p4.x - p3.x, p4.y - p3.y, p4.z - p3.z);
        const len = dir.length();
        const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, len, 16), M.plasticBlack);
        mic.position.copy(p3).addScaledVector(dir, 0.5);
        mic.quaternion.setFromUnitVectors(v(0, 1, 0), dir.clone().normalize());
        mic.castShadow = false; root.add(mic);
        addSphere(root, 0.031, std({ color: 0x101116, roughness: 0.95 }), p4.x + 0.012, p4.y - 0.008, p4.z - 0.012, { cast: false });
        addTorus(root, 0.026, 0.004, M.red, p4.x - dir.x / len * 0.025, p4.y - dir.y / len * 0.025, p4.z - dir.z / len * 0.025, { rs: 6, ts: 18 });
        const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), dir.clone().normalize());
        root.children[root.children.length - 1].quaternion.copy(q);
        addGlow(root, 0xff3b4e, 0.075, p4.x, p4.y - 0.02, p4.z, 0.5, { depthTest: false });
      })();

      // --- Lata de energía ---
      (function () {
        const x = -3.24, z = 0.22;
        const canMat = std({ map: T.canLabel(), metalness: 0.55, roughness: 0.32, envMapIntensity: 0.5 });
        addCyl(root, 0.033, 0.033, 0.125, canMat, x, DESK_Y + 0.063, z, { seg: 24, cast: true });
        addCyl(root, 0.030, 0.033, 0.012, M.chrome, x, DESK_Y + 0.1315, z, { seg: 24 });
        addCyl(root, 0.029, 0.029, 0.003, M.chrome, x, DESK_Y + 0.139, z, { seg: 24 });
        addBox(root, 0.022, 0.004, 0.010, M.darkMetal, x + 0.004, DESK_Y + 0.142, z, {});
      })();

      // --- Estantes flotantes ---
      addBox(root, 0.24, 0.042, 1.95, M.woodOak, -3.865, 2.035, -1.14, { cast: true, receive: true });
      addBox(root, 0.24, 0.042, 0.98, M.woodOak, -3.865, 2.035, 0.56, { cast: true, receive: true });
      // escuadras
      [-1.98, -1.14, -0.30, 0.16, 0.98].forEach(function (bz) {
        addBox(root, 0.17, 0.02, 0.03, M.blackMetal, -3.90, 2.004, bz, {});
        addBox(root, 0.02, 0.13, 0.03, M.blackMetal, -3.975, 1.95, bz, {});
      });
      addBox(root, 0.02, 0.014, 1.86, M.cyan, -3.79, 2.008, -1.14, {});
      addBox(root, 0.02, 0.014, 0.90, M.warm, -3.79, 2.008, 0.56, {});
      const SH = 2.056;

      // Planta colgante (estante 1, izquierda)
      (function () {
        const px = -3.86, pz = -1.95;
        addCyl(root, 0.068, 0.052, 0.11, M.ceramic, px, SH + 0.055, pz, { seg: 20, cast: true });
        addCyl(root, 0.06, 0.06, 0.018, M.soil, px, SH + 0.112, pz, { seg: 20 });
        const leafMat = std({ color: 0x4a9960, roughness: 0.75, side: THREE.DoubleSide });
        const leafMat2 = std({ color: 0x357a4c, roughness: 0.75, side: THREE.DoubleSide });
        for (let vI = 0; vI < 5; vI++) {
          const baseX = px - 0.02 + vI * 0.008, baseZ = pz - 0.08 + vI * 0.04;
          for (let k = 0; k < 5; k++) {
            const f = k / 5;
            const lx = baseX + 0.035 + Math.sin(vI * 1.7 + k) * 0.02 + k * 0.013;
            const ly = SH + 0.09 - k * 0.076 - f * 0.02;
            const lz = baseZ + Math.cos(vI * 2.1 + k * 1.2) * 0.035;
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 7), (vI + k) % 2 ? leafMat : leafMat2);
            leaf.position.set(lx, ly, lz); leaf.scale.set(1.1, 0.28, 0.95); leaf.rotation.set(0.4 * ((vI + k) % 2 ? 1 : -1), vI, 0.3);
            root.add(leaf);
          }
        }
      })();
      // Libros apilados (estante 1)
      (function () {
        const cols = [0x273f63, 0xc15b55, 0xd6c8a8, 0x2f7d7a, 0xd69c45];
        const widths = [0.245, 0.23, 0.215, 0.20, 0.18];
        let yy = SH;
        for (let i = 0; i < 5; i++) {
          const hh = 0.03, cx = -3.86, cz = -1.59, ww = widths[i];
          addBox(root, 0.17, hh, ww, std({ color: cols[i], roughness: 0.82 }), cx, yy + hh / 2, cz, { ry: (i % 2 ? 1 : -1) * 0.09, cast: true });
          addBox(root, 0.004, 0.013, ww * 0.52, M.cream, cx + 0.086, yy + hh / 2, cz, { ry: (i % 2 ? 1 : -1) * 0.09 });
          yy += hh + 0.002;
        }
      })();
      // Consola retro (estante 1)
      (function () {
        const cx = -3.87, cz = -1.07;
        addRounded(root, 0.20, 0.045, 0.29, 0.012, std({ color: 0x8d8f9b, roughness: 0.6 }), cx, SH + 0.024, cz, { cast: true });
        addBox(root, 0.20, 0.012, 0.29, M.darkMetal, cx, SH + 0.006, cz, {});
        addBox(root, 0.13, 0.008, 0.06, M.matteBlack, cx, SH + 0.047, cz - 0.04, {});
        addBox(root, 0.06, 0.016, 0.012, M.plasticBlack, cx - 0.03, SH + 0.046, cz + 0.085, { ry: 0.0 });
        addCyl(root, 0.012, 0.012, 0.012, std({ color: 0x77798a, roughness: 0.4 }), cx + 0.055, SH + 0.052, cz + 0.095, { seg: 12 });
        addSphere(root, 0.006, M.red, cx - 0.075, SH + 0.052, cz + 0.11, {});
        for (let i = 0; i < 5; i++) addBox(root, 0.006, 0.003, 0.17, M.matteBlack, cx - 0.062 + i * 0.031, SH + 0.048, cz - 0.11, {});
      })();
      // Trofeo (estante 1)
      (function () {
        const cx = -3.86, cz = -0.63;
        addBox(root, 0.12, 0.045, 0.12, M.matteBlack, cx, SH + 0.0225, cz, { cast: true });
        addBox(root, 0.085, 0.022, 0.085, M.gold, cx, SH + 0.056, cz, {});
        const pts = [new THREE.Vector2(0.012, 0), new THREE.Vector2(0.03, 0.015), new THREE.Vector2(0.052, 0.07), new THREE.Vector2(0.057, 0.12), new THREE.Vector2(0.052, 0.127)];
        const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), std({ color: 0xd9ab62, roughness: 0.25, metalness: 0.94, side: THREE.DoubleSide, envMapIntensity: 0.8 }));
        cup.position.set(cx, SH + 0.115, cz); cup.castShadow = true; root.add(cup);
        addTorus(root, 0.038, 0.007, M.gold, cx - 0.062, SH + 0.195, cz, { arc: PI, rz: PI / 2, ts: 16, rs: 6 });
        addTorus(root, 0.038, 0.007, M.gold, cx + 0.062, SH + 0.195, cz, { arc: PI, rz: -PI / 2, ts: 16, rs: 6 });
        addTorus(root, 0.02, 0.005, M.gold, cx, SH + 0.115, cz, { rx: PI / 2, rs: 6, ts: 18 });
      })();
      // Figura robot (estante 1, derecha)
      (function () {
        const cx = -3.86, cz = -0.32;
        addCyl(root, 0.055, 0.062, 0.014, M.plasticBlack, cx, SH + 0.007, cz, { seg: 18 });
        addRounded(root, 0.068, 0.115, 0.058, 0.016, M.plasticWhite, cx, SH + 0.085, cz, { cast: true });
        addRounded(root, 0.066, 0.058, 0.06, 0.018, M.plasticWhite, cx, SH + 0.185, cz, { cast: true });
        addRounded(root, 0.05, 0.02, 0.008, 0.006, M.cyan, cx + 0.016, SH + 0.19, cz + 0.03, { ry: PI / 2 });
        addBox(root, 0.042, 0.018, 0.004, M.cyanSoft, cx + 0.034, SH + 0.1, cz, {});
        [-1, 1].forEach(function (s) {
          addRounded(root, 0.022, 0.085, 0.026, 0.009, M.plasticWhite, cx, SH + 0.095, cz + s * 0.044, { rz: s * 0.08 });
          addRounded(root, 0.024, 0.065, 0.028, 0.009, std({ color: 0x9aa3b5, roughness: 0.5 }), cx, SH + 0.028, cz + s * 0.021, {});
        });
        addCyl(root, 0.006, 0.006, 0.035, M.darkMetal, cx, SH + 0.232, cz, { seg: 8 });
        addSphere(root, 0.01, M.red, cx, SH + 0.253, cz, {});
      })();
      // Estante 2: marco, panda y mini planta
      (function () {
        const fg = new THREE.Group(); fg.position.set(-3.86, SH + 0.005, 0.15); fg.rotation.y = PI / 2; fg.rotation.x = -0.08; root.add(fg);
        addBox(fg, 0.24, 0.28, 0.022, M.woodLight, 0, 0.14, 0, { cast: true });
        addPlane(fg, 0.195, 0.235, std({ map: T.poster('astronaut'), roughness: 0.5, emissive: 0xffffff, emissiveMap: T.poster('astronaut'), emissiveIntensity: 0.12 }), 0, 0.14, 0.0125, {});
        addBox(fg, 0.14, 0.02, 0.05, M.matteBlack, 0, 0.01, -0.028, {});
        // panda
        const px = -3.86, pz = 0.66, py = SH;
        addSphere(root, 0.056, M.plasticWhite, px, py + 0.055, pz, { sy: 1.08, cast: true });
        addSphere(root, 0.043, M.plasticWhite, px, py + 0.133, pz, { cast: true });
        [-1, 1].forEach(function (s) {
          addSphere(root, 0.016, M.matteBlack, px, py + 0.17, pz + s * 0.031, {});
          addSphere(root, 0.011, M.matteBlack, px + 0.035, py + 0.14, pz + s * 0.018, {});
          addSphere(root, 0.007, M.plasticWhite, px + 0.044, py + 0.142, pz + s * 0.019, {});
          addSphere(root, 0.019, M.matteBlack, px, py + 0.018, pz + s * 0.038, { sy: 0.8 });
          addSphere(root, 0.019, M.matteBlack, px, py + 0.088, pz + s * 0.058, { sy: 0.85 });
        });
        addSphere(root, 0.008, M.matteBlack, px + 0.042, py + 0.127, pz, {});
        // mini planta
        addCyl(root, 0.05, 0.038, 0.08, M.ceramic, -3.86, SH + 0.04, 0.89, { seg: 18, cast: true });
        addSphere(root, 0.05, M.plantGreen, -3.86, SH + 0.10, 0.89, { sy: 0.95 });
        addSphere(root, 0.028, M.plantGreen, -3.815, SH + 0.125, 0.89, {});
        addSphere(root, 0.017, M.magentaSoft, -3.86, SH + 0.155, 0.89, {});
      })();

      // Letrero de neón GAME ON
      (function () {
        const signMat = basic({ map: T.neonSign(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
        addPlane(root, 0.76, 0.31, signMat, -3.935, 2.455, 0.70, { ry: PI / 2 });
        addGlowPlane(root, 0xff4fc8, 0.92, 0.48, -3.968, 2.455, 0.70, 0, PI / 2, 0.20);
        updaters.push(function (t) { signMat.opacity = 0.9 + Math.sin(t * 9.3) * 0.035 + Math.sin(t * 2.1) * 0.04; });
      })();

      // Póster en la pared izquierda, junto al PC
      addPoster(T.poster('astronaut'), 0.64, 0.94, -3.993, 1.92, 2.08, PI / 2, M.matteBlack);
    })();

    /* ---------------------------------------------------------------------
       PC GAMER (torre con cristal templado y RGB)
       --------------------------------------------------------------------- */
    let pcAnimated = null;
    (function buildPC() {
      const g = new THREE.Group();
      g.position.set(-3.60, 0.27, 1.17);
      g.rotation.y = PI / 2; // +z local -> +x mundo (hacia la habitación)
      root.add(g);
      const W = 0.25, H = 0.46, D = 0.44;
      // patas
      [-0.095, 0.095].forEach(function (x) { [-0.16, 0.16].forEach(function (z) { addCyl(g, 0.02, 0.024, 0.025, M.plasticBlack, x, -H / 2 - 0.012, z, { seg: 10 }); }); });
      // estructura
      addBox(g, W, 0.022, D, M.blackMetal, 0, H / 2 - 0.011, 0, { cast: true });
      addBox(g, W, 0.022, D, M.blackMetal, 0, -H / 2 + 0.011, 0, { cast: true });
      addBox(g, 0.022, H, 0.022, M.blackMetal, -W / 2 + 0.011, 0, D / 2 - 0.011, { cast: true });
      addBox(g, 0.022, H, 0.022, M.blackMetal, W / 2 - 0.011, 0, D / 2 - 0.011, { cast: true });
      addBox(g, 0.022, H, 0.022, M.blackMetal, -W / 2 + 0.011, 0, -D / 2 + 0.011, { cast: true });
      addBox(g, 0.022, H, 0.022, M.blackMetal, W / 2 - 0.011, 0, -D / 2 + 0.011, { cast: true });
      // laterales / trasera
      addBox(g, 0.012, H - 0.04, D - 0.04, M.matteBlack, -W / 2 + 0.004, 0, 0, { cast: true });
      addBox(g, 0.012, H - 0.04, D - 0.04, M.matteBlack, W / 2 - 0.004, 0, 0, { cast: true });
      addBox(g, W - 0.04, H - 0.04, 0.012, M.matteBlack, 0, 0, -D / 2 + 0.006, {});
      // fondo interior / placa base
      addBox(g, W - 0.05, H - 0.08, 0.014, std({ color: 0x0b1017, roughness: 0.45, metalness: 0.3 }), 0, 0.02, -D / 2 + 0.025, {});
      // componentes
      addRounded(g, 0.19, 0.028, 0.10, 0.008, M.darkMetal, 0.0, 0.015, -0.045, {});
      addBox(g, 0.16, 0.012, 0.055, M.matteBlack, 0.0, 0.032, -0.035, {});
      addBox(g, 0.10, 0.01, 0.012, M.cyanSoft, 0.0, 0.041, -0.006, {});
      // disipador CPU
      addBox(g, 0.085, 0.095, 0.075, M.darkMetal, -0.035, 0.155, -0.07, {});
      addBox(g, 0.07, 0.075, 0.01, M.matteBlack, -0.035, 0.155, -0.029, {});
      addTorus(g, 0.036, 0.005, M.purple, -0.035, 0.155, -0.024, { rs: 6, ts: 20 });
      // RAM RGB
      [0.025, 0.052].forEach(function (rx, i) {
        addBox(g, 0.011, 0.15, 0.04, M.darkMetal, rx, 0.135, -0.065, {});
        addBox(g, 0.013, 0.135, 0.007, i === 0 ? M.cyan : M.magenta, rx, 0.14, -0.042, {});
      });
      // shroud PSU
      addRounded(g, W - 0.055, 0.10, 0.28, 0.012, M.matteBlack, 0, -0.17, -0.02, {});
      addBox(g, 0.16, 0.012, 0.012, M.cyanSoft, 0, -0.114, 0.10, {});
      // ventiladores frontales RGB
      const fanMats = [];
      const fanGroups = [];
      [0.095, -0.095].forEach(function (fy, idx) {
        const fm = basic({ color: 0x4de8ff, toneMapped: false }); fanMats.push(fm);
        const fg = new THREE.Group(); fg.position.set(0.0, fy, 0.178); g.add(fg);
        addTorus(fg, 0.061, 0.008, fm, 0, 0, 0, { rs: 8, ts: 30 });
        addCyl(fg, 0.022, 0.022, 0.022, M.plasticBlack, 0, 0, 0, { rx: PI / 2, seg: 16 });
        addTorus(fg, 0.022, 0.004, M.plasticBlack, 0, 0, 0, { rs: 6, ts: 18 });
        const blades = new THREE.Group(); blades.position.z = 0.004; fg.add(blades);
        for (let b = 0; b < 7; b++) {
          const bl = addBox(blades, 0.018, 0.05, 0.004, std({ color: 0x2f3340, roughness: 0.5, transparent: true, opacity: 0.9 }), 0, 0.033, 0, {});
          const wrap = new THREE.Group(); wrap.rotation.z = b / 7 * PI * 2; wrap.add(bl); bl.rotation.y = 0.5; blades.add(wrap);
        }
        fanGroups.push(blades);
        // marco del ventilador
        addBox(g, 0.125, 0.016, 0.012, M.blackMetal, 0, fy + 0.064, 0.188, {});
        addBox(g, 0.125, 0.016, 0.012, M.blackMetal, 0, fy - 0.064, 0.188, {});
      });
      // cristal frontal
      addPlane(g, W - 0.03, H - 0.04, M.glassCase, 0, 0, D / 2 + 0.001, {});
      // tira RGB lateral del cristal
      addBox(g, 0.012, H - 0.05, 0.01, M.magentaSoft, -W / 2 + 0.035, 0, D / 2 + 0.006, {});
      addGlow(g, 0x4de8ff, 0.22, 0, 0.0, 0.14, 0.2, {});
      pcAnimated = { fanMats: fanMats, fanGroups: fanGroups };
      // halo en el suelo
      addGlowPlane(root, 0x8a5cff, 1.5, 1.2, -3.10, 0.014, 1.17, -PI / 2, 0, 0.28);
    })();

    /* ---------------------------------------------------------------------
       SILLA GAMER
       --------------------------------------------------------------------- */
    (function buildChair() {
      const g = new THREE.Group();
      g.position.set(-2.55, 0, 0.12);
      g.rotation.y = -PI / 2 - 0.45; // ligeramente girada hacia el centro del escritorio
      root.add(g);
      // estrella de 5 patas
      addCyl(g, 0.06, 0.07, 0.07, M.blackMetal, 0, 0.115, 0, { seg: 16 });
      for (let i = 0; i < 5; i++) {
        const leg = new THREE.Group(); leg.rotation.y = i * PI * 2 / 5 + 0.3; g.add(leg);
        addBox(leg, 0.055, 0.032, 0.33, M.blackMetal, 0, 0.10, 0.165, { cast: true });
        addBox(leg, 0.075, 0.038, 0.06, M.blackMetal, 0, 0.075, 0.315, { cast: true });
        addCyl(leg, 0.036, 0.036, 0.03, M.plasticBlack, 0, 0.038, 0.335, { rz: PI / 2, seg: 14, cast: true });
        addCyl(leg, 0.02, 0.02, 0.036, M.darkMetal, 0, 0.06, 0.335, { rx: 0, rz: PI / 2, seg: 8 });
      }
      // pistón
      addCyl(g, 0.036, 0.042, 0.30, M.blackMetal, 0, 0.30, 0, { seg: 16, cast: true });
      addCyl(g, 0.055, 0.062, 0.10, M.plasticBlack, 0, 0.47, 0, { seg: 16, cast: true });
      // asiento
      addRounded(g, 0.53, 0.13, 0.52, 0.05, M.leather, 0, 0.56, 0.0, { cast: true, seg: 3 });
      addRounded(g, 0.45, 0.07, 0.45, 0.035, M.leatherAccent, 0, 0.62, 0.015, { cast: false, seg: 2 });
      [-1, 1].forEach(function (sx) {
        addRounded(g, 0.08, 0.115, 0.45, 0.034, M.leather, sx * 0.245, 0.605, 0.02, { cast: true });
        addBox(g, 0.012, 0.014, 0.35, M.cyanSoft, sx * 0.288, 0.66, 0.03, {});
        // reposabrazos
        addBox(g, 0.046, 0.24, 0.065, M.blackMetal, sx * 0.325, 0.66, 0.035, { cast: true });
        addRounded(g, 0.09, 0.045, 0.34, 0.022, M.leather, sx * 0.325, 0.795, 0.04, { cast: true });
        addBox(g, 0.05, 0.008, 0.27, M.cyanSoft, sx * 0.31, 0.77, 0.045, {});
      });
      // respaldo
      const back = new THREE.Group();
      back.position.set(0, 0.665, -0.245);
      back.rotation.x = -0.12;
      g.add(back);
      addRounded(back, 0.48, 0.78, 0.12, 0.05, M.leather, 0, 0.39, 0, { cast: true, seg: 3 });
      [-1, 1].forEach(function (sx) {
        addRounded(back, 0.09, 0.72, 0.185, 0.036, M.leather, sx * 0.245, 0.38, 0.018, { cast: true });
        addBox(back, 0.022, 0.62, 0.018, M.cyan, sx * 0.282, 0.39, 0.052, {});
        addRounded(back, 0.22, 0.13, 0.16, 0.045, M.leather, sx * 0.145, 0.765, 0.005, { cast: true });
      });
      addRounded(back, 0.45, 0.72, 0.035, 0.03, M.plasticBlack, 0, 0.39, -0.068, { cast: false });
      // almohadones
      addRounded(back, 0.30, 0.15, 0.09, 0.045, M.leatherAccent, 0, 0.70, 0.085, { cast: false, seg: 3 });
      addBox(back, 0.11, 0.035, 0.012, M.magentaSoft, 0, 0.70, 0.132, {});
      addRounded(back, 0.34, 0.14, 0.085, 0.04, M.fabricGreyDark, 0, 0.26, 0.09, { cast: false, seg: 3 });
      addBox(back, 0.25, 0.012, 0.012, M.cyanSoft, 0, 0.195, 0.137, {});
      // detalle RGB trasero (halo)
      addGlow(g, 0x4de8ff, 0.28, 0, 0.85, -0.34, 0.14, {});
    })();
    colliders.push({ type: 'aabb', minX: -3.02, maxX: -2.04, minZ: -0.36, maxZ: 0.62 });

    /* ---------------------------------------------------------------------
       ARMARIO EMPOTRADO (pared derecha, fondo)
       --------------------------------------------------------------------- */
    (function buildWardrobe() {
      const cz = -1.60, bodyX = 3.69;
      // cuerpo
      addBox(root, 0.60, 2.42, 3.04, M.matteBlack, bodyX, 1.29, cz, { cast: true, receive: true });
      addBox(root, 0.50, 0.10, 3.0, M.matteBlack, 3.74, 0.05, cz, {});
      addBox(root, 0.64, 0.045, 3.10, M.matteBlack, bodyX, 2.5225, cz, { cast: true });
      // puertas
      const centers = [-2.722, -1.976, -1.230, -0.484];
      const doorH = 2.32, doorY = 1.30, doorW = 0.737, doorX = 3.372;
      // puerta 0, 1 y 3 de madera con ranuras verticales
      [0, 1, 3].forEach(function (i) {
        const z = centers[i];
        addBox(root, 0.036, doorH, doorW, M.woodDoor, doorX, doorY, z, { cast: false, receive: true });
        [-0.25, -0.125, 0, 0.125, 0.25].forEach(function (off) {
          addBox(root, 0.014, doorH - 0.12, 0.022, M.woodDark, doorX - 0.023, doorY, z + off, {});
        });
        addBox(root, 0.02, doorH - 0.08, 0.014, std({ color: 0x2a1a12, roughness: 0.6 }), doorX - 0.02, doorY, z - doorW / 2 + 0.012, {});
        addBox(root, 0.02, doorH - 0.08, 0.014, std({ color: 0x2a1a12, roughness: 0.6 }), doorX - 0.02, doorY, z + doorW / 2 - 0.012, {});
      });
      // puerta 2: espejo
      const mz = centers[2];
      addBox(root, 0.036, doorH, doorW, M.woodDark, doorX, doorY, mz, { cast: false, receive: true });
      const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.035, metalness: 1.0, envMapIntensity: 1.0 });
      shinyMats.push(mirrorMat);
      const mirror = addPlane(root, 0.60, 2.19, mirrorMat, doorX - 0.021, doorY, mz, { ry: -PI / 2 });
      mirrorMeshes.push(mirror);
      // marco interior del espejo
      addBox(root, 0.02, 2.21, 0.022, M.gold, doorX - 0.022, doorY, mz - 0.312, {});
      addBox(root, 0.02, 2.21, 0.022, M.gold, doorX - 0.022, doorY, mz + 0.312, {});
      addBox(root, 0.02, 0.022, 0.64, M.gold, doorX - 0.022, doorY + 1.106, mz, {});
      addBox(root, 0.02, 0.022, 0.64, M.gold, doorX - 0.022, doorY - 1.106, mz, {});
      // tiradores
      const handleZ = [-2.42, -2.28, -0.93, -0.786];
      handleZ.forEach(function (hz) {
        addBox(root, 0.022, 0.54, 0.024, M.blackMetal, 3.327, 1.28, hz, { cast: false });
        addBox(root, 0.03, 0.035, 0.035, M.gold, 3.327, 1.545, hz, {});
        addBox(root, 0.03, 0.035, 0.035, M.gold, 3.327, 1.015, hz, {});
        [1.50, 1.06].forEach(function (hy) { addBox(root, 0.035, 0.024, 0.024, M.blackMetal, 3.345, hy, hz, {}); });
      });
      // tira LED superior + halo
      addBox(root, 0.022, 0.02, 2.96, M.warm, 3.343, 2.49, cz, {});
      addGlowPlane(root, 0xffc98a, 3.25, 0.5, 3.335, 2.47, cz, 0, -PI / 2, 0.16);
      // cajas y maleta encima del armario
      addRounded(root, 0.46, 0.30, 0.62, 0.02, M.fabricGrey, 3.69, 2.70, -2.52, { cast: true });
      addRounded(root, 0.47, 0.035, 0.64, 0.015, M.fabricGreyDark, 3.69, 2.862, -2.52, { cast: false });
      addBox(root, 0.012, 0.05, 0.14, M.leather, 3.452, 2.74, -2.52, {});
      addRounded(root, 0.42, 0.26, 0.55, 0.02, M.cream, 3.70, 2.68, -1.78, { cast: true });
      addRounded(root, 0.43, 0.035, 0.57, 0.015, M.fabricGrey, 3.70, 2.822, -1.78, { cast: false });
      addBox(root, 0.012, 0.045, 0.12, M.gold, 3.482, 2.70, -1.78, {});
      // maleta
      addRounded(root, 0.42, 0.50, 0.68, 0.04, M.leather, 3.69, 2.795, -0.60, { cast: true });
      addBox(root, 0.43, 0.02, 0.69, M.gold, 3.69, 2.80, -0.60, {});
      addTorus(root, 0.10, 0.016, M.leather, 3.69, 3.06, -0.60, { arc: PI, ts: 18, rs: 6 });
      addBox(root, 0.025, 0.055, 0.06, M.gold, 3.47, 2.80, -0.78, {});
      addBox(root, 0.025, 0.055, 0.06, M.gold, 3.47, 2.80, -0.42, {});
      // pegatinas
      addPlane(root, 0.15, 0.09, basic({ map: T.poster('neon'), toneMapped: false }), 3.476, 2.88, -0.66, { ry: -PI / 2 });
      addCyl(root, 0.035, 0.035, 0.004, basic({ color: 0xffd166, toneMapped: false }), 3.476, 2.72, -0.48, { rz: PI / 2, seg: 18 });
    })();
    colliders.push({ type: 'aabb', minX: 3.29, maxX: 4.0, minZ: -3.20, maxZ: -0.02 });

    /* ---------------------------------------------------------------------
       CAMA, CABECERO, MESITA Y LUCES HEXAGONALES
       --------------------------------------------------------------------- */
    (function buildBed() {
      // estructura y patas
      addBox(root, 2.08, 0.18, 1.62, M.woodDark, 2.87, 0.15, 1.28, { cast: true, receive: true });
      addBox(root, 1.9, 0.07, 1.42, M.matteBlack, 2.9, 0.035, 1.28, {});
      // luz bajo la cama
      addBox(root, 0.02, 0.02, 1.54, M.purple, 1.822, 0.072, 1.28, {});
      addBox(root, 1.98, 0.02, 0.02, M.purple, 2.87, 0.072, 0.462, {});
      addGlowPlane(root, 0x8a5cff, 2.6, 2.1, 2.75, 0.014, 1.28, -PI / 2, 0, 0.2);
      // colchón
      addRounded(root, 2.02, 0.24, 1.50, 0.07, M.fabricWhite, 2.86, 0.38, 1.28, { cast: true, receive: true, seg: 3 });
      // edredón
      addRounded(root, 1.50, 0.14, 1.60, 0.055, M.fabricNavy, 2.59, 0.512, 1.28, { cast: true, receive: true, seg: 3 });
      addRounded(root, 0.16, 0.06, 1.58, 0.028, M.fabricMid, 3.29, 0.552, 1.28, { cast: false, seg: 2 });
      // pliegues suaves
      addRounded(root, 0.045, 0.026, 1.42, 0.012, M.fabricNavyDark, 2.42, 0.582, 1.27, { ry: 0.06, seg: 2 });
      addRounded(root, 0.04, 0.022, 1.3, 0.01, M.fabricNavyDark, 2.82, 0.582, 1.31, { ry: -0.05, seg: 2 });
      // manta al pie de la cama
      addRounded(root, 0.44, 0.05, 1.64, 0.02, M.fabricMustard, 2.04, 0.588, 1.28, { cast: true, receive: true, seg: 2 });
      addBox(root, 0.035, 0.052, 1.6, M.fabricWhite, 1.94, 0.59, 1.28, {});
      addBox(root, 0.035, 0.052, 1.6, M.fabricWhite, 2.13, 0.59, 1.28, {});
      // tiras de flecos
      for (let i = 0; i < 11; i++) addCyl(root, 0.006, 0.004, 0.12, M.fabricMustard, 1.80, 0.555, 0.52 + i * 0.152, { rz: 0.15, seg: 5 });
      // almohadas
      addRounded(root, 0.46, 0.17, 0.64, 0.075, M.fabricWhite, 3.47, 0.60, 1.00, { rz: 0.28, cast: true, seg: 3 });
      addRounded(root, 0.46, 0.17, 0.64, 0.075, M.fabricWhite, 3.47, 0.60, 1.56, { rz: 0.28, cast: true, seg: 3 });
      addRounded(root, 0.15, 0.35, 0.35, 0.06, M.fabricMustard, 3.25, 0.69, 1.28, { rz: -0.30, ry: 0.05, cast: true, seg: 3 });
      // cabecero acolchado en vertical
      addBox(root, 0.06, 0.98, 1.74, M.fabricNavyDark, 3.955, 0.88, 1.28, { cast: true, receive: true });
      for (let i = 0; i < 5; i++) {
        addRounded(root, 0.105, 0.94, 0.305, 0.046, M.velvetHead, 3.895, 0.885, 1.28 + (i - 2) * 0.322, { cast: true, seg: 3 });
      }
      addBox(root, 0.02, 0.02, 1.62, M.cyan, 3.935, 1.372, 1.28, {});
      addGlowPlane(root, 0x607cff, 2.5, 1.5, 3.978, 1.62, 1.28, 0, -PI / 2, 0.16);
      addGlow(root, 0x4de8ff, 0.28, 3.82, 1.38, 0.56, 0.16);
      addGlow(root, 0x4de8ff, 0.28, 3.82, 1.38, 2.0, 0.16);

      // Mesita de noche
      const nx = 3.65, nz = 2.57;
      addBox(root, 0.58, 0.40, 0.52, M.woodDark, nx, 0.34, nz, { cast: true, receive: true });
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { addCyl(root, 0.018, 0.022, 0.14, M.blackMetal, nx + sx * 0.24, 0.07, nz + sz * 0.2, { seg: 10 }); }); });
      addBox(root, 0.62, 0.032, 0.56, M.woodDark, nx, 0.556, nz, { cast: true, receive: true });
      for (let i = 0; i < 2; i++) {
        addBox(root, 0.018, 0.16, 0.47, M.woodDoor, 3.352, 0.42 - i * 0.175, nz, {});
        addBox(root, 0.02, 0.018, 0.15, M.gold, 3.338, 0.42 - i * 0.175, nz, {});
      }
      const topN = 0.572;
      // Lámpara de seta
      addCyl(root, 0.055, 0.065, 0.024, M.ceramic, 3.82, topN + 0.012, 2.74, { seg: 20 });
      addCyl(root, 0.022, 0.022, 0.13, M.ceramic, 3.82, topN + 0.085, 2.74, { seg: 14 });
      addSphere(root, 0.10, basic({ color: 0xffc78a, toneMapped: false }), 3.82, topN + 0.155, 2.74, { thetaStart: 0, thetaLen: PI / 2, ws: 22, hs: 10 });
      addGlow(root, 0xffc07a, 0.26, 3.82, topN + 0.14, 2.74, 0.28);
      // Móvil
      const ph = new THREE.Group(); ph.position.set(3.50, topN + 0.007, 2.43); ph.rotation.y = 0.35; root.add(ph);
      addRounded(ph, 0.075, 0.011, 0.155, 0.006, M.plasticBlack, 0, 0, 0, { seg: 2 });
      addPlane(ph, 0.066, 0.142, basic({ map: T.phoneScreen(), toneMapped: false }), 0, 0.0065, 0, { rx: -PI / 2 });
      // Libros
      addBox(root, 0.15, 0.026, 0.21, std({ color: 0x2f6f79, roughness: 0.82 }), 3.63, topN + 0.013, 2.39, { ry: 0.08, cast: true });
      addBox(root, 0.14, 0.022, 0.19, std({ color: 0xd06a5a, roughness: 0.82 }), 3.63, topN + 0.037, 2.39, { ry: -0.05, cast: true });
      addGlowPlane(root, 0xffb86b, 1.0, 0.8, 3.60, 1.35, 2.57, 0, -PI / 2, 0.18);

      // Luces hexagonales RGB en la pared derecha
      const hg = new THREE.Group(); hg.position.set(3.972, 2.08, 1.42); hg.rotation.y = -PI / 2; root.add(hg);
      addGlowPlane(hg, 0x8a5cff, 1.25, 0.85, 0, 0.08, 0.002, 0, 0, 0.24);
      const R = 0.185, RI = 0.148;
      function hexPts(r, cx, cy) { const a = []; for (let i = 0; i < 6; i++) { const ang = PI / 3 * i; a.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]); } return a; }
      const hexCols = [0x4de8ff, 0xff4fc8, 0x9a7bff, 0xffb84d, 0x4de8ff];
      const hexPos = [[0, 0], [-0.278, 0], [0.278, 0], [-0.139, 0.1605], [0.139, 0.1605]];
      hexPos.forEach(function (p, i) {
        const outer = new THREE.Shape(); hexPts(R, p[0], p[1]).forEach(function (pt, k) { if (k === 0) outer.moveTo(pt[0], pt[1]); else outer.lineTo(pt[0], pt[1]); }); outer.closePath();
        const hole = new THREE.Path(); hexPts(RI, p[0], p[1]).reverse().forEach(function (pt, k) { if (k === 0) hole.moveTo(pt[0], pt[1]); else hole.lineTo(pt[0], pt[1]); }); hole.closePath(); outer.holes.push(hole);
        const ring = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.016, bevelEnabled: false, curveSegments: 1 }), basic({ color: hexCols[i], toneMapped: false }));
        ring.position.z = 0.014; hg.add(ring);
        const plate = new THREE.Shape(); hexPts(R - 0.004, p[0], p[1]).forEach(function (pt, k) { if (k === 0) plate.moveTo(pt[0], pt[1]); else plate.lineTo(pt[0], pt[1]); }); plate.closePath();
        const back = new THREE.Mesh(new THREE.ExtrudeGeometry(plate, { depth: 0.012, bevelEnabled: false, curveSegments: 1 }), M.plasticBlack);
        hg.add(back);
      });
      addGlow(hg, 0x8a6bff, 0.85, 0, 0.08, 0.12, 0.07, { depthTest: false });
    })();
    colliders.push({ type: 'aabb', minX: 1.78, maxX: 4.0, minZ: 0.42, maxZ: 2.15 });
    colliders.push({ type: 'aabb', minX: 3.33, maxX: 4.0, minZ: 2.27, maxZ: 2.88 });

    /* ---------------------------------------------------------------------
       MUEBLE CONSOLA, TOCADISCOS, LAVA LAMP Y PÓSTERS
       --------------------------------------------------------------------- */
    let lavaBlobs = [];
    (function buildConsole() {
      const cx = -2.10, cz = -3.29, topY = 0.7625;
      addBox(root, 1.66, 0.56, 0.38, M.matteBlack, cx, 0.44, cz, { cast: true, receive: true });
      addBox(root, 1.72, 0.035, 0.44, M.woodWalnut, cx, 0.745, -3.27, { cast: true, receive: true });
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { addBox(root, 0.035, 0.17, 0.035, M.blackMetal, cx + sx * 0.76, 0.085, -3.27 + sz * 0.15, { cast: true }); }); });
      // puertas
      [-2.51, -1.69].forEach(function (dx, i) {
        addBox(root, 0.77, 0.50, 0.022, M.woodDoor, dx, 0.44, -3.090, { receive: true });
        for (let k = -2; k <= 2; k++) addBox(root, 0.024, 0.44, 0.012, M.woodDark, dx + k * 0.125, 0.44, -3.075, {});
        addBox(root, 0.014, 0.27, 0.02, M.gold, dx + (i === 0 ? 0.33 : -0.33), 0.45, -3.066, {});
      });
      addBox(root, 0.02, 0.56, 0.30, M.matteBlack, cx, 0.44, -3.28, {});
      // Tocadiscos
      const tx = -2.60, tz = -3.28;
      addRounded(root, 0.44, 0.075, 0.33, 0.02, M.woodDark, tx, topY + 0.038, tz, { cast: true, seg: 2 });
      addBox(root, 0.42, 0.012, 0.31, M.darkMetal, tx, topY + 0.079, tz, {});
      addCyl(root, 0.135, 0.135, 0.018, M.plasticBlack, tx - 0.035, topY + 0.094, tz, { seg: 36, cast: true });
      const recGroup = new THREE.Group(); recGroup.position.set(tx - 0.035, topY + 0.1045, tz); root.add(recGroup);
      const recTex = T.recordLabel();
      const rec = new THREE.Mesh(new THREE.CircleGeometry(0.127, 40), std({ map: recTex, roughness: 0.3, metalness: 0.3 }));
      rec.rotation.x = -PI / 2; recGroup.add(rec);
      updaters.push(function (t, dt) { recGroup.rotation.y += dt * 2.4; });
      addCyl(root, 0.006, 0.006, 0.02, M.chrome, tx - 0.035, topY + 0.115, tz, { seg: 8 });
      // brazo y mandos
      addCyl(root, 0.024, 0.028, 0.035, M.blackMetal, tx + 0.175, topY + 0.10, tz + 0.10, { seg: 14 });
      tubeBetween(root, v(tx + 0.175, topY + 0.12, tz + 0.10), v(tx + 0.045, topY + 0.125, tz - 0.055), 0.008, M.chrome, 8);
      addCyl(root, 0.022, 0.022, 0.05, M.plasticBlack, tx + 0.195, topY + 0.122, tz + 0.125, { rz: PI / 2, seg: 12 });
      addCyl(root, 0.013, 0.013, 0.02, M.chrome, tx + 0.045, topY + 0.115, tz - 0.055, { seg: 10 });
      addCyl(root, 0.02, 0.02, 0.012, M.gold, tx + 0.17, topY + 0.085, tz - 0.12, { seg: 14 });
      addCyl(root, 0.014, 0.014, 0.012, M.cyanSoft, tx - 0.17, topY + 0.085, tz + 0.12, { seg: 14 });
      addGlow(root, 0x4de8ff, 0.13, tx - 0.17, topY + 0.09, tz + 0.12, 0.2);
      // Fundas de vinilo apiladas
      const vx = -2.04, vz = -3.29;
      const sleeveCols = [0x1b2b4d, 0xd05b57, 0xd9c9a8, 0x2e7772];
      for (let i = 0; i < 4; i++) {
        addRounded(root, 0.32, 0.028, 0.32, 0.008, std({ color: sleeveCols[i], roughness: 0.75 }), vx + (i % 2) * 0.012, topY + 0.015 + i * 0.03, vz + (i % 2) * 0.01, { ry: (i - 1.5) * 0.07, cast: i === 3 });
      }
      addCyl(root, 0.15, 0.15, 0.007, M.plasticBlack, vx + 0.07, topY + 0.123, vz - 0.05, { seg: 30 });
      addCyl(root, 0.045, 0.045, 0.009, std({ color: 0xe7b84a, roughness: 0.5 }), vx + 0.07, topY + 0.124, vz - 0.05, { seg: 20 });
      // Lava lamp
      const lx = -1.50, lz = -3.30;
      addCyl(root, 0.045, 0.075, 0.085, M.blackMetal, lx, topY + 0.043, lz, { seg: 20, cast: true });
      addCyl(root, 0.062, 0.07, 0.018, M.gold, lx, topY + 0.088, lz, { seg: 20 });
      const lavaGlass = new THREE.MeshPhysicalMaterial({ color: 0x8a4ee6, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 0.5 });
      addCyl(root, 0.043, 0.055, 0.25, lavaGlass, lx, topY + 0.094 + 0.125, lz, { seg: 22 });
      const blobMats = [basic({ color: 0xff6a3d, toneMapped: false }), basic({ color: 0xff3f95, toneMapped: false }), basic({ color: 0xffb64a, toneMapped: false }), basic({ color: 0xff6a3d, toneMapped: false }), basic({ color: 0xff3f95, toneMapped: false })];
      for (let i = 0; i < 5; i++) {
        const blob = addSphere(root, 0.021 + (i % 2) * 0.007, blobMats[i], lx, topY + 0.14 + i * 0.04, lz, { ws: 12, hs: 8 });
        blob.userData.baseY = topY + 0.14 + i * 0.04;
        blob.userData.phase = i * 1.7;
        blob.userData.speed = 0.7 + (i % 3) * 0.25;
        blob.userData.range = 0.04 + (i % 2) * 0.02;
        lavaBlobs.push(blob);
      }
      addCyl(root, 0.038, 0.05, 0.045, M.gold, lx, topY + 0.094 + 0.25 + 0.02, lz, { seg: 20 });
      addCyl(root, 0.02, 0.03, 0.025, M.blackMetal, lx, topY + 0.094 + 0.25 + 0.052, lz, { seg: 16 });
      addGlow(root, 0xff7a4d, 0.30, lx, topY + 0.24, lz + 0.10, 0.24);
      updaters.push(function (t) {
        for (let i = 0; i < lavaBlobs.length; i++) {
          const b = lavaBlobs[i], u = b.userData;
          b.position.y = u.baseY + Math.sin(t * u.speed + u.phase) * u.range;
          b.position.x = lx + Math.sin(t * 0.6 + u.phase * 2) * 0.018;
          b.position.z = lz + Math.cos(t * 0.5 + u.phase) * 0.016;
          b.scale.setScalar(0.85 + 0.25 * Math.sin(t * 1.1 + u.phase));
        }
      });

      // Pósters sobre la consola
      addPoster(T.poster('neon'), 0.78, 1.14, -2.28, 1.83, -3.492, 0, M.matteBlack);
      addPoster(T.poster('levelup'), 0.44, 0.64, -1.51, 1.86, -3.492, 0, M.woodLight);
    })();
    colliders.push({ type: 'aabb', minX: -2.98, maxX: -1.22, minZ: -3.5, maxZ: -3.04 });

    /* ---------------------------------------------------------------------
       PLANTA GRANDE (esquina trasera derecha)
       --------------------------------------------------------------------- */
    (function buildBigPlant() {
      const px = 2.82, pz = -3.03;
      // cesto
      const pts = [new THREE.Vector2(0.17, 0), new THREE.Vector2(0.21, 0.03), new THREE.Vector2(0.235, 0.18), new THREE.Vector2(0.255, 0.38), new THREE.Vector2(0.245, 0.41), new THREE.Vector2(0.225, 0.41)];
      const basket = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), M.basket);
      basket.position.set(px, 0, pz); basket.castShadow = true; basket.receiveShadow = true; root.add(basket);
      addTorus(root, 0.252, 0.015, std({ color: 0x8d6e4d, roughness: 0.9 }), px, 0.39, pz, { rx: PI / 2, rs: 8, ts: 30 });
      addTorus(root, 0.232, 0.012, std({ color: 0x8d6e4d, roughness: 0.9 }), px, 0.18, pz, { rx: PI / 2, rs: 8, ts: 30 });
      addCyl(root, 0.225, 0.225, 0.02, M.soil, px, 0.395, pz, { seg: 24 });

      function makeLeafGeometry(length, width, bend, twist) {
        const seg = 10, cols = 3;
        const pos = [], uv = [], idx = [];
        for (let i = 0; i <= seg; i++) {
          const t = i / seg;
          const w = width * Math.pow(Math.sin(PI * (0.06 + t * 0.9)), 0.5) * (1 - 0.25 * t);
          const y = t * length;
          const zc = bend * Math.pow(t, 2.0) + Math.sin(t * PI) * bend * 0.12;
          const tw = twist * t;
          for (let c = 0; c < cols; c++) {
            const f = c - 1;
            const xLoc = f * w;
            const ridge = c === 1 ? 0.016 * (width / 0.085) * (0.4 + t) : 0;
            const rx = Math.cos(tw) * xLoc;
            const rz = Math.sin(tw) * xLoc;
            pos.push(rx, y, zc + rz + ridge);
            uv.push(c / 2, t);
          }
        }
        for (let i = 0; i < seg; i++) {
          for (let c = 0; c < cols - 1; c++) {
            const a = i * cols + c, b = a + 1, c2 = a + cols, d = c2 + 1;
            idx.push(a, c2, b, b, c2, d);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx); geo.computeVertexNormals();
        return geo;
      }
      const leafCols = [0x2f7047, 0x3a8252, 0x28603d, 0x478d5a, 0x35784c];
      const rnd = T.mulberry32(1717);
      for (let i = 0; i < 17; i++) {
        const mat = std({ color: leafCols[i % leafCols.length], roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide });
        const len = 0.66 + rnd() * 0.58;
        const wid = 0.065 + rnd() * 0.04;
        const bend = 0.10 + rnd() * 0.24;
        const geo = makeLeafGeometry(len, wid, bend, (rnd() - 0.5) * 0.7);
        const leaf = new THREE.Mesh(geo, mat);
        const baseAngle = i * 2.39996 + 0.2;
        leaf.position.set(px + Math.cos(baseAngle) * 0.04, 0.40, pz + Math.sin(baseAngle) * 0.04);
        leaf.rotation.y = baseAngle + PI / 2;
        leaf.rotation.x = 0.0;
        leaf.castShadow = true;
        root.add(leaf);
      }
      addGlow(root, 0x3fa05a, 0.25, px, 0.7, pz, 0.05);
    })();
    colliders.push({ type: 'circle', x: 2.82, z: -3.03, r: 0.30 });

    /* ---------------------------------------------------------------------
       PUF / BEANBAG Y MANDO
       --------------------------------------------------------------------- */
    (function buildBeanbag() {
      const bx = 0.32, bz = 2.62;
      const pts = [
        new THREE.Vector2(0.04, 0.0), new THREE.Vector2(0.30, 0.0), new THREE.Vector2(0.42, 0.042), new THREE.Vector2(0.476, 0.13),
        new THREE.Vector2(0.482, 0.225), new THREE.Vector2(0.45, 0.32), new THREE.Vector2(0.392, 0.405), new THREE.Vector2(0.30, 0.475),
        new THREE.Vector2(0.19, 0.522), new THREE.Vector2(0.075, 0.542), new THREE.Vector2(0.012, 0.538)
      ];
      const bag = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), M.fabricGrey);
      bag.position.set(bx, 0, bz); bag.scale.set(1.0, 1.0, 0.96); bag.castShadow = true; bag.receiveShadow = true; root.add(bag);
      const piping = std({ color: 0x35b9c9, roughness: 0.8 });
      addTorus(root, 0.472, 0.010, piping, bx, 0.172, bz, { rx: PI / 2, rs: 8, ts: 48 });
      addTorus(root, 0.405, 0.0075, std({ color: 0x2fa6b5, roughness: 0.85 }), bx, 0.382, bz, { rx: PI / 2, rs: 8, ts: 42 });
      // pliegues suaves que salen del centro
      for (let i = 0; i < 5; i++) {
        const a = i * PI * 2 / 5 + 0.35;
        const p0 = v(bx + Math.cos(a) * 0.045, 0.546, bz + Math.sin(a) * 0.043);
        const p1 = v(bx + Math.cos(a) * 0.17, 0.516, bz + Math.sin(a) * 0.162);
        const p2 = v(bx + Math.cos(a) * 0.30, 0.452, bz + Math.sin(a) * 0.286);
        const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
        const fold = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.012, 6, false), M.fabricGreyDark);
        fold.castShadow = false; root.add(fold);
      }
      addSphere(root, 0.042, M.fabricGreyDark, bx, 0.534, bz, { sy: 0.35 });
      // mando sobre el puff
      const cg = new THREE.Group(); cg.position.set(bx - 0.02, 0.55, bz - 0.05); cg.rotation.set(-0.14, 0.55, 0.06); root.add(cg);
      addRounded(cg, 0.23, 0.055, 0.115, 0.028, M.plasticBlack, 0, 0, 0, { cast: true, seg: 3 });
      [-1, 1].forEach(function (s) {
        addRounded(cg, 0.068, 0.062, 0.13, 0.03, M.plasticBlack, s * 0.092, -0.006, 0.062, { ry: s * 0.42, cast: true, seg: 2 });
        addCyl(cg, 0.021, 0.021, 0.02, M.plasticBlack, s * 0.047, 0.035, 0.004, { seg: 14 });
        addCyl(cg, 0.017, 0.017, 0.008, M.cyanSoft, s * 0.047, 0.047, 0.004, { seg: 14 });
      });
      addBox(cg, 0.05, 0.012, 0.016, M.plasticBlack, -0.064, 0.034, 0.002, {});
      addBox(cg, 0.016, 0.012, 0.05, M.plasticBlack, -0.064, 0.034, 0.002, {});
      const btnCols = [0x4de8ff, 0xff5c7a, 0xffd166, 0x49ff9a]; // A, B, X, Y
      [[0.056, -0.014], [0.056, 0.014], [0.074, 0.0], [0.038, 0.0]].forEach(function (p, i) {
        addCyl(cg, 0.011, 0.011, 0.012, basic({ color: btnCols[i], toneMapped: false }), p[0] + 0.006, 0.035, p[1], { seg: 12 });
      });
      addSphere(cg, 0.01, M.whiteGlow, 0, 0.034, -0.012, {});
      addBox(cg, 0.05, 0.02, 0.02, M.leatherAccent, 0, 0.035, -0.052, {});
    })();
    colliders.push({ type: 'circle', x: 0.32, z: 2.62, r: 0.47 });

    /* ---------------------------------------------------------------------
       MINI NEVERA (esquina delantera izquierda)
       --------------------------------------------------------------------- */
    (function buildFridge() {
      const fx = -3.62, fz = 3.165;
      const fw = 0.52, fh = 0.82, fd = 0.47;
      const topY = 0.04 + fh;
      // paneles exteriores (nevera hueca para ver el interior)
      addBox(root, fw, 0.06, fd, M.plasticBlack, fx, topY - 0.03, fz, { cast: true });
      addBox(root, 0.03, fh, fd, M.plasticBlack, fx - fw / 2 + 0.015, 0.45, fz, { cast: true });
      addBox(root, 0.03, fh, fd, M.plasticBlack, fx + fw / 2 - 0.015, 0.45, fz, { cast: true });
      addBox(root, fw, fh, 0.03, M.plasticBlack, fx, 0.45, fz + fd / 2 - 0.015, { cast: false });
      addBox(root, fw, 0.07, fd, M.plasticBlack, fx, 0.075, fz, { cast: true });
      // patas
      [-0.2, 0.2].forEach(function (dx) { [-0.17, 0.17].forEach(function (dz) { addCyl(root, 0.025, 0.03, 0.045, M.plasticBlack, fx + dx, 0.022, fz + dz, { seg: 10 }); }); });
      // revestimiento interior claro
      const innerMat = std({ color: 0xf2f3f7, roughness: 0.55, emissive: 0xffe9c8, emissiveIntensity: 0.45 });
      addBox(root, fw - 0.08, fh - 0.11, 0.012, innerMat, fx, 0.45, fz + fd / 2 - 0.036, {});
      addBox(root, 0.012, fh - 0.11, fd - 0.05, innerMat, fx - fw / 2 + 0.036, 0.45, fz, {});
      addBox(root, 0.012, fh - 0.11, fd - 0.05, innerMat, fx + fw / 2 - 0.036, 0.45, fz, {});
      addBox(root, fw - 0.08, 0.012, fd - 0.05, innerMat, fx, 0.792, fz, {});
      // luz interior
      addBox(root, 0.34, 0.014, 0.025, M.whiteGlow, fx, 0.784, fz - 0.05, {});
      addBox(root, 0.012, 0.64, 0.012, M.cyanSoft, fx - 0.245 + 0.052, 0.46, fz - 0.1, {});
      addGlow(root, 0xbfefff, 0.55, fx, 0.5, fz - 0.17, 0.24, { depthTest: false });
      // baldas
      [0.31, 0.57].forEach(function (sy) {
        addBox(root, 0.40, 0.012, 0.33, M.glassFridge, fx, sy, fz + 0.02, {});
        addBox(root, 0.40, 0.016, 0.014, M.plasticBlack, fx, sy - 0.004, fz - 0.146, {});
      });
      // latas y botellas
      const canMat = std({ map: T.canLabel(), metalness: 0.5, roughness: 0.34 });
      const capMat = M.chrome;
      function addCanWorld(x, y, z, h) {
        addCyl(root, 0.031, 0.031, h, canMat, x, y + h / 2, z, { seg: 14 });
        addCyl(root, 0.028, 0.031, 0.008, capMat, x, y + h + 0.002, z, { seg: 14 });
      }
      [0.09, 0.322, 0.582].forEach(function (sy, row) {
        for (let i = 0; i < 4; i++) {
          const x = fx - 0.165 + i * 0.11;
          addCanWorld(x, sy, fz + 0.015, 0.12);
          if (i % 2 === 0) addCanWorld(x + 0.055, sy, fz + 0.085, 0.12);
        }
      });
      // puerta: marco + cristal
      const doorZ = fz - fd / 2 - 0.012;
      addBox(root, fw, 0.055, 0.034, M.plasticBlack, fx, topY - 0.035, doorZ, { cast: true });
      addBox(root, fw, 0.055, 0.034, M.plasticBlack, fx, 0.105, doorZ, { cast: true });
      addBox(root, 0.055, fh - 0.06, 0.034, M.plasticBlack, fx - fw / 2 + 0.0275, 0.45, doorZ, { cast: true });
      addBox(root, 0.055, fh - 0.06, 0.034, M.plasticBlack, fx + fw / 2 - 0.0275, 0.45, doorZ, { cast: true });
      addPlane(root, fw - 0.105, fh - 0.135, M.glassFridge, fx, 0.45, doorZ - 0.001, { ry: PI });
      // tirador
      addBox(root, 0.024, 0.36, 0.022, M.blackMetal, fx + fw / 2 - 0.085, 0.47, doorZ - 0.035, {});
      addBox(root, 0.018, 0.022, 0.04, M.blackMetal, fx + fw / 2 - 0.085, 0.615, doorZ - 0.016, {});
      addBox(root, 0.018, 0.022, 0.04, M.blackMetal, fx + fw / 2 - 0.085, 0.325, doorZ - 0.016, {});
      // imanes / pegatinas en el cristal
      const stickerMat = basic({ color: 0xff4fc8, toneMapped: false });
      addCyl(root, 0.036, 0.036, 0.004, stickerMat, fx - 0.13, 0.69, doorZ - 0.007, { rx: PI / 2, seg: 20 });
      addCyl(root, 0.022, 0.022, 0.005, basic({ color: 0x4de8ff, toneMapped: false }), fx - 0.13, 0.69, doorZ - 0.01, { rx: PI / 2, seg: 16 });
      addCyl(root, 0.032, 0.032, 0.004, basic({ color: 0xffd166, toneMapped: false }), fx + 0.11, 0.24, doorZ - 0.007, { rx: PI / 2, seg: 20 });
      addCyl(root, 0.018, 0.018, 0.005, basic({ color: 0x49d17f, toneMapped: false }), fx + 0.11, 0.24, doorZ - 0.01, { rx: PI / 2, seg: 16 });
      // tapa superior redondeada
      addRounded(root, fw + 0.01, 0.04, fd + 0.01, 0.016, M.plasticBlack, fx, topY + 0.02, fz, { cast: true });
      const topF = topY + 0.04;
      // vasos de fideos y snacks encima
      function cupNoodles(x, z, col) {
        addCyl(root, 0.055, 0.04, 0.095, std({ color: 0xf0eadf, roughness: 0.6 }), x, topF + 0.048, z, { seg: 20, cast: true });
        addCyl(root, 0.056, 0.054, 0.032, std({ color: col, roughness: 0.55 }), x, topF + 0.05, z, { seg: 20 });
        addCyl(root, 0.057, 0.057, 0.012, std({ color: 0xe2b64d, roughness: 0.3, metalness: 0.5 }), x, topF + 0.1, z, { seg: 20 });
      }
      cupNoodles(-3.76, 3.12, 0xd94b4b);
      cupNoodles(-3.64, 3.2, 0x2f6fb5);
      addBox(root, 0.075, 0.1, 0.022, std({ color: 0x323a52, roughness: 0.4 }), -3.50, topF + 0.06, 3.25, { ry: -0.5, rz: 0.06, cast: true });
      addPlane(root, 0.06, 0.08, basic({ color: 0x4de8ff, toneMapped: false }), -3.50, topF + 0.06, 3.25 - 0.012, { ry: -0.5 });
    })();
    colliders.push({ type: 'aabb', minX: -3.91, maxX: -3.33, minZ: 2.86, maxZ: 3.5 });

    /* ---------------------------------------------------------------------
       PUERTA, FELPUDO, MONOPATÍN, PERCHERO, LÁMPARA DE PIE Y CUADROS
       --------------------------------------------------------------------- */
    (function buildFrontWall() {
      // Puerta
      const dx = -2.26, wallZ = 3.5;
      addBox(root, 0.92, 2.12, 0.045, M.woodDoor, dx, 1.06, wallZ - 0.045, { receive: true });
      addBox(root, 1.05, 0.07, 0.075, M.woodDark, dx, 2.155, wallZ - 0.035, {});
      addBox(root, 0.07, 2.17, 0.075, M.woodDark, dx - 0.49, 1.085, wallZ - 0.035, {});
      addBox(root, 0.07, 2.17, 0.075, M.woodDark, dx + 0.49, 1.085, wallZ - 0.035, {});
      // paneles
      addBox(root, 0.74, 0.68, 0.01, M.woodDark, dx, 1.63, wallZ - 0.073, {});
      addBox(root, 0.74, 0.06, 0.016, M.woodDoor, dx, 1.97, wallZ - 0.075, {});
      addBox(root, 0.74, 0.06, 0.016, M.woodDoor, dx, 1.29, wallZ - 0.075, {});
      addBox(root, 0.74, 0.78, 0.01, M.woodDark, dx, 0.78, wallZ - 0.073, {});
      addBox(root, 0.74, 0.06, 0.016, M.woodDoor, dx, 1.17, wallZ - 0.075, {});
      addBox(root, 0.74, 0.06, 0.016, M.woodDoor, dx, 0.39, wallZ - 0.075, {});
      // manilla
      addCyl(root, 0.034, 0.034, 0.016, M.blackMetal, dx + 0.37, 1.05, wallZ - 0.075, { rx: PI / 2, seg: 20 });
      addBox(root, 0.13, 0.024, 0.028, M.blackMetal, dx + 0.325, 1.05, wallZ - 0.105, {});
      addBox(root, 0.028, 0.024, 0.06, M.blackMetal, dx + 0.38, 1.05, wallZ - 0.092, {});
      addCyl(root, 0.014, 0.014, 0.01, M.blackMetal, dx + 0.37, 0.93, wallZ - 0.078, { rx: PI / 2, seg: 12 });
      // placa "EN PARTIDA"
      addPlane(root, 0.39, 0.122, basic({ map: T.shopSign('EN PARTIDA', '#ff4fc8', false), toneMapped: false }), dx, 1.55, wallZ - 0.079, { ry: PI });
      addCyl(root, 0.012, 0.012, 0.008, M.chrome, dx - 0.13, 1.59, wallZ - 0.083, { rx: PI / 2, seg: 10 });
      addCyl(root, 0.012, 0.012, 0.008, M.chrome, dx + 0.13, 1.59, wallZ - 0.083, { rx: PI / 2, seg: 10 });
      // Felpudo
      addPlane(root, 1.04, 0.52, std({ map: T.doormat(), roughness: 0.98 }), dx, 0.008, 3.04, { rx: -PI / 2, rz: PI, receive: true });

      // Reloj de pared (textura dinámica)
      const clockC = T.cv(256, 256), clockCtx = clockC.getContext('2d');
      const clockTex = new THREE.CanvasTexture(clockC); clockTex.encoding = THREE.sRGBEncoding; clockTex.anisotropy = 4;
      const clkX = -3.62, clkY = 2.10;
      addCyl(root, 0.175, 0.175, 0.045, M.blackMetal, clkX, clkY, 3.473, { rx: PI / 2, seg: 36 });
      addTorus(root, 0.166, 0.012, M.gold, clkX, clkY, 3.448, { rs: 8, ts: 40 });
      addPlane(root, 0.34, 0.34, new THREE.MeshBasicMaterial({ map: clockTex, transparent: true }), clkX, clkY, 3.446, { ry: PI });
      function drawClock(t, force) {
        const d = new Date();
        const c = clockCtx, W = 256, H = 256, cx = 128, cy = 128;
        c.clearRect(0, 0, W, H);
        c.fillStyle = '#0e1016'; c.beginPath(); c.arc(cx, cy, 128, 0, PI * 2); c.fill();
        const fg = c.createRadialGradient(cx, cy, 10, cx, cy, 118);
        fg.addColorStop(0, '#f2ead9'); fg.addColorStop(1, '#cdc2ad');
        c.fillStyle = fg; c.beginPath(); c.arc(cx, cy, 116, 0, PI * 2); c.fill();
        c.strokeStyle = '#2c2a2c'; c.lineCap = 'round';
        for (let i = 0; i < 60; i++) {
          const a = i / 60 * PI * 2, major = i % 5 === 0;
          c.lineWidth = major ? 5 : 2; c.strokeStyle = major ? '#1a1b23' : 'rgba(26,27,35,0.4)';
          c.beginPath(); c.moveTo(cx + Math.sin(a) * (major ? 90 : 98), cy - Math.cos(a) * (major ? 90 : 98)); c.lineTo(cx + Math.sin(a) * 106, cy - Math.cos(a) * 106); c.stroke();
        }
        c.fillStyle = '#1a1b23'; c.font = 'bold 28px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('12', cx, cy - 72); c.fillText('3', cx + 72, cy + 1); c.fillText('6', cx, cy + 73); c.fillText('9', cx - 72, cy + 1);
        c.fillStyle = '#c0394b'; c.font = 'bold 13px Consolas, monospace'; c.fillText('GAMER TIME', cx, cy - 38);
        const sec = d.getSeconds(), min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
        function hand(angle, len, width, col, back) {
          c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.moveTo(cx - Math.sin(angle) * back, cy + Math.cos(angle) * back); c.lineTo(cx + Math.sin(angle) * len, cy - Math.cos(angle) * len); c.stroke();
        }
        hand(hr / 12 * PI * 2, 56, 9, '#161821', 10);
        hand(min / 60 * PI * 2, 84, 6, '#161821', 12);
        hand(sec / 60 * PI * 2, 94, 3, '#e0475b', 18);
        c.fillStyle = '#e0475b'; c.beginPath(); c.arc(cx, cy, 8, 0, PI * 2); c.fill();
        c.fillStyle = '#161821'; c.beginPath(); c.arc(cx, cy, 3.5, 0, PI * 2); c.fill();
        clockTex.needsUpdate = true;
      }
      drawClock(0, true);
      let lastSec = -1;
      updaters.push(function (t) { const s = Math.floor(t); if (s !== lastSec) { lastSec = s; drawClock(t); } });

      // Monopatín apoyado
      (function () {
        const deckC = T.cv(256, 768), dc = deckC.getContext('2d'), rnd = T.mulberry32(99);
        const dg = dc.createLinearGradient(0, 0, 256, 768);
        dg.addColorStop(0, '#ff8a4c'); dg.addColorStop(0.5, '#ff3fa4'); dg.addColorStop(1, '#5c3fd6');
        dc.fillStyle = dg; dc.fillRect(0, 0, 256, 768);
        dc.fillStyle = 'rgba(255,255,255,0.14)'; for (let i = 0; i < 9; i++) { dc.save(); dc.translate(128, 384); dc.rotate(i * 0.35); dc.fillRect(-300, -18, 600, 36); dc.restore(); }
        dc.strokeStyle = '#ffe27a'; dc.lineWidth = 8; T.rrectPath(dc, 16, 16, 224, 736, 90); dc.stroke();
        dc.save(); dc.translate(128, 384); dc.rotate(-PI / 2); dc.textAlign = 'center'; dc.fillStyle = '#ffffff'; dc.font = '900 130px "Arial Black", Impact, sans-serif'; dc.shadowColor = '#3b1170'; dc.shadowBlur = 12; dc.fillText('RIDE', 0, 44); dc.restore();
        dc.fillStyle = '#4de8ff'; dc.font = 'bold 26px Consolas, monospace'; dc.textAlign = 'center'; dc.fillText('★ STREET ★', 128, 130);
        const deckTex = new THREE.CanvasTexture(deckC); deckTex.encoding = THREE.sRGBEncoding;
        const sg = new THREE.Group(); sg.position.set(-1.37, 0.44, 3.38); sg.rotation.set(0.10, 0, 0.12); root.add(sg);
        addPlate(sg, 0.205, 0.82, 0.022, 0.095, M.woodLight, 0, 0, 0, { cast: true });
        const deckMat = std({ map: deckTex, roughness: 0.55, emissive: 0xffffff, emissiveMap: deckTex, emissiveIntensity: 0.12 });
        addPlane(sg, 0.195, 0.80, deckMat, 0, 0, -0.0125, { ry: PI });
        // ejes y ruedas hacia la habitación
        [-0.255, 0.255].forEach(function (wy) {
          addBox(sg, 0.16, 0.035, 0.028, M.blackMetal, 0, wy, -0.045, {});
          addCyl(sg, 0.012, 0.012, 0.22, M.blackMetal, 0, wy, -0.062, { rz: PI / 2, seg: 10 });
          [-0.11, 0.11].forEach(function (wx) {
            addCyl(sg, 0.038, 0.038, 0.032, std({ color: 0xe9e1cf, roughness: 0.55 }), wx, wy, -0.062, { rz: PI / 2, seg: 16 });
            addCyl(sg, 0.019, 0.019, 0.036, M.cyanSoft, wx, wy, -0.062, { rz: PI / 2, seg: 12 });
          });
        });
      })();

      // Perchero con sudadera y gorra
      (function () {
        addBox(root, 0.80, 0.10, 0.035, M.woodOak, -1.32, 1.93, 3.48, {});
        [-1.60, -1.38, -1.14].forEach(function (hx, i) {
          addCyl(root, 0.018, 0.018, 0.10, M.blackMetal, hx, 1.93, 3.43, { rx: PI / 2, seg: 10 });
          addSphere(root, 0.026, M.blackMetal, hx, 1.95, 3.38, {});
        });
        // sudadera colgada
        const hx = -1.42;
        addRounded(root, 0.40, 0.56, 0.115, 0.055, M.hoodie, hx, 1.44, 3.41, { cast: true, seg: 3 });
        addRounded(root, 0.105, 0.50, 0.105, 0.045, M.hoodie, hx - 0.24, 1.48, 3.41, { rz: -0.16, cast: true, seg: 2 });
        addRounded(root, 0.105, 0.50, 0.105, 0.045, M.hoodie, hx + 0.24, 1.48, 3.41, { rz: 0.16, cast: true, seg: 2 });
        addRounded(root, 0.27, 0.13, 0.14, 0.055, M.hoodieDark, hx, 1.75, 3.42, { cast: false, seg: 3 });
        addRounded(root, 0.40, 0.06, 0.12, 0.028, M.hoodieDark, hx, 1.18, 3.41, {});
        addRounded(root, 0.105, 0.06, 0.11, 0.026, M.hoodieDark, hx - 0.28, 1.25, 3.41, { rz: -0.16 });
        addRounded(root, 0.105, 0.06, 0.11, 0.026, M.hoodieDark, hx + 0.28, 1.25, 3.41, { rz: 0.16 });
        // bolsillo y cordones
        addRounded(root, 0.22, 0.15, 0.035, 0.03, M.hoodieDark, hx, 1.31, 3.345, { seg: 2 });
        addCyl(root, 0.006, 0.006, 0.18, M.cream, hx - 0.05, 1.58, 3.345, { seg: 6 });
        addCyl(root, 0.006, 0.006, 0.21, M.cream, hx + 0.05, 1.565, 3.345, { seg: 6 });
        addSphere(root, 0.01, M.cream, hx - 0.05, 1.485, 3.345, {});
        addSphere(root, 0.01, M.cream, hx + 0.05, 1.455, 3.345, {});
        // gorra
        const cx = -1.10, cy = 1.80, cz = 3.44;
        addSphere(root, 0.095, M.pinkCoral, cx, cy, cz, { thetaStart: 0, thetaLen: PI / 2, sy: 0.8, sx: 1, sz: 1.0, ws: 22, hs: 10, cast: true });
        addRounded(root, 0.17, 0.018, 0.12, 0.045, M.pinkCoral, cx - 0.015, cy + 0.005, cz - 0.115, { rx: 0.12, cast: true });
        addSphere(root, 0.016, M.pinkCoral, cx, cy + 0.078, cz, {});
        addSphere(root, 0.012, M.cream, cx, cy + 0.03, cz - 0.094, {});
      })();

      // Lámpara de pie
      (function () {
        const lx = 1.22, lz = 3.12;
        addCyl(root, 0.15, 0.175, 0.028, M.blackMetal, lx, 0.014, lz, { seg: 28, cast: true });
        addCyl(root, 0.016, 0.018, 1.64, M.blackMetal, lx, 0.85, lz, { seg: 12, cast: true });
        const a1 = v(lx, 1.67, lz), a2 = v(lx, 1.93, lz - 0.04), a3 = v(lx - 0.06, 2.03, lz - 0.18), a4 = v(lx - 0.20, 1.97, lz - 0.29);
        tubeBetween(root, a1, a2, 0.015, M.blackMetal); tubeBetween(root, a2, a3, 0.015, M.blackMetal); tubeBetween(root, a3, a4, 0.015, M.blackMetal);
        addSphere(root, 0.025, M.blackMetal, a2.x, a2.y, a2.z, {}); addSphere(root, 0.025, M.blackMetal, a3.x, a3.y, a3.z, {});
        const sx = lx - 0.20, sz = lz - 0.29;
        const shadeMat = basic({ color: 0xffc27d, toneMapped: false, side: THREE.DoubleSide, map: weaveTex });
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.17, 0.23, 28, 1, true), shadeMat);
        shade.position.set(sx, 1.86, sz); shade.castShadow = false; root.add(shade);
        addTorus(root, 0.17, 0.008, M.blackMetal, sx, 1.745, sz, { rx: PI / 2, rs: 8, ts: 30 });
        addSphere(root, 0.05, M.whiteGlow, sx, 1.83, sz, {});
        addGlow(root, 0xffb46b, 0.36, sx, 1.82, sz, 0.30, {});
        // cable
        const cablePts = [v(lx, 0.05, lz + 0.02), v(lx + 0.12, 0.018, lz + 0.08), v(lx + 0.4, 0.012, lz + 0.12), v(lx + 0.7, 0.012, lz + 0.06)];
        const cableCurve = new THREE.CatmullRomCurve3(cablePts);
        const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 30, 0.008, 6, false), M.plasticBlack);
        root.add(cable);
      })();
      colliders.push({ type: 'circle', x: 1.22, z: 3.12, r: 0.19 });

      // Pósters de la pared delantera
      addPoster(T.poster('quote'), 0.62, 0.93, 0.30, 1.96, 3.492, PI, M.matteBlack);
      addPoster(T.poster('cyber'), 0.64, 0.96, 1.86, 1.96, 3.492, PI, M.matteBlack);
    })();

    /* ---------------------------------------------------------------------
       ALFOMBRA, VENTILADOR DE TECHO, POLVO EN SUSPENSIÓN
       --------------------------------------------------------------------- */
    addPlane(root, 4.2, 2.7, M.rug, -0.75, 0.012, -0.15, { rx: -PI / 2, receive: true });

    let fanBlades;
    (function buildCeilingFan() {
      const fx = 0.3, fz = 0.1;
      addCyl(root, 0.055, 0.07, 0.14, M.blackMetal, fx, 3.03, fz, { seg: 16 });
      addCyl(root, 0.018, 0.018, 0.20, M.blackMetal, fx, 2.90, fz, { seg: 12 });
      addCyl(root, 0.115, 0.09, 0.11, std({ color: 0x2a2b33, roughness: 0.45, metalness: 0.6 }), fx, 2.79, fz, { seg: 24, cast: false });
      addCyl(root, 0.10, 0.12, 0.025, M.blackMetal, fx, 2.735, fz, { seg: 24 });
      fanBlades = new THREE.Group(); fanBlades.position.set(fx, 2.77, fz); root.add(fanBlades);
      for (let i = 0; i < 3; i++) {
        const arm = new THREE.Group(); arm.rotation.y = i * PI * 2 / 3; fanBlades.add(arm);
        addBox(arm, 0.15, 0.03, 0.045, M.blackMetal, 0.15, 0.0, 0, {});
        const blade = addRounded(arm, 0.66, 0.022, 0.17, 0.045, M.woodOak, 0.48, -0.005, 0, { seg: 2 });
        blade.rotation.x = 0.12;
      }
      addGlow(root, 0xffe1b8, 0.35, fx, 2.70, fz, 0.50, {});
      updaters.push(function (t) { fanBlades.rotation.y = t * 1.1; });
    })();

    // Polvo en el aire
    const dust = (function () {
      const N = 150, arr = new Float32Array(N * 3), base = new Float32Array(N * 3), rnd = T.mulberry32(777);
      for (let i = 0; i < N; i++) {
        const x = -3.7 + rnd() * 7.4, y = 0.25 + rnd() * 2.5, z = -3.2 + rnd() * 6.4;
        arr[i * 3] = base[i * 3] = x; arr[i * 3 + 1] = base[i * 3 + 1] = y; arr[i * 3 + 2] = base[i * 3 + 2] = z;
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mat = new THREE.PointsMaterial({ map: glowTex, color: 0xffe6c4, size: 0.018, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
      const pts = new THREE.Points(geo, mat); root.add(pts);
      updaters.push(function (t) {
        for (let i = 0; i < N; i++) {
          arr[i * 3] = base[i * 3] + Math.sin(t * 0.17 + i * 1.3) * 0.18;
          arr[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.23 + i * 0.7) * 0.14;
          arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.13 + i * 0.9) * 0.15;
        }
        geo.attributes.position.needsUpdate = true;
      });
      return pts;
    })();

    /* ---------------------------------------------------------------------
       LUCES
       --------------------------------------------------------------------- */
    const hemi = new THREE.HemisphereLight(0x8ea8ff, 0x2c1e18, 0.16);
    scene.add(hemi);
    const amb = new THREE.AmbientLight(0x3a4566, 0.065);
    scene.add(amb);

    const spot = new THREE.SpotLight(0xffe0b8, 0.80, 12, 1.05, 0.9, 1.0);
    spot.position.set(0.25, 2.82, 0.25);
    spot.target.position.set(-0.2, 0, 0.0);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.camera.near = 0.4; spot.shadow.camera.far = 9.0;
    spot.shadow.bias = -0.0006;
    root.add(spot); root.add(spot.target);

    const winSpot = new THREE.SpotLight(0x7fa8ff, 0.44, 16, 0.62, 0.85, 1.0);
    winSpot.position.set(0.95, 2.15, -5.4);
    winSpot.target.position.set(0.3, 0.5, 1.2);
    root.add(winSpot); root.add(winSpot.target);

    function point(hex, intensity, dist, x, y, z) {
      const p = new THREE.PointLight(hex, intensity, dist, 1.0);
      p.position.set(x, y, z); root.add(p); return p;
    }
    const cyanDesk = point(0x55e6ff, 0.62, 4.6, -2.92, 1.42, -0.72);
    const pinkDesk = point(0xff4fc8, 0.32, 3.3, -2.95, 1.15, -0.08);
    const neonLight = point(0xff58c8, 0.32, 2.7, -3.55, 2.40, 0.56);
    const pcLight = point(0x8a6bff, 0.58, 3.1, -3.20, 0.36, 1.17);
    const coveLight = point(0x8b79ff, 0.27, 8.5, 0.0, 2.55, 0.0);
    const fanLight = point(0xffd6a0, 0.32, 8.5, 0.3, 2.55, 0.1);
    const floorLampLight = point(0xffb46b, 0.52, 4.8, 1.02, 1.80, 2.83);
    const nightLampLight = point(0xffc58a, 0.34, 2.8, 3.74, 0.84, 2.68);
    const lavaLight = point(0xff8a5c, 0.28, 2.4, -1.42, 1.08, -3.06);

    // Animaciones dependientes de la luz / materiales
    updaters.push(function (t, dt) {
      const hue = (t * 0.07) % 1;
      if (pcAnimated) {
        for (let i = 0; i < pcAnimated.fanMats.length; i++) {
          const h = (hue + i * 0.18) % 1;
          pcAnimated.fanMats[i].color.setHSL(h, 1, 0.58);
          if (pcAnimated.fanMats[i].emissive) pcAnimated.fanMats[i].emissive.setHSL(h, 1, 0.6);
          pcAnimated.fanGroups[i].rotation.z -= dt * (4.5 + i * 1.2);
        }
      }
      pcLight.color.setHSL(hue, 0.9, 0.6);
      pcLight.intensity = 0.54 + Math.sin(t * 2.2) * 0.08;
      cyanDesk.intensity = 0.60 + Math.sin(t * 1.1) * 0.03;
      neonLight.intensity = 0.31 + Math.sin(t * 9.0) * 0.02;
      fanBlades.rotation.y = t * 1.15;
    });

    /* ---------------------------------------------------------------------
       EL INVITADO DE LA HABITACIÓN (persona del vídeo) + RETRATO ENMARCADO
       --------------------------------------------------------------------- */
    (function addGuestPortrait() {
      const tex = new THREE.TextureLoader().load(window.PERSON_ASSETS ? window.PERSON_ASSETS.portrait : '');
      tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
      const goldFrame = std({ color: 0xc79e58, roughness: 0.3, metalness: 0.88, envMapIntensity: 0.15 });
      const g = new THREE.Group();
      g.position.set(-1.065, 1.935, -3.492);
      root.add(g);
      addBox(g, 0.352, 0.458, 0.024, M.matteBlack, 0, 0, 0.006, {});
      const picMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.24 });
      addPlane(g, 0.295, 0.401, picMat, 0, 0.006, 0.020);
      // marco dorado
      [-1, 1].forEach(function (s) {
        addBox(g, 0.352, 0.031, 0.038, goldFrame, 0, s * 0.214, 0.018, {});
        addBox(g, 0.031, 0.458, 0.038, goldFrame, s * 0.161, 0, 0.018, {});
      });
      addBox(g, 0.352, 0.020, 0.028, goldFrame, 0, -0.242, 0.014, {});
      // placa grabada
      const pc = T.cv(512, 64), px = pc.getContext('2d');
      px.fillStyle = '#191512'; px.fillRect(0, 0, 512, 64);
      px.strokeStyle = '#c79e58'; px.lineWidth = 4; px.strokeRect(4, 4, 504, 56);
      px.fillStyle = '#f1d28c'; px.font = '700 29px "Arial Black", "Bahnschrift", Arial, sans-serif'; px.textAlign = 'center'; px.textBaseline = 'middle';
      px.fillText('INVITADO DE HONOR', 256, 34);
      const pt = new THREE.CanvasTexture(pc); pt.encoding = THREE.sRGBEncoding; pt.anisotropy = 8;
      addBox(g, 0.195, 0.028, 0.012, goldFrame, 0, -0.252, 0.030, {});
      addPlane(g, 0.185, 0.022, new THREE.MeshBasicMaterial({ map: pt, toneMapped: false }), 0, -0.252, 0.0365);
    })();

    let personCtl = null;
    (function addGuest() {
      if (!window.RoomPerson) return;
      personCtl = window.RoomPerson.build(root, {
        x: 1.72, z: -2.42, yaw: -0.30,
        onReady: function () {
          // re-hornear el reflejo del espejo cuando ya se han decodificado las fotos
          setTimeout(function () {
            try { bakeReflections(); } catch (e) { console.warn('reflejo', e); }
          }, 50);
        }
      });
      if (personCtl && personCtl.update) updaters.push(personCtl.update);
      colliders.push({ type: 'circle', x: 1.72, z: -2.42, r: 0.36 });
    })();

    /* ---------------------------------------------------------------------
       REFLEJOS (CubeCamera) Y ACTUALIZACIÓN
       --------------------------------------------------------------------- */
    const cubeRT = new THREE.WebGLCubeRenderTarget(512, { format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    function bakeReflections() {
      const cam = new THREE.CubeCamera(0.1, 95, cubeRT);
      cam.position.set(0.2, 1.65, 0.3);
      root.add(cam);
      mirrorMeshes.forEach(function (m) { m.visible = false; });
      const prevTarget = renderer.getRenderTarget();
      cam.update(renderer, scene);
      renderer.setRenderTarget(prevTarget);
      mirrorMeshes.forEach(function (m) { m.visible = true; });
      root.remove(cam);
      shinyMats.forEach(function (m) {
        m.envMap = cubeRT.texture;
        m.needsUpdate = true;
      });
    }
    bakeReflections();

    let lastT = 0;
    function update(t, dt) {
      // dibujo de pantallas / reloj / teclado / coches / lluvia...
      for (let i = 0; i < updaters.length; i++) updaters[i](t, dt);
      lastT = t;
    }
    // primera actualización para inicializar texturas dinámicas
    update(0, 0.016);

    /* ---------------------------------------------------------------------
       COLISIONES
       --------------------------------------------------------------------- */
    colliders.push({ type: 'aabb', minX: -4.0, maxX: -2.98, minZ: -2.08, maxZ: 0.74 }); // escritorio + cajonera
    colliders.push({ type: 'aabb', minX: -3.88, maxX: -3.29, minZ: 0.94, maxZ: 1.40 }); // torre PC
    colliders.push({ type: 'aabb', minX: -3.82, maxX: -3.40, minZ: 0.88, maxZ: 1.46 }); // refuerzo PC (solapa)

    return {
      root: root,
      colliders: colliders,
      bounds: { minX: ROOM.minX, maxX: ROOM.maxX, minZ: ROOM.minZ, maxZ: ROOM.maxZ },
      cameraStart: { x: 1.15, z: 2.45, yaw: 0.32, pitch: -0.025 },
      update: update,
      hemi: hemi, amb: amb, spot: spot,
      lights: { cyanDesk: cyanDesk, pinkDesk: pinkDesk, neonLight: neonLight, pcLight: pcLight, coveLight: coveLight, fanLight: fanLight, floorLampLight: floorLampLight, nightLampLight: nightLampLight, lavaLight: lavaLight, winSpot: winSpot }
    };
  }

  window.RoomWorld = { build: build, ROOM: ROOM };
})();
