// 13-Environment 3-Floor Photorealistic Hospital World, Detailed 3D Props & Physics
window.HospitalMap = (function () {
  const CELL = 4.0;
  const FLOOR_H = 4.8;
  const WALL_H = 4.0;
  const COLS = 15;
  const ROWS = 13;
  const FLOOR_Y = { 0: -FLOOR_H, 1: 0, 2: FLOOR_H };

  // '#' wall, '.' floor, 'S' stair up, 'B' stair down, 'D' door, 'L' key-locked door,
  // 'K' keypad door, 'V' crouch vent, 'W' observation glass window,
  // 'X' main exit gate, 'R' rooftop exit, 'E' elevator
  const GRIDS = {
    1: [
      '#######X#######',
      '#...#.....#...#',
      '#...D.....D...#',
      '#...#.....#...#',
      '##D####D####D##',
      '#S...........E#',
      '#S.##D###D##D##',
      '#.D#...#...#..#',
      '#B##...#...#..#',
      '#B##...#...##K#',
      '#B##...#...#..#',
      '####...#...#..#',
      '###############'
    ],
    2: [
      '############R##',
      '#..#..#....#..#',
      '#..#..#....#..#',
      '#..#..#....#..#',
      '#..#D###K###D##',
      '#S...........E#',
      '#S###L#WWW#####',
      '#...#.......#.#',
      '#...#.......#.#',
      '#...#.......#.#',
      '#...#.......#.#',
      '###############',
      '###############'
    ],
    0: [
      '###############',
      '#...#.........#',
      '#...#.........#',
      '#...V.........#',
      '#######D#######',
      '#............E#',
      '#####D####D####',
      '#..#...#......#',
      '#B##...#......#',
      '#B##...#......#',
      '#.L....#......#',
      '####...#......#',
      '###############'
    ]
  };

  function getZoneStyle(floor, c, r) {
    if (floor === 1) {
      if (r <= 3 && c >= 5 && c <= 9) return 'reception';
      if (r === 5) return 'corridor';
      return 'clinical';
    }
    if (floor === 2) {
      if (r === 5) return 'corridor';
      return 'clinical';
    }
    return 'basement';
  }

  function build(scene, tex) {
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const colliders = [];
    const doors = [];
    const interactables = [];
    const lockers = [];
    const hideBeds = [];
    const lights = [];
    const patrolPoints = [];

    // Materials
    const corWallMat = new THREE.MeshStandardMaterial({ map: tex.corWallMap, bumpMap: tex.corWallBump, bumpScale: 0.03, roughness: 0.72 });
    const clinWallMat = new THREE.MeshStandardMaterial({ map: tex.clinWallMap, bumpMap: tex.clinWallBump, bumpScale: 0.025, roughness: 0.55 });
    const baseWallMat = new THREE.MeshStandardMaterial({ map: tex.baseWallMap, bumpMap: tex.baseWallBump, bumpScale: 0.05, roughness: 0.85 });

    const lobbyFloorMat = new THREE.MeshStandardMaterial({ map: tex.lobbyFloorMap, roughnessMap: tex.lobbyFloorRough, roughness: 0.48, metalness: 0.08 });
    const corFloorMat = new THREE.MeshStandardMaterial({ map: tex.corridorFloorMap, roughness: 0.82 });
    const checkerFloorMat = new THREE.MeshStandardMaterial({ map: tex.checkerFloorMap, roughnessMap: tex.checkerFloorRough, roughness: 0.42, metalness: 0.1 });
    const baseFloorMat = new THREE.MeshStandardMaterial({ map: tex.basementFloorMap, roughness: 0.78 });

    const cofferedCeilMat = new THREE.MeshStandardMaterial({ map: tex.cofferedCeilingMap, roughness: 0.65 });
    const acousticCeilMat = new THREE.MeshStandardMaterial({ map: tex.acousticCeilingMap, roughness: 0.88 });

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e28, roughness: 0.62 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x8d999c, roughness: 0.3, metalness: 0.82 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x353c3f, roughness: 0.45, metalness: 0.7 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xdbe0de, roughness: 0.6 });
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0xc2cbc8, roughness: 0.75 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xebefed, roughness: 0.85 });
    const oxyGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e6b4a, roughness: 0.35, metalness: 0.55 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x9bd0cf, transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.25 });
    const daylightGlassMat = new THREE.MeshBasicMaterial({ color: 0xc8dde6 });

    function addBoxCollider(cx, cy, cz, w, h, d, extra = {}) {
      const col = { minX: cx - w / 2, maxX: cx + w / 2, minY: cy, maxY: cy + h, minZ: cz - d / 2, maxZ: cz + d / 2, ...extra };
      colliders.push(col);
      return col;
    }

    function addMesh(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = false, receive = true) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = cast;
      m.receiveShadow = receive;
      worldGroup.add(m);
      return m;
    }

    // Bright, realistic hospital fluorescent fixtures (Reference 1, 2, 4)
    function addCeilingLight(x, fy, z, color = 0xfff7ea, intensity = 2.2, distance = 16, flicker = 'none', height = WALL_H) {
      const h = height;
      addMesh(new THREE.BoxGeometry(1.3, 0.08, 0.34), darkMetalMat, x, fy + h - 0.04, z);
      const bulbMat = new THREE.MeshBasicMaterial({ color });
      addMesh(new THREE.BoxGeometry(1.18, 0.05, 0.24), bulbMat, x, fy + h - 0.09, z);
      const pt = new THREE.PointLight(color, intensity, distance, 1.45);
      pt.position.set(x, fy + h - 0.45, z);
      worldGroup.add(pt);
      lights.push({ light: pt, bulbMat, baseIntensity: intensity, flickerMode: flicker, phase: Math.random() * 10 });
    }

    // Daylight Exterior Window Pane
    function addDaylightWindow(x, fy, z, rotY = 0) {
      const g = new THREE.Group();
      g.position.set(x, fy + 2.0, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.85, 0.14), darkMetalMat);
      g.add(frame);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.18, 1.62), daylightGlassMat);
      pane.position.z = 0.08;
      g.add(pane);
      const winLight = new THREE.PointLight(0xd7ecff, 1.35, 11, 1.5);
      winLight.position.set(0, 0, 0.8);
      g.add(winLight);
    }

    // Room Plaque & EXIT Signs (Reference 4)
    function addSignPlaque(text, x, fy, z, rotY = 0, isExit = false) {
      const mapTex = isExit ? tex.exitSignMap : tex.makeSignTexture(text, '#1c2426', '#eaf2f0');
      const mat = isExit
        ? new THREE.MeshBasicMaterial({ map: mapTex })
        : new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.4 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(isExit ? 0.65 : 0.75, 0.24, 0.05), mat);
      m.position.set(x, fy + (isExit ? 3.1 : 2.35), z);
      m.rotation.y = rotY;
      worldGroup.add(m);
    }

    // Build Geometry per cell
    const tileGeo = new THREE.PlaneGeometry(CELL, CELL);
    const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
    const tallWallGeo = new THREE.BoxGeometry(CELL, 6.2, CELL);

    for (const floorStr of ['0', '1', '2']) {
      const floor = parseInt(floorStr, 10);
      const fy = FLOOR_Y[floor];
      const grid = GRIDS[floor];

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const ch = grid[r][c];
          const cx = c * CELL;
          const cz = r * CELL;
          const zone = getZoneStyle(floor, c, r);

          const skipFloor = (floor === 1 && ch === 'B') || (floor === 2 && ch === 'S');
          const skipCeil = (floor === 1 && ch === 'S') || (floor === 0 && ch === 'B');
          const isReception = floor === 1 && r <= 3 && c >= 5 && c <= 9;
          const ceilH = isReception ? 6.2 : WALL_H;

          if (!skipFloor && ch !== '#') {
            let fMat = checkerFloorMat;
            if (zone === 'reception') fMat = lobbyFloorMat;
            else if (zone === 'corridor') fMat = corFloorMat;
            else if (zone === 'basement') fMat = baseFloorMat;
            addMesh(tileGeo, fMat, cx, fy, cz, -Math.PI / 2, 0, 0, false, true);
          }

          if (!skipCeil && ch !== '#' && !(floor === 2 && r <= 3 && c >= 5 && c <= 9 && false)) {
            const cMat = isReception ? cofferedCeilMat : acousticCeilMat;
            addMesh(tileGeo, cMat, cx, fy + ceilH, cz, Math.PI / 2, 0, 0);
          }

          if (ch === '#') {
            const wMat = zone === 'basement' ? baseWallMat : (zone === 'corridor' || isReception ? corWallMat : clinWallMat);
            const isLobbyBorder = floor === 1 && r <= 4 && c >= 4 && c <= 10;
            const h = isLobbyBorder ? 6.2 : WALL_H;
            addMesh(isLobbyBorder ? tallWallGeo : wallGeo, wMat, cx, fy + h / 2, cz, 0, 0, 0, true, true);
            addBoxCollider(cx, fy, cz, CELL, h, CELL, { floor });
          } else if (ch === 'W') {
            addMesh(new THREE.BoxGeometry(CELL, 1.05, 0.3), clinWallMat, cx, fy + 0.525, cz);
            addMesh(new THREE.BoxGeometry(CELL, 1.15, 0.3), clinWallMat, cx, fy + WALL_H - 0.575, cz);
            addMesh(new THREE.BoxGeometry(CELL - 0.1, 1.8, 0.08), glassMat, cx, fy + 1.95, cz);
            addBoxCollider(cx, fy, cz, CELL, WALL_H, 0.4, { floor });
          } else if (ch === 'V') {
            addMesh(new THREE.BoxGeometry(CELL, WALL_H - 1.25, CELL), darkMetalMat, cx, fy + 1.25 + (WALL_H - 1.25) / 2, cz, 0, 0, 0, true, true);
            addBoxCollider(cx, fy + 1.25, cz, CELL, WALL_H - 1.25, CELL, { floor, vent: true });
          } else if (ch === 'E') {
            createElevatorCell(floor, c, r);
          } else if (ch === 'D' || ch === 'L' || ch === 'K' || ch === 'X' || ch === 'R') {
            const wallLR = (c > 0 && grid[r][c - 1] === '#') || (c < COLS - 1 && grid[r][c + 1] === '#');
            createDoorCell(floor, c, r, ch, wallLR, zone);
          }
        }
      }
    }

    // Architectural Arched Corridor Ribs & Columns (Reference 4!)
    function buildCorridorArch(cx, fy, cz) {
      addMesh(new THREE.CylinderGeometry(0.16, 0.18, 3.2, 10), corWallMat, cx - 1.75, fy + 1.6, cz);
      addMesh(new THREE.CylinderGeometry(0.16, 0.18, 3.2, 10), corWallMat, cx + 1.75, fy + 1.6, cz);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.16, 8, 16, Math.PI), corWallMat);
      arch.position.set(cx, fy + 2.25, cz);
      arch.rotation.y = Math.PI / 2;
      worldGroup.add(arch);
    }
    [4, 6, 8, 10, 12].forEach(c => {
      buildCorridorArch(c * CELL, 0, 5 * CELL);
      buildCorridorArch(c * CELL, FLOOR_H, 5 * CELL);
    });

    function createDoorCell(floor, c, r, ch, spansX, zone) {
      const cx = c * CELL, fy = FLOOR_Y[floor], cz = r * CELL;
      const doorW = 1.65, doorH = 2.75, sideW = (CELL - doorW) / 2;
      const doorGroup = new THREE.Group();
      doorGroup.position.set(cx, fy, cz);
      if (!spansX) doorGroup.rotation.y = Math.PI / 2;
      worldGroup.add(doorGroup);

      const jMat = zone === 'basement' ? baseWallMat : (zone === 'corridor' ? corWallMat : clinWallMat);
      const jambGeo = new THREE.BoxGeometry(sideW, WALL_H, 0.45);
      const jL = new THREE.Mesh(jambGeo, jMat); jL.position.set(-doorW / 2 - sideW / 2, WALL_H / 2, 0); doorGroup.add(jL);
      const jR = new THREE.Mesh(jambGeo, jMat); jR.position.set(doorW / 2 + sideW / 2, WALL_H / 2, 0); doorGroup.add(jR);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW, WALL_H - doorH, 0.45), jMat);
      lintel.position.set(0, doorH + (WALL_H - doorH) / 2, 0); doorGroup.add(lintel);

      if (spansX) {
        addBoxCollider(cx - doorW / 2 - sideW / 2, fy, cz, sideW, WALL_H, 0.48, { floor });
        addBoxCollider(cx + doorW / 2 + sideW / 2, fy, cz, sideW, WALL_H, 0.48, { floor });
      } else {
        addBoxCollider(cx, fy, cz - doorW / 2 - sideW / 2, 0.48, WALL_H, sideW, { floor });
        addBoxCollider(cx, fy, cz + doorW / 2 + sideW / 2, 0.48, WALL_H, sideW, { floor });
      }

      const pivot = new THREE.Group();
      pivot.position.set(-doorW / 2, 0, 0);
      doorGroup.add(pivot);

      let dTex = zone === 'corridor' ? tex.doorWood : tex.doorMetal;
      if (ch === 'L' || ch === 'X' || ch === 'R') dTex = tex.doorLockedRed;
      if (ch === 'K') dTex = tex.doorLockedCyan;

      const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.12), new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.55, metalness: 0.25 }));
      leaf.position.set(doorW / 2, doorH / 2, 0);
      leaf.castShadow = true; leaf.receiveShadow = true;
      pivot.add(leaf);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.22), steelMat);
      handle.position.set(doorW - 0.22, 1.1, 0);
      pivot.add(handle);

      const boxCol = spansX ? addBoxCollider(cx, fy, cz, doorW, doorH, 0.4, { floor }) : addBoxCollider(cx, fy, cz, 0.4, doorH, doorW, { floor });
      const doorObj = {
        id: `door_${floor}_${c}_${r}`, floor, c, r, x: cx, y: fy, z: cz,
        group: doorGroup, pivot, collider: boxCol, isOpen: false, targetAngle: 0, currentAngle: 0,
        reqKey: null, reqKeypad: null, reqPower: false, reqPurge: false, endingType: null, lockedText: ''
      };

      if (floor === 1 && c === 7 && r === 0) {
        doorObj.reqPower = true; doorObj.reqKey = 'master_keycard'; doorObj.endingType = 'A';
        doorObj.lockedText = 'MAIN EXIT GATE — Requires Emergency Power & Master Keycard';
      } else if (floor === 1 && c === 13 && r === 9) {
        doorObj.reqKeypad = '419'; doorObj.lockedText = 'PHARMACY VAULT — Enter 3-Digit Keypad (419)';
      } else if (floor === 2 && c === 8 && r === 4) {
        doorObj.reqKeypad = '0427'; doorObj.lockedText = 'MEDICAL LAB VAULT — Enter 4-Digit Keypad (0427)';
      } else if (floor === 2 && c === 5 && r === 6) {
        doorObj.reqKey = 'surgical_key'; doorObj.lockedText = 'OPERATION THEATER — Requires Surgical Wing Key';
      } else if (floor === 2 && c === 12 && r === 0) {
        doorObj.reqPurge = true; doorObj.endingType = 'C';
        doorObj.lockedText = 'ROOFTOP HELIPAD EXIT — Requires Containment Purge Active';
      } else if (floor === 0 && c === 2 && r === 10) {
        doorObj.reqKey = 'basement_key'; doorObj.lockedText = 'BASEMENT & MORGUE — Requires Basement Key';
      }

      doors.push(doorObj);
      interactables.push({
        id: doorObj.id, type: 'door',
        label: doorObj.endingType ? 'ESCAPE EXIT' : (doorObj.reqKeypad ? 'KEYPAD DOOR' : 'OPEN / CLOSE DOOR'),
        x: cx, y: fy + 1.2, z: cz, floor, ref: doorObj
      });
    }

    function createElevatorCell(floor, c, r) {
      const cx = c * CELL, fy = FLOOR_Y[floor], cz = r * CELL;
      addMesh(new THREE.BoxGeometry(0.18, WALL_H, CELL), steelMat, cx + CELL / 2 - 0.1, fy + WALL_H / 2, cz);
      addMesh(new THREE.BoxGeometry(CELL, WALL_H, 0.25), clinWallMat, cx, fy + WALL_H / 2, cz - CELL / 2 + 0.12);
      addMesh(new THREE.BoxGeometry(CELL, WALL_H, 0.25), clinWallMat, cx, fy + WALL_H / 2, cz + CELL / 2 - 0.12);
      // Elevator stainless sliding doors + call button
      addMesh(new THREE.BoxGeometry(0.12, 2.7, 1.8), steelMat, cx - 1.4, fy + 1.35, cz);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.25), new THREE.MeshBasicMaterial({ color: 0x38ffaa }));
      panel.position.set(cx - 1.42, fy + 1.35, cz + 1.2);
      worldGroup.add(panel);
      addSignPlaque('ELEVATOR', cx - 1.45, fy + 0.5, cz, -Math.PI / 2);
      addBoxCollider(cx, fy, cz, 2.2, WALL_H, 2.4, { floor });
      interactables.push({
        id: `elevator_${floor}`, type: 'elevator', label: 'USE HOSPITAL ELEVATOR',
        x: cx - 1.6, y: fy + 1.3, z: cz, floor
      });
    }

    // 3D Staircases
    function buildStaircase(x, zStart, yStart, zEnd, yEnd) {
      const steps = 16;
      const dz = (zEnd - zStart) / steps;
      const dy = (yEnd - yStart) / steps;
      for (let i = 0; i < steps; i++) {
        addMesh(new THREE.BoxGeometry(CELL - 0.5, Math.abs(dy) + 0.08, Math.abs(dz) + 0.08), darkMetalMat, x, yStart + dy * (i + 0.5), zStart + dz * (i + 0.5), 0, 0, 0, false, true);
      }
      const len = Math.hypot(zEnd - zStart, yEnd - yStart);
      const ang = Math.atan2(yEnd - yStart, Math.abs(zEnd - zStart));
      const sign = zEnd < zStart ? 1 : -1;
      addMesh(new THREE.BoxGeometry(0.08, 0.08, len), steelMat, x - 1.6, (yStart + yEnd) / 2 + 0.95, (zStart + zEnd) / 2, sign * ang, 0, 0);
      addMesh(new THREE.BoxGeometry(0.08, 0.08, len), steelMat, x + 1.6, (yStart + yEnd) / 2 + 0.95, (zStart + zEnd) / 2, sign * ang, 0, 0);
    }
    buildStaircase(1 * CELL, 6.5 * CELL, 0, 4.5 * CELL, FLOOR_H);
    buildStaircase(1 * CELL, 7.5 * CELL, 0, 9.5 * CELL, -FLOOR_H);

    // --- DETAILED REALISTIC 3D OBJECTS ---
    function addHospitalBed(id, x, fy, z, rotY, floor, hideable = true) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);

      // Frame high enough to hide under (0.68m clearance!)
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 1.05), steelMat);
      frame.position.y = 0.72; frame.castShadow = true; g.add(frame);
      [[-0.98, -0.46], [0.98, -0.46], [-0.98, 0.46], [0.98, 0.46]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), darkMetalMat);
        leg.position.set(lx, 0.36, lz); g.add(leg);
      });
      // Headboard & footboard
      const headB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 1.05), whiteMat);
      headB.position.set(-1.04, 1.0, 0); g.add(headB);
      const footB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 1.05), whiteMat);
      footB.position.set(1.04, 0.9, 0); g.add(footB);
      // Mattress & pillow
      const matt = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 0.96), mattressMat);
      matt.position.y = 0.85; matt.castShadow = true; g.add(matt);
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.66), pillowMat);
      pillow.position.set(-0.68, 0.98, 0); g.add(pillow);

      const bW = Math.abs(Math.cos(rotY)) * 2.15 + Math.abs(Math.sin(rotY)) * 1.05;
      const bD = Math.abs(Math.sin(rotY)) * 2.15 + Math.abs(Math.cos(rotY)) * 1.05;
      addBoxCollider(x, fy, z, bW, 1.3, bD);

      if (hideable) {
        const sideDir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
        const exitPos = new THREE.Vector3(x, fy, z).addScaledVector(sideDir, 1.15);
        const underPos = new THREE.Vector3(x, fy, z);
        const bedObj = { id, x, y: fy, z, floor, exitPos, underPos, lookAngle: rotY };
        hideBeds.push(bedObj);
        interactables.push({ id, type: 'hide_bed', label: 'HIDE UNDER BED', x, y: fy + 0.8, z, floor, ref: bedObj });
      }
    }

    function addIVStandAndPump(x, fy, z) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      worldGroup.add(g);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.05, 8), steelMat);
      base.position.y = 0.04; g.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 8), steelMat);
      pole.position.y = 0.94; g.add(pole);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.16), darkMetalMat);
      pump.position.set(0, 1.2, 0.05); g.add(pump);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.06), glassMat);
      bag.position.set(0.14, 1.65, 0); g.add(bag);
    }

    function addPatientMonitor(x, fy, z, rotY = 0) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      const cart = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.45), whiteMat);
      cart.position.y = 0.45; g.add(cart);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.18), darkMetalMat);
      mon.position.set(0, 1.1, 0); g.add(mon);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.26), new THREE.MeshBasicMaterial({ map: tex.ecgMap }));
      scr.position.set(0, 1.1, 0.095); g.add(scr);
      addBoxCollider(x, fy, z, 0.6, 1.3, 0.5);
    }

    function addOxygenCylinder(x, fy, z) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      worldGroup.add(g);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.15, 12), oxyGreenMat);
      tank.position.y = 0.58; tank.castShadow = true; g.add(tank);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), steelMat);
      dome.position.y = 1.16; g.add(dome);
      const valve = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08), darkMetalMat);
      valve.position.y = 1.32; g.add(valve);
      addBoxCollider(x, fy, z, 0.38, 1.4, 0.38);
    }

    function addWheelchair(x, fy, z, rotY = 0) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.52), darkMetalMat);
      seat.position.y = 0.52; g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.06), darkMetalMat);
      back.position.set(0, 0.82, -0.24); g.add(back);
      [-0.31, 0.31].forEach(wx => {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 6, 18), steelMat);
        wheel.rotation.y = Math.PI / 2; wheel.position.set(wx, 0.34, -0.04); g.add(wheel);
      });
      addBoxCollider(x, fy, z, 0.72, 1.0, 0.72);
    }

    function addAutopsyOrSurgicalTable(x, fy, z, rotY = 0, bloody = false) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.82, 0.65), steelMat);
      ped.position.y = 0.41; ped.castShadow = true; g.add(ped);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.95), steelMat);
      top.position.y = 0.87; top.castShadow = true; g.add(top);
      // Gooseneck faucet (Reference 2!)
      const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), steelMat);
      faucet.position.set(-0.95, 1.12, -0.35); g.add(faucet);
      if (bloody) {
        const stain = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshBasicMaterial({ map: tex.bloodPool, transparent: true }));
        stain.rotation.x = -Math.PI / 2; stain.position.set(0.2, 0.925, 0); g.add(stain);
      }
      const bW = Math.abs(Math.cos(rotY)) * 2.2 + Math.abs(Math.sin(rotY)) * 0.95;
      const bD = Math.abs(Math.sin(rotY)) * 2.2 + Math.abs(Math.cos(rotY)) * 0.95;
      addBoxCollider(x, fy, z, bW, 1.1, bD);
    }

    function addDeskWithComputer(x, fy, z, rotY = 0, w = 1.6) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.85), woodMat);
      top.position.y = 0.78; top.castShadow = true; g.add(top);
      const base = new THREE.Mesh(new THREE.BoxGeometry(w - 0.15, 0.74, 0.7), woodMat);
      base.position.y = 0.37; g.add(base);
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.06), darkMetalMat);
      mon.position.set(0, 1.04, -0.15); g.add(mon);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.3), new THREE.MeshBasicMaterial({ map: tex.pcMap }));
      scr.position.set(0, 1.04, -0.115); g.add(scr);
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.16), darkMetalMat);
      kb.position.set(0, 0.83, 0.12); g.add(kb);
      const bW = Math.abs(Math.cos(rotY)) * w + Math.abs(Math.sin(rotY)) * 0.85;
      const bD = Math.abs(Math.sin(rotY)) * w + Math.abs(Math.cos(rotY)) * 0.85;
      addBoxCollider(x, fy, z, bW, 1.2, bD);
    }

    function addRadiator(x, fy, z, rotY = 0) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      for (let i = -3; i <= 3; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.18), darkMetalMat);
        fin.position.set(i * 0.11, 0.38, 0); g.add(fin);
      }
    }

    function addDrawerCabinet(id, x, fy, z, rotY, floor, loot) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.92, 0.62), whiteMat);
      body.position.y = 0.46; body.castShadow = true; g.add(body);
      const drawerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.25, 0.56), steelMat);
      drawerMesh.position.set(0, 0.7, 0.05); g.add(drawerMesh);
      addBoxCollider(x, fy, z, 0.9, 1.0, 0.68);
      interactables.push({ id, type: 'drawer', label: 'SEARCH MEDICAL DRAWER', x, y: fy + 0.8, z, floor, drawerMesh, loot, opened: false });
    }

    function addLocker(id, x, fy, z, rotY, floor) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      g.rotation.y = rotY;
      worldGroup.add(g);
      const mat = new THREE.MeshStandardMaterial({ map: tex.lockerMap, roughness: 0.48, metalness: 0.55 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.25, 0.08), mat); back.position.set(0, 1.125, -0.45); g.add(back);
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.95), mat); sL.position.set(-0.5, 1.125, 0); g.add(sL);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.95), mat); sR.position.set(0.5, 1.125, 0); g.add(sR);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.95), mat); top.position.set(0, 2.21, 0); g.add(top);
      const pivot = new THREE.Group(); pivot.position.set(-0.46, 0, 0.45); g.add(pivot);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.15, 0.06), mat); door.position.set(0.46, 1.1, 0); pivot.add(door);

      const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const lockerObj = {
        id, x, y: fy, z, floor, doorPivot: pivot,
        exitPos: new THREE.Vector3(x, fy, z).addScaledVector(fwd, 1.25),
        insidePos: new THREE.Vector3(x, fy, z).addScaledVector(fwd, 0.05),
        lookAngle: rotY
      };
      lockers.push(lockerObj);
      addBoxCollider(x, fy, z, 1.05, 2.25, 0.95);
      interactables.push({ id, type: 'locker', label: 'HIDE IN LOCKER', x, y: fy + 1.2, z, floor, ref: lockerObj });
    }

    function addBloodDecal(x, fy, z, scale = 2.0, footprints = false, rotY = 0) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(footprints ? 1.4 : scale, footprints ? 3.2 : scale),
        new THREE.MeshBasicMaterial({ map: footprints ? tex.bloodFootprints : tex.bloodPool, transparent: true, depthWrite: false })
      );
      m.rotation.set(-Math.PI / 2, 0, rotY);
      m.position.set(x, fy + 0.015, z);
      worldGroup.add(m);
    }

    function addPickup(id, itemType, label, x, fy, z, floor, color, extra = {}) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      worldGroup.add(g);
      const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.65 });
      let m;
      if (itemType === 'key') { m = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 12), mat); m.rotation.x = Math.PI / 2; }
      else if (itemType === 'battery') m = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10), mat);
      else if (itemType === 'medkit') m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.35 }));
      else if (itemType === 'fuse') { m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 10), mat); m.rotation.z = Math.PI / 2; }
      else if (itemType === 'note') m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.36), pillowMat);
      else m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.08), mat);
      g.add(m);
      interactables.push({ id, type: 'pickup', itemType, label, x, y: fy, z, floor, meshGroup: g, collected: false, ...extra });
    }

    function addSaveTape(id, name, x, fy, z, floor) {
      const g = new THREE.Group();
      g.position.set(x, fy, z);
      worldGroup.add(g);
      const table = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.5), woodMat);
      table.position.y = 0.375; g.add(table);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.24), darkMetalMat);
      tape.position.y = 0.81; g.add(tape);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38ffaa }));
      led.position.set(0.12, 0.89, 0.08); g.add(led);
      addBoxCollider(x, fy, z, 0.8, 0.8, 0.55);
      interactables.push({ id, type: 'save', label: `SAVE CHECKPOINT (${name})`, saveName: name, x, y: fy + 0.85, z, floor });
    }

    // ==================== POPULATE ALL 13 ENVIRONMENTS ====================

    // 1. MAIN RECEPTION (Floor 1: c=5..9, r=1..3, double-height 6.2m)
    addCeilingLight(7 * CELL, 0, 2 * CELL, 0xfff0d4, 3.4, 24, 'none', 6.2);
    // Globe Chandelier (Reference 3)
    addMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 8), darkMetalMat, 7 * CELL, 5.2, 2 * CELL);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addMesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff2cc }), 7 * CELL + Math.cos(a) * 0.65, 4.3, 2 * CELL + Math.sin(a) * 0.65);
    }
    addDeskWithComputer(7 * CELL, 0, 2.2 * CELL, 0, 3.4);
    addSaveTape('save_rec', 'Main Reception', 5.6 * CELL, 0, 1.6 * CELL, 1);
    // Waiting room chairs (Reference 3)
    addMesh(new THREE.BoxGeometry(0.75, 0.72, 0.72), darkMetalMat, 5.6 * CELL, 0.36, 3.1 * CELL);
    addMesh(new THREE.BoxGeometry(0.75, 0.72, 0.72), darkMetalMat, 8.4 * CELL, 0.36, 3.1 * CELL);
    addBloodDecal(7 * CELL, 0, 3.1 * CELL, 2.4);
    addDaylightWindow(6 * CELL, 0, 0.6 * CELL, 0);
    addDaylightWindow(8 * CELL, 0, 0.6 * CELL, 0);
    addSignPlaque('RECEPTION', 7 * CELL, 0, 3.7 * CELL, 0);

    // 2. LONG HOSPITAL CORRIDORS (Floor 1 & Floor 2)
    [3, 5, 7, 9, 11].forEach(c => {
      addCeilingLight(c * CELL, 0, 5 * CELL, 0xfff6e5, 2.1, 15, c === 9 ? 'slow' : 'none');
      addCeilingLight(c * CELL, FLOOR_H, 5 * CELL, 0xf2f8ff, 2.1, 15, c === 7 ? 'flicker' : 'none');
    });
    addSignPlaque('EXIT', 7 * CELL, 0, 4.35 * CELL, 0, true);
    addSignPlaque('EMERGENCY', 2 * CELL, 0, 4.35 * CELL, 0);
    addSignPlaque('STAFF', 12 * CELL, 0, 4.35 * CELL, 0);
    addSignPlaque('WARD 101', 5 * CELL, 0, 5.65 * CELL, Math.PI);
    addSignPlaque('ICU', 9 * CELL, 0, 5.65 * CELL, Math.PI);
    addSignPlaque('PHARMACY', 12 * CELL, 0, 5.65 * CELL, Math.PI);
    addBloodDecal(6.5 * CELL, 0, 5 * CELL, 1.5, true, Math.PI / 2);
    addBloodDecal(9.8 * CELL, 0, 5 * CELL, 1.5, true, 0.2);
    addRadiator(4 * CELL, 0, 4.65 * CELL, 0);
    addWheelchair(10.5 * CELL, 0, 4.8 * CELL, -0.5);

    // 3. PATIENT WARD 101 (Floor 1: c=4..6, r=7..11) — Player Spawn!
    addCeilingLight(5 * CELL, 0, 8.5 * CELL, 0xfff8eb, 2.4, 16);
    addCeilingLight(5 * CELL, 0, 10.5 * CELL, 0xfff8eb, 2.0, 15);
    addDaylightWindow(6.4 * CELL, 0, 9.5 * CELL, -Math.PI / 2);
    addHospitalBed('bed_w101_a', 4.3 * CELL, 0, 8.2 * CELL, 0, 1, true);
    addHospitalBed('bed_w101_b', 4.3 * CELL, 0, 10.2 * CELL, 0, 1, true);
    addIVStandAndPump(4.8 * CELL, 0, 7.6 * CELL);
    addDrawerCabinet('drawer_w101', 6.1 * CELL, 0, 8.4 * CELL, -Math.PI / 2, 1, {
      itemType: 'battery', amount: 45, message: 'Found Flashlight Battery (+45%) in Ward 101 drawer.'
    });
    addPickup('note_start', 'note', 'READ HOSPITAL BRIEFING', 5.8 * CELL, 0.95, 8.4 * CELL, 1, 0xffe4a0, {
      title: 'ST. JUDE HOSPITAL — LOCKDOWN',
      body: 'A violent entity stalks the wards. You can HIDE inside steel lockers or UNDER hospital beds. Search Emergency (ER) for the Basement Key, Staff Room for the Surgical Key, and restore Basement Generator Power to unlock the Main Exit & Elevator.'
    });
    addSaveTape('save_w101', 'Ward 101', 6.1 * CELL, 0, 10.6 * CELL, 1);

    // 4. ICU (Floor 1: c=8..10, r=7..11)
    addCeilingLight(9 * CELL, 0, 8.5 * CELL, 0xf2f8ff, 2.3, 16);
    addCeilingLight(9 * CELL, 0, 10.5 * CELL, 0xf2f8ff, 2.0, 14);
    addHospitalBed('bed_icu_a', 8.4 * CELL, 0, 8.4 * CELL, 0, 1, true);
    addHospitalBed('bed_icu_b', 8.4 * CELL, 0, 10.3 * CELL, 0, 1, true);
    addPatientMonitor(9.5 * CELL, 0, 8.2 * CELL, -Math.PI / 2);
    addPatientMonitor(9.5 * CELL, 0, 10.1 * CELL, -Math.PI / 2);
    addOxygenCylinder(10.4 * CELL, 0, 7.8 * CELL);
    addOxygenCylinder(10.4 * CELL, 0, 9.8 * CELL);
    addIVStandAndPump(9.2 * CELL, 0, 9.0 * CELL);
    addPickup('med_icu', 'medkit', 'PICK UP ICU MEDKIT', 9.5 * CELL, 0.15, 11 * CELL, 1, 0xff4444, { amount: 45 });

    // 5. EMERGENCY DEPARTMENT / ER (Floor 1: c=1..3, r=1..3)
    addCeilingLight(2 * CELL, 0, 2 * CELL, 0xfff8f0, 2.5, 16);
    addDaylightWindow(0.6 * CELL, 0, 2 * CELL, Math.PI / 2);
    addAutopsyOrSurgicalTable(1.6 * CELL, 0, 1.5 * CELL, 0, true);
    addOxygenCylinder(3.2 * CELL, 0, 1.5 * CELL);
    addPatientMonitor(2.9 * CELL, 0, 2.2 * CELL, -Math.PI / 2);
    addWheelchair(1.5 * CELL, 0, 3.0 * CELL, 0.8);
    addPickup('key_basement', 'key', 'PICK UP BASEMENT KEY', 1.6 * CELL, 0.96, 1.5 * CELL, 1, 0xffb84d, {
      keyId: 'basement_key', keyName: 'Basement Key'
    });
    addPickup('bat_er', 'battery', 'PICK UP BATTERY', 3.1 * CELL, 0.15, 3.1 * CELL, 1, 0x50e8ff, { amount: 45 });

    // 6. STAFF ROOM (Floor 1: c=11..13, r=1..3)
    addCeilingLight(12 * CELL, 0, 2 * CELL, 0xfff3de, 2.3, 15);
    addDeskWithComputer(12.2 * CELL, 0, 1.5 * CELL, 0, 1.6);
    addLocker('locker_staff_1', 13.4 * CELL, 0, 2.0 * CELL, -Math.PI / 2, 1);
    addLocker('locker_staff_2', 13.4 * CELL, 0, 3.1 * CELL, -Math.PI / 2, 1);
    addDrawerCabinet('drawer_staff', 11.4 * CELL, 0, 2.9 * CELL, Math.PI / 2, 1, {
      itemType: 'key', keyId: 'surgical_key', keyName: 'Surgical Wing Key',
      message: 'Found Surgical Wing Key in Staff Room desk drawer!'
    });

    // 7. PHARMACY + VAULT (Floor 1: c=12..13, r=7..11)
    addCeilingLight(12.5 * CELL, 0, 7.8 * CELL, 0xf2faff, 2.2, 14);
    addCeilingLight(12.5 * CELL, 0, 10.5 * CELL, 0xa8ffe6, 1.8, 12);
    addDeskWithComputer(13.2 * CELL, 0, 7.6 * CELL, -Math.PI / 2, 1.4);
    // Medicine Shelves
    addMesh(new THREE.BoxGeometry(0.45, 1.9, 1.8), whiteMat, 11.75 * CELL, 0.95, 7.8 * CELL);
    addPickup('note_pharm', 'note', 'READ PHARMACY CODE', 12.2 * CELL, 0.15, 8.2 * CELL, 1, 0xffe4a0, {
      title: 'PHARMACY NARCOTICS VAULT',
      body: 'Vault keypad PIN set to 4 - 1 - 9. Containment Override Key is secured inside.'
    });
    addPickup('key_override', 'key', 'PICK UP CONTAINMENT KEY', 12.5 * CELL, 0.15, 10.6 * CELL, 1, 0xff5555, {
      keyId: 'override_key', keyName: 'Containment Override Key'
    });
    addPickup('med_pharm', 'medkit', 'PICK UP MEDKIT', 13.1 * CELL, 0.15, 10.6 * CELL, 1, 0xff4444, { amount: 50 });

    // 8. OPERATION THEATER (Floor 2: c=4..10, r=7..10)
    const otX = 7 * CELL, otZ = 8.5 * CELL;
    addCeilingLight(otX, FLOOR_H, otZ, 0xe8fbff, 3.2, 20);
    addCeilingLight(5 * CELL, FLOOR_H, 8.5 * CELL, 0xf2f8ff, 2.0, 14);
    addCeilingLight(9 * CELL, FLOOR_H, 8.5 * CELL, 0xf2f8ff, 2.0, 14);
    // Multi-pod surgical light above operation table
    addMesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 8), steelMat, otX, FLOOR_H + WALL_H - 0.7, otZ);
    addMesh(new THREE.CylinderGeometry(0.72, 0.85, 0.14, 14), new THREE.MeshStandardMaterial({ color: 0xe6f8ff, emissive: 0xaaf5ff, emissiveIntensity: 0.9 }), otX, FLOOR_H + WALL_H - 1.35, otZ);
    addAutopsyOrSurgicalTable(otX, FLOOR_H, otZ, 0.15, true);
    addPatientMonitor(otX + 1.5, FLOOR_H, otZ - 0.9, -0.5);
    addIVStandAndPump(otX - 1.4, FLOOR_H, otZ - 0.7);
    addOxygenCylinder(otX + 1.7, FLOOR_H, otZ + 0.8);
    addDrawerCabinet('drawer_ot_fuse', 9.8 * CELL, FLOOR_H, 8.6 * CELL, -Math.PI / 2, 2, {
      itemType: 'fuse', fuseId: 'fuse_1', message: 'Found Industrial Fuse #1 in Operation Theater cabinet!'
    });
    addSignPlaque('SURGERY', 5 * CELL, FLOOR_H, 5.65 * CELL, Math.PI);

    // 9. X-RAY ROOM (Floor 2: c=4..5, r=1..3)
    addCeilingLight(4.5 * CELL, FLOOR_H, 2 * CELL, 0xf0f7ff, 2.3, 15);
    // Glowing X-Ray Radiograph Lightbox Wall (Reference 2!)
    addMesh(new THREE.BoxGeometry(2.6, 1.3, 0.14), new THREE.MeshBasicMaterial({ map: tex.xrayMap }), 4.5 * CELL, FLOOR_H + 2.1, 0.75 * CELL);
    addAutopsyOrSurgicalTable(4.5 * CELL, FLOOR_H, 2.2 * CELL, 0, false);
    addDeskWithComputer(5.2 * CELL, FLOOR_H, 3.2 * CELL, Math.PI, 1.2);
    addPickup('note_lab_pin', 'note', 'READ X-RAY LAB MEMO', 4.5 * CELL, FLOOR_H + 0.95, 2.2 * CELL, 2, 0xffe4a0, {
      title: 'MEDICAL LAB QUARANTINE PIN',
      body: 'Master Exit Keycard was locked inside the Medical Laboratory. Security PIN: 0 - 4 - 2 - 7. Two Industrial Fuses are needed for the Basement Generator.'
    });
    addSignPlaque('X-RAY', 4 * CELL, FLOOR_H, 4.35 * CELL, 0);

    // 10. MEDICAL LABORATORY (Floor 2: c=7..10, r=1..3)
    addCeilingLight(8.5 * CELL, FLOOR_H, 2 * CELL, 0xf4fbff, 2.6, 17);
    addDeskWithComputer(7.8 * CELL, FLOOR_H, 1.4 * CELL, 0, 2.2);
    addDeskWithComputer(9.6 * CELL, FLOOR_H, 1.4 * CELL, 0, 1.8);
    addSaveTape('save_f2', 'Medical Lab', 10.2 * CELL, FLOOR_H, 2.8 * CELL, 2);
    addPickup('key_master', 'key', 'PICK UP MASTER KEYCARD', 8.5 * CELL, FLOOR_H + 0.15, 2.4 * CELL, 2, 0x38ffaa, {
      keyId: 'master_keycard', keyName: 'Master Exit Keycard'
    });
    addLocker('locker_f2_cor', 2.4 * CELL, FLOOR_H, 2.0 * CELL, Math.PI / 2, 2);
    addSignPlaque('LABORATORY', 8 * CELL, FLOOR_H, 4.35 * CELL, 0);

    // 11. UNDERGROUND BASEMENT & BOILER ROOM (Floor 0: c=5..13, r=1..3 + Corridor r=5)
    const by = -FLOOR_H;
    addCeilingLight(7 * CELL, by, 2 * CELL, 0xfff3dc, 2.2, 16, 'slow');
    addCeilingLight(11 * CELL, by, 2 * CELL, 0xfff3dc, 2.1, 16);
    addCeilingLight(4 * CELL, by, 5 * CELL, 0xf0f6f8, 2.0, 15, 'flicker');
    addCeilingLight(9 * CELL, by, 5 * CELL, 0xf0f6f8, 2.0, 15);
    // Overhead galvanized HVAC ductwork & pipes (Reference 1!)
    addMesh(new THREE.BoxGeometry(24, 0.55, 0.85), steelMat, 8.5 * CELL, by + WALL_H - 0.35, 2.5 * CELL);
    addMesh(new THREE.CylinderGeometry(0.12, 0.12, 28, 8), darkMetalMat, 8 * CELL, by + WALL_H - 0.25, 5 * CELL, 0, 0, Math.PI / 2);
    addRadiator(6 * CELL, by, 0.85 * CELL, 0);
    addLocker('locker_base_1', 12.8 * CELL, by, 2.2 * CELL, -Math.PI / 2, 0);
    addSaveTape('save_base', 'Boiler Room', 5.6 * CELL, by, 1.4 * CELL, 0);

    // Main Generator Breaker Puzzle
    addMesh(new THREE.BoxGeometry(1.0, 1.45, 0.32), darkMetalMat, 9.5 * CELL, by + 1.45, 0.78 * CELL);
    const fuseLed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4433 }));
    fuseLed.position.set(9.5 * CELL, by + 1.95, 0.96 * CELL);
    worldGroup.add(fuseLed);
    interactables.push({ id: 'puzzle_fusebox', type: 'fusebox', label: 'GENERATOR BREAKER BOX', x: 9.5 * CELL, y: by + 1.4, z: 1.0 * CELL, floor: 0, ledMesh: fuseLed });

    // Containment Purge Console
    addMesh(new THREE.BoxGeometry(0.9, 1.2, 0.45), new THREE.MeshStandardMaterial({ color: 0x6b2222, roughness: 0.4 }), 12.5 * CELL, by + 0.6, 1.2 * CELL);
    addBoxCollider(12.5 * CELL, by, 1.2 * CELL, 0.95, 1.2, 0.5);
    interactables.push({ id: 'purge_console', type: 'purge', label: 'CONTAINMENT PURGE CONSOLE', x: 12.5 * CELL, y: by + 1.1, z: 1.2 * CELL, floor: 0 });

    // Secret Sub-Lab behind Crouch Vent (c=1..3, r=1..3)
    addCeilingLight(2 * CELL, by, 2 * CELL, 0xffe8d6, 1.9, 14);
    addPickup('item_crowbar', 'crowbar', 'PICK UP RUSTED CROWBAR', 1.5 * CELL, by + 0.15, 2.5 * CELL, 0, 0xffaa33, { keyId: 'crowbar', keyName: 'Rusted Crowbar' });
    addMesh(new THREE.BoxGeometry(1.4, 0.14, 1.4), darkMetalMat, 2 * CELL, by + 0.07, 1.2 * CELL);
    interactables.push({ id: 'escape_sewer_hatch', type: 'sewer_hatch', label: 'SEWER DRAINAGE HATCH', x: 2 * CELL, y: by + 0.2, z: 1.2 * CELL, floor: 0 });

    // 12. MORGUE (Floor 0: c=8..13, r=7..11) — Reference 2!
    addCeilingLight(10.5 * CELL, by, 8.5 * CELL, 0xe8f6ff, 2.5, 18);
    addCeilingLight(10.5 * CELL, by, 10.5 * CELL, 0xe8f6ff, 2.2, 16);
    addMesh(new THREE.BoxGeometry(2.6, 1.3, 0.14), new THREE.MeshBasicMaterial({ map: tex.xrayMap }), 10.5 * CELL, by + 2.1, 6.65 * CELL);
    addAutopsyOrSurgicalTable(9.2 * CELL, by, 8.8 * CELL, 0, false);
    addAutopsyOrSurgicalTable(11.6 * CELL, by, 8.8 * CELL, 0, true);
    addBloodDecal(11.6 * CELL, by, 9.4 * CELL, 2.6);
    addDeskWithComputer(9.5 * CELL, by, 10.8 * CELL, Math.PI, 1.4);
    addDrawerCabinet('drawer_morgue_fuse', 13.1 * CELL, by, 8.6 * CELL, -Math.PI / 2, 0, {
      itemType: 'fuse', fuseId: 'fuse_2', message: 'Found Industrial Fuse #2 in Morgue Drawer!'
    });
    addPickup('bat_morgue', 'battery', 'PICK UP BATTERY', 8.5 * CELL, by + 0.15, 10.8 * CELL, 0, 0x50e8ff, { amount: 45 });
    addSignPlaque('MORGUE', 10 * CELL, by, 5.65 * CELL, Math.PI);

    // 13. BASEMENT STORAGE (c=4..6, r=7..10)
    addCeilingLight(5 * CELL, by, 8.8 * CELL, 0xfff0d8, 2.0, 14);
    addHospitalBed('bed_base_st', 5.5 * CELL, by, 9.2 * CELL, Math.PI / 2, 0, true);
    addPickup('med_base', 'medkit', 'PICK UP MEDKIT', 4.5 * CELL, by + 0.15, 8.2 * CELL, 0, 0xff4444, { amount: 45 });

    // Patrol Waypoints across all 3 floors
    [
      { x: 7 * CELL, y: 0, z: 2 * CELL, floor: 1 },
      { x: 3 * CELL, y: 0, z: 5 * CELL, floor: 1 },
      { x: 7 * CELL, y: 0, z: 5 * CELL, floor: 1 },
      { x: 11 * CELL, y: 0, z: 5 * CELL, floor: 1 },
      { x: 9 * CELL, y: 0, z: 9 * CELL, floor: 1 },
      { x: 5 * CELL, y: 0, z: 9 * CELL, floor: 1 },
      { x: 4 * CELL, y: FLOOR_H, z: 5 * CELL, floor: 2 },
      { x: 9 * CELL, y: FLOOR_H, z: 5 * CELL, floor: 2 },
      { x: 7 * CELL, y: FLOOR_H, z: 8.5 * CELL, floor: 2 },
      { x: 5 * CELL, y: by, z: 5 * CELL, floor: 0 },
      { x: 9 * CELL, y: by, z: 5 * CELL, floor: 0 },
      { x: 8 * CELL, y: by, z: 2 * CELL, floor: 0 },
      { x: 10.5 * CELL, y: by, z: 8.8 * CELL, floor: 0 }
    ].forEach(p => patrolPoints.push(p));

    function getGroundY(x, z, currentY) {
      if (Math.abs(x - 1 * CELL) < CELL * 0.45 && z >= 4.5 * CELL && z <= 6.5 * CELL && currentY > -1.5) {
        const t = (6.5 * CELL - z) / (2.0 * CELL);
        return Math.max(0, Math.min(FLOOR_H, t * FLOOR_H));
      }
      if (Math.abs(x - 1 * CELL) < CELL * 0.45 && z >= 7.5 * CELL && z <= 9.5 * CELL && currentY < 2.4) {
        const t = (z - 7.5 * CELL) / (2.0 * CELL);
        return -Math.max(0, Math.min(FLOOR_H, t * FLOOR_H));
      }
      if (currentY > FLOOR_H * 0.5) return FLOOR_H;
      if (currentY < -FLOOR_H * 0.5) return -FLOOR_H;
      return 0;
    }

    function resolveCollision(pos, radius, eyeHeight) {
      const playerBottom = pos.y;
      const playerTop = pos.y + eyeHeight + 0.18;
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (b.disabled) continue;
        if (playerTop <= b.minY + 0.05 || playerBottom >= b.maxY - 0.05) continue;
        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = radius - dist;
            pos.x += (dx / dist) * overlap;
            pos.z += (dz / dist) * overlap;
          } else {
            pos.x += radius;
          }
        }
      }
    }

    function hasLineOfSight(a, b) {
      if (Math.abs(a.y - b.y) > 2.2) return false;
      const steps = 16;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + 1.2;
        const pz = a.z + (b.z - a.z) * t;
        for (let i = 0; i < colliders.length; i++) {
          const col = colliders[i];
          if (col.disabled || col.vent) continue;
          if (px >= col.minX && px <= col.maxX && py >= col.minY && py <= col.maxY && pz >= col.minZ && pz <= col.maxZ) {
            return false;
          }
        }
      }
      return true;
    }

    return {
      CELL, FLOOR_H, FLOOR_Y,
      worldGroup, colliders, doors, interactables, lockers, hideBeds, lights, patrolPoints,
      getGroundY, resolveCollision, hasLineOfSight
    };
  }

  return { build };
})();
