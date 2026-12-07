// High-Resolution Reference-Matched Procedural PBR Texture Generator
window.HospitalTextures = (function () {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function addGrain(ctx, w, h, amount = 0.06) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 255 * amount;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
  }

  function toTex(canvas, rx = 1, ry = 1, isColor = true) {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (isColor && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }

  // Reference 4: Warm off-white plaster upper wall + wooden wainscoting lower half
  function createCorridorWallTextures() {
    const w = 512, h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const bump = makeCanvas(w, h);
    const bctx = bump.getContext('2d');

    // Upper ceiling frieze dark gray-olive band
    ctx.fillStyle = '#474a45';
    ctx.fillRect(0, 0, w, 72);
    // Textured warm off-white plaster (visible, bright, realistic)
    ctx.fillStyle = '#c8c3b6';
    ctx.fillRect(0, 72, w, 200);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, w, 272);

    // Subtle aging plaster mottling
    for (let i = 0; i < 35; i++) {
      const x = Math.random() * w, y = 75 + Math.random() * 190, r = 16 + Math.random() * 44;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(130, 124, 112, 0.22)');
      g.addColorStop(1, 'rgba(130, 124, 112, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Chair rail wood trim
    ctx.fillStyle = '#3f2e21';
    ctx.fillRect(0, 268, w, 18);
    bctx.fillStyle = '#d4d4d4';
    bctx.fillRect(0, 268, w, 18);

    // Lower vertical wooden wainscoting planks (Reference 4)
    const plankW = 32;
    for (let x = 0; x < w; x += plankW) {
      const tone = (Math.random() - 0.5) * 14;
      ctx.fillStyle = `rgb(${Math.round(92 + tone)}, ${Math.round(68 + tone * 0.8)}, ${Math.round(48 + tone * 0.6)})`;
      ctx.fillRect(x, 286, plankW - 2, h - 286);
      ctx.fillStyle = '#2d1f15';
      ctx.fillRect(x + plankW - 2, 286, 2, h - 286);

      bctx.fillStyle = '#a0a0a0';
      bctx.fillRect(x, 286, plankW - 3, h - 286);
      bctx.fillStyle = '#3a3a3a';
      bctx.fillRect(x + plankW - 3, 286, 3, h - 286);
    }
    // Baseboard
    ctx.fillStyle = '#2e2117';
    ctx.fillRect(0, h - 24, w, 24);

    addGrain(ctx, w, h, 0.07);
    return { map: toTex(c, 1, 1, true), bumpMap: toTex(bump, 1, 1, false) };
  }

  // Clinical tiled wall for Wards, ICU, Operating Theater, X-Ray, Lab, Morgue
  function createClinicalWallTextures() {
    const w = 512, h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const bump = makeCanvas(w, h);
    const bctx = bump.getContext('2d');

    ctx.fillStyle = '#cfd6d2';
    ctx.fillRect(0, 0, w, 245);
    ctx.fillStyle = '#4e6f6b';
    ctx.fillRect(0, 245, w, 14);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, w, 259);

    const tile = 64;
    for (let y = 259; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const s = (Math.random() - 0.5) * 10;
        ctx.fillStyle = `rgb(${Math.round(176 + s)}, ${Math.round(192 + s)}, ${Math.round(188 + s)})`;
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.strokeStyle = '#6c7b78';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, tile, tile);

        bctx.fillStyle = '#b4b4b4';
        bctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        bctx.strokeStyle = '#404040';
        bctx.lineWidth = 3;
        bctx.strokeRect(x, y, tile, tile);
      }
    }
    addGrain(ctx, w, h, 0.05);
    return { map: toTex(c, 1, 1, true), bumpMap: toTex(bump, 1, 1, false) };
  }

  // Reference 1: Basement brick/concrete wall
  function createBasementWallTextures() {
    const w = 512, h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const bump = makeCanvas(w, h);
    const bctx = bump.getContext('2d');

    ctx.fillStyle = '#535149';
    ctx.fillRect(0, 0, w, h);
    bctx.fillStyle = '#707070';
    bctx.fillRect(0, 0, w, h);

    const bw = 64, bh = 32;
    for (let r = 0; r < h / bh; r++) {
      const off = (r % 2) * (bw / 2);
      for (let col = -1; col <= w / bw; col++) {
        const x = col * bw + off, y = r * bh;
        const v = (Math.random() - 0.5) * 18;
        ctx.fillStyle = `rgb(${Math.round(88 + v)}, ${Math.round(85 + v)}, ${Math.round(76 + v)})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        ctx.strokeStyle = '#36342f';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, bw, bh);

        bctx.fillStyle = '#a8a8a8';
        bctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        bctx.strokeStyle = '#383838';
        bctx.lineWidth = 3;
        bctx.strokeRect(x, y, bw, bh);
      }
    }
    addGrain(ctx, w, h, 0.09);
    return { map: toTex(c, 1, 1, true), bumpMap: toTex(bump, 1, 1, false) };
  }

  // Reference 3 & 4 & 5 Floor Variants
  function createFloors() {
    // 1. Warm Stone Lobby Tile (Reference 3)
    const cLobby = makeCanvas(512, 512);
    const ctxL = cLobby.getContext('2d');
    const rLobby = makeCanvas(512, 512);
    const rctxL = rLobby.getContext('2d');
    rctxL.fillStyle = '#787878';
    rctxL.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        const v = (Math.random() - 0.5) * 14;
        ctxL.fillStyle = `rgb(${Math.round(138 + v)}, ${Math.round(126 + v)}, ${Math.round(108 + v)})`;
        ctxL.fillRect(x + 2, y + 2, 124, 124);
        ctxL.strokeStyle = '#5c5345';
        ctxL.lineWidth = 3;
        ctxL.strokeRect(x, y, 128, 128);
      }
    }
    addGrain(ctxL, 512, 512, 0.06);

    // 2. Speckled Hospital Linoleum / Carpet (Reference 4)
    const cCor = makeCanvas(512, 512);
    const ctxC = cCor.getContext('2d');
    ctxC.fillStyle = '#8b8370';
    ctxC.fillRect(0, 0, 512, 512);
    addGrain(ctxC, 512, 512, 0.11);

    // 3. Checkerboard Clinical Tile (Reference 5)
    const cChk = makeCanvas(512, 512);
    const ctxK = cChk.getContext('2d');
    const rChk = makeCanvas(512, 512);
    const rctxK = rChk.getContext('2d');
    rctxK.fillStyle = '#555555';
    rctxK.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        const light = ((x / 64) + (y / 64)) % 2 === 0;
        const v = (Math.random() - 0.5) * 10;
        const base = light ? 188 : 54;
        ctxK.fillStyle = `rgb(${Math.round(base + v)}, ${Math.round(base + 4 + v)}, ${Math.round(base + 2 + v)})`;
        ctxK.fillRect(x + 1, y + 1, 62, 62);
        ctxK.strokeStyle = '#404444';
        ctxK.lineWidth = 2;
        ctxK.strokeRect(x, y, 64, 64);
      }
    }
    addGrain(ctxK, 512, 512, 0.05);

    // 4. Concrete Basement Floor (Reference 1)
    const cBase = makeCanvas(512, 512);
    const ctxB = cBase.getContext('2d');
    ctxB.fillStyle = '#595850';
    ctxB.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 512, y = Math.random() * 512, r = 18 + Math.random() * 55;
      const g = ctxB.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(42, 42, 38, 0.38)');
      g.addColorStop(1, 'rgba(42, 42, 38, 0)');
      ctxB.fillStyle = g;
      ctxB.beginPath(); ctxB.arc(x, y, r, 0, Math.PI * 2); ctxB.fill();
    }
    addGrain(ctxB, 512, 512, 0.12);

    return {
      lobbyFloorMap: toTex(cLobby, 1, 1, true),
      lobbyFloorRough: toTex(rLobby, 1, 1, false),
      corridorFloorMap: toTex(cCor, 1, 1, true),
      checkerFloorMap: toTex(cChk, 1, 1, true),
      checkerFloorRough: toTex(rChk, 1, 1, false),
      basementFloorMap: toTex(cBase, 1, 1, true)
    };
  }

  // Reference 3: Coffered wood ceiling & standard acoustic ceiling
  function createCeilings() {
    const cCof = makeCanvas(512, 512);
    const ctxF = cCof.getContext('2d');
    ctxF.fillStyle = '#4c3827';
    ctxF.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        ctxF.fillStyle = '#6c523b';
        ctxF.fillRect(x + 14, y + 14, 100, 100);
        ctxF.strokeStyle = '#2d2015';
        ctxF.lineWidth = 6;
        ctxF.strokeRect(x + 8, y + 8, 112, 112);
      }
    }
    addGrain(ctxF, 512, 512, 0.06);

    const cAc = makeCanvas(256, 256);
    const ctxA = cAc.getContext('2d');
    ctxA.fillStyle = '#9aa09c';
    ctxA.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctxA.strokeStyle = '#5c625f';
        ctxA.lineWidth = 3;
        ctxA.strokeRect(x, y, 64, 64);
      }
    }
    addGrain(ctxA, 256, 256, 0.08);
    return {
      cofferedCeilingMap: toTex(cCof, 1, 1, true),
      acousticCeilingMap: toTex(cAc, 1, 1, true)
    };
  }

  function createDoorTexture(style = 'wood') {
    const w = 256, h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    if (style === 'wood') {
      ctx.fillStyle = '#5a412d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2f2014';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#473221';
      ctx.fillRect(36, 42, w - 72, 165);
      ctx.fillRect(36, 245, w - 72, 215);
    } else {
      ctx.fillStyle = style === 'locked_red' ? '#583333' : (style === 'locked_cyan' ? '#2e4e54' : '#657576');
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#262d2e';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      // Wired observation window
      ctx.fillStyle = '#9cb8b6';
      ctx.fillRect(54, 48, w - 108, 130);
      ctx.strokeStyle = '#2c3838';
      ctx.lineWidth = 2;
      for (let i = 54; i < w - 54; i += 18) {
        ctx.beginPath(); ctx.moveTo(i, 48); ctx.lineTo(i + 16, 178); ctx.stroke();
      }
    }
    addGrain(ctx, w, h, 0.06);
    return toTex(c, 1, 1, true);
  }

  // Reference 2: Illuminated X-Ray Lightbox Radiographs
  function createXrayTexture() {
    const w = 512, h = 256;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#182426';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 3; i++) {
      const fx = 16 + i * 164;
      ctx.fillStyle = '#cce8ef';
      ctx.fillRect(fx, 18, 148, 220);
      ctx.fillStyle = '#1b2c32';
      ctx.fillRect(fx + 8, 26, 132, 204);

      // Draw glowing ribcage / skull / spine radiograph silhouette
      ctx.strokeStyle = 'rgba(218, 244, 248, 0.86)';
      ctx.fillStyle = 'rgba(210, 238, 245, 0.65)';
      const cx = fx + 74;
      if (i === 0) {
        // Chest ribcage
        ctx.fillRect(cx - 5, 45, 10, 160);
        for (let r = 0; r < 6; r++) {
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.ellipse(cx, 72 + r * 22, 44 - r * 2, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (i === 1) {
        // Skull radiograph
        ctx.beginPath(); ctx.ellipse(cx, 95, 36, 46, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1b2c32';
        ctx.beginPath(); ctx.arc(cx - 14, 92, 9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 14, 92, 9, 0, Math.PI * 2); ctx.fill();
      } else {
        // Spine & Pelvis
        ctx.fillStyle = 'rgba(210, 238, 245, 0.72)';
        for (let v = 0; v < 9; v++) {
          ctx.fillRect(cx - 10, 42 + v * 17, 20, 12);
        }
        ctx.beginPath(); ctx.ellipse(cx - 24, 198, 22, 16, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + 24, 198, 22, 16, -0.3, 0, Math.PI * 2); ctx.fill();
      }
    }
    return toTex(c, 1, 1, true);
  }

  function createEcgTexture() {
    const w = 256, h = 160;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#091512';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#153328';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    ctx.strokeStyle = '#48ff9b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 82);
    ctx.lineTo(48, 82); ctx.lineTo(58, 65); ctx.lineTo(68, 102); ctx.lineTo(78, 28); ctx.lineTo(88, 118); ctx.lineTo(98, 82);
    ctx.lineTo(154, 82); ctx.lineTo(164, 65); ctx.lineTo(174, 102); ctx.lineTo(184, 28); ctx.lineTo(194, 118); ctx.lineTo(204, 82);
    ctx.lineTo(256, 82);
    ctx.stroke();

    ctx.fillStyle = '#48ff9b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('HR 92', 14, 28);
    ctx.fillStyle = '#4de2ff';
    ctx.fillText('SpO2 97%', 135, 28);
    return toTex(c, 1, 1, true);
  }

  function createPcScreenTexture() {
    const w = 256, h = 160;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#112233';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f4566';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#d4eeff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('ST. JUDE MEDICAL DB', 10, 16);
    ctx.fillStyle = '#84b8db';
    ctx.fillRect(14, 38, 140, 10);
    ctx.fillRect(14, 58, 190, 8);
    ctx.fillRect(14, 74, 175, 8);
    ctx.fillStyle = '#d9534f';
    ctx.fillRect(14, 102, 120, 26);
    ctx.fillStyle = '#fff';
    ctx.fillText('QUARANTINE LOG', 20, 119);
    return toTex(c, 1, 1, true);
  }

  function createSignTexture(text, bg = '#1c2022', fg = '#e6eceb') {
    const w = 256, h = 96;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = fg;
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
    return toTex(c, 1, 1, true);
  }

  function createBloodTextures() {
    // Pool
    const c1 = makeCanvas(256, 256);
    const ctx1 = c1.getContext('2d');
    for (let i = 0; i < 8; i++) {
      const x = 128 + (Math.random() - 0.5) * 80;
      const y = 128 + (Math.random() - 0.5) * 80;
      const r = 22 + Math.random() * 44;
      const g = ctx1.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, 'rgba(110, 8, 10, 0.92)');
      g.addColorStop(0.7, 'rgba(72, 4, 6, 0.78)');
      g.addColorStop(1, 'rgba(40, 0, 2, 0)');
      ctx1.fillStyle = g;
      ctx1.beginPath(); ctx1.arc(x, y, r, 0, Math.PI * 2); ctx1.fill();
    }
    const pool = new THREE.CanvasTexture(c1);
    if (THREE.SRGBColorSpace) pool.colorSpace = THREE.SRGBColorSpace;

    // Footprints (Reference 4)
    const c2 = makeCanvas(256, 512);
    const ctx2 = c2.getContext('2d');
    ctx2.fillStyle = 'rgba(118, 10, 12, 0.85)';
    for (let i = 0; i < 6; i++) {
      const lx = i % 2 === 0 ? 94 : 162;
      const ly = 50 + i * 74;
      ctx2.beginPath(); ctx2.ellipse(lx, ly, 15, 26, 0.1, 0, Math.PI * 2); ctx2.fill();
      ctx2.beginPath(); ctx2.ellipse(lx, ly + 28, 10, 11, 0, 0, Math.PI * 2); ctx2.fill();
    }
    const prints = new THREE.CanvasTexture(c2);
    if (THREE.SRGBColorSpace) prints.colorSpace = THREE.SRGBColorSpace;

    return { bloodPool: pool, bloodFootprints: prints };
  }

  function createLockerTexture() {
    const w = 256, h = 512;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#536266';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#252d30';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#151b1d';
    for (let y = 50; y < 140; y += 18) ctx.fillRect(44, y, w - 88, 8);
    for (let y = 390; y < 460; y += 18) ctx.fillRect(44, y, w - 88, 8);
    addGrain(ctx, w, h, 0.06);
    return toTex(c, 1, 1, true);
  }

  return {
    init() {
      const corWall = createCorridorWallTextures();
      const clinWall = createClinicalWallTextures();
      const baseWall = createBasementWallTextures();
      const floors = createFloors();
      const ceils = createCeilings();
      const blood = createBloodTextures();
      return {
        corWallMap: corWall.map,
        corWallBump: corWall.bumpMap,
        clinWallMap: clinWall.map,
        clinWallBump: clinWall.bumpMap,
        baseWallMap: baseWall.map,
        baseWallBump: baseWall.bumpMap,
        ...floors,
        ...ceils,
        doorWood: createDoorTexture('wood'),
        doorMetal: createDoorTexture('metal'),
        doorLockedRed: createDoorTexture('locked_red'),
        doorLockedCyan: createDoorTexture('locked_cyan'),
        lockerMap: createLockerTexture(),
        xrayMap: createXrayTexture(),
        ecgMap: createEcgTexture(),
        pcMap: createPcScreenTexture(),
        exitSignMap: createSignTexture('EXIT', '#4a0c0c', '#ff4747'),
        makeSignTexture: createSignTexture,
        ...blood
      };
    }
  };
})();
