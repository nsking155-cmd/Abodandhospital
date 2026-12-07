// Main 3D Horror Engine — Balanced Realistic Lighting, 13 Environments, Elevator, Under-Bed Hiding & Controls
(function () {
  let renderer, scene, camera, map, monster;
  let flashlight, dustPoints, handGroup;
  let clock = new THREE.Clock();
  let animId = null;

  const settings = {
    quality: 'high',
    sensitivity: 1.0,
    volume: 0.85,
    invertY: false
  };

  let gameState = {
    started: false,
    paused: false,
    dead: false,
    ended: false,
    difficulty: 'survival',
    elapsedSec: 0,
    health: 100,
    maxHealth: 150,
    stamina: 100,
    battery: 100,
    flashlightOn: true,
    crouching: false,
    sprinting: false,
    hiding: false,
    hideMode: null, // 'locker' | 'bed'
    currentHideSpot: null,
    pos: new THREE.Vector3(5.3 * 4.0, 0, 9.2 * 4.0),
    yaw: 0,
    pitch: 0,
    eyeHeight: 1.65,
    keys: [],
    fuses: [],
    powerRestored: false,
    purgeActive: false,
    openedDoors: [],
    openedDrawers: [],
    collectedPickups: []
  };

  const input = {
    joyX: 0, joyY: 0,
    keysDown: {},
    sprintBtn: false,
    walkBob: 0,
    shakeTimer: 0,
    hurtAlpha: 0,
    jumpscareTimer: 0,
    activeInteract: null,
    toastTimer: 0
  };

  let activeKeypadDoor = null;
  let keypadBuffer = '';
  let fuseSeq = [];

  const $ = id => document.getElementById(id);

  function showToast(msg, duration = 3.2) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('visible');
    input.toastTimer = duration;
  }

  function initThree() {
    const canvas = $('glcanvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.quality !== 'low', powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;

    scene = new THREE.Scene();
    // Realistic hospital ambient tone — NEVER pure black!
    scene.background = new THREE.Color(0x1b201e);
    scene.fog = new THREE.FogExp2(0x1e2321, 0.015);

    camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 65);
    scene.add(camera);

    // Balanced realistic lighting across all floors & corridors
    const hemi = new THREE.HemisphereLight(0xf3f6f2, 0x5c5448, 0.96);
    scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xd9dfdc, 0.42);
    scene.add(ambient);

    const tex = HospitalTextures.init();
    map = HospitalMap.build(scene, tex);
    monster = HospitalMonster.create(scene, map);

    buildFlashlightHand();

    // Subtle indoor air motes
    const pCount = 180;
    const pGeo = new THREE.BufferGeometry();
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (Math.random() - 0.5) * 44;
      pArr[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pArr[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    dustPoints = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xdfe8e4, size: 0.028, transparent: true, opacity: 0.25 }));
    scene.add(dustPoints);

    applyQualitySettings();
    onResize();
    window.addEventListener('resize', onResize);
  }

  function buildFlashlightHand() {
    handGroup = new THREE.Group();
    handGroup.position.set(0.28, -0.24, -0.44);
    camera.add(handGroup);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x8a6b5c, roughness: 0.72 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.85 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x22282a, roughness: 0.32, metalness: 0.85 });

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.34, 8), sleeveMat);
    arm.rotation.x = Math.PI / 2.3;
    arm.position.set(0.05, -0.07, 0.16);
    handGroup.add(arm);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.09), skinMat);
    palm.position.set(-0.01, -0.01, 0.02);
    handGroup.add(palm);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.021, 0.22, 12), metalMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(-0.02, 0.01, -0.02);
    handGroup.add(body);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.025, 0.06, 12), metalMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(-0.02, 0.01, -0.14);
    handGroup.add(head);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), new THREE.MeshBasicMaterial({ color: 0xfff8e8 }));
    lens.position.set(-0.02, 0.01, -0.172);
    handGroup.add(lens);

    // Balanced realistic tactical flashlight beam
    flashlight = new THREE.SpotLight(0xfff6e5, 3.0, 26, 0.56, 0.55, 1.3);
    flashlight.position.set(-0.02, 0.01, -0.18);
    flashlight.target.position.set(0, 0, -6);
    handGroup.add(flashlight);
    handGroup.add(flashlight.target);
  }

  function applyQualitySettings() {
    if (!renderer) return;
    const q = settings.quality;
    const dpr = window.devicePixelRatio || 1;
    let ratio = 1, shadowEnabled = false, shadowSize = 512;
    if (q === 'low') { ratio = Math.min(dpr, 0.85); shadowEnabled = false; }
    else if (q === 'medium') { ratio = Math.min(dpr, 1.15); shadowEnabled = true; shadowSize = 512; }
    else if (q === 'high') { ratio = Math.min(dpr, 1.5); shadowEnabled = true; shadowSize = 1024; }
    else { ratio = Math.min(dpr, 2.0); shadowEnabled = true; shadowSize = 2048; }

    renderer.setPixelRatio(ratio);
    renderer.shadowMap.enabled = shadowEnabled;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (flashlight) {
      flashlight.castShadow = shadowEnabled;
      flashlight.shadow.mapSize.set(shadowSize, shadowSize);
      flashlight.shadow.bias = -0.0005;
    }
    if (dustPoints) dustPoints.visible = q !== 'low';
    HospitalAudio.setVolume(settings.volume);
  }

  function onResize() {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function resetState(difficulty = 'survival') {
    gameState = {
      started: true,
      paused: false,
      dead: false,
      ended: false,
      difficulty,
      elapsedSec: 0,
      health: 100,
      maxHealth: 150,
      stamina: 100,
      battery: 100,
      flashlightOn: true,
      crouching: false,
      sprinting: false,
      hiding: false,
      hideMode: null,
      currentHideSpot: null,
      pos: new THREE.Vector3(5.3 * map.CELL, 0, 9.2 * map.CELL),
      yaw: 0,
      pitch: 0,
      eyeHeight: 1.65,
      keys: [],
      fuses: [],
      powerRestored: false,
      purgeActive: false,
      openedDoors: [],
      openedDrawers: [],
      collectedPickups: []
    };
    monster.setPosition(11 * map.CELL, 0, 5 * map.CELL);
    monster.state.mode = 'PATROL';
    $('death-screen').classList.add('hidden');
    $('locker-overlay').classList.add('hidden');
    $('bed-overlay').classList.add('hidden');
    $('btn-light').classList.add('active');
    updateInventoryUI();
    showToast('Ward 101. Find the Basement Key in Emergency (ER) and restore hospital power.', 5.0);
  }

  function applySavedCheckpoint(data) {
    resetState(data.difficulty || 'survival');
    gameState.elapsedSec = data.elapsedSec || 0;
    gameState.health = data.health ?? 100;
    gameState.stamina = data.stamina ?? 100;
    gameState.battery = data.battery ?? 100;
    gameState.pos.set(data.px ?? 5.3 * map.CELL, data.py ?? 0, data.pz ?? 9.2 * map.CELL);
    gameState.yaw = data.yaw ?? 0;
    gameState.keys = data.keys || [];
    gameState.fuses = data.fuses || [];
    gameState.powerRestored = !!data.powerRestored;
    gameState.purgeActive = !!data.purgeActive;
    gameState.openedDoors = data.openedDoors || [];
    gameState.openedDrawers = data.openedDrawers || [];
    gameState.collectedPickups = data.collectedPickups || [];

    for (const d of map.doors) {
      if (gameState.openedDoors.includes(d.id)) {
        d.isOpen = true;
        d.currentAngle = -Math.PI / 2.1;
        d.targetAngle = -Math.PI / 2.1;
        d.pivot.rotation.y = d.currentAngle;
        d.collider.disabled = true;
      }
    }
    for (const item of map.interactables) {
      if (item.type === 'drawer' && gameState.openedDrawers.includes(item.id)) {
        item.opened = true;
        item.drawerMesh.position.z = 0.34;
      }
      if (item.type === 'pickup' && gameState.collectedPickups.includes(item.id)) {
        item.collected = true;
        item.meshGroup.visible = false;
      }
      if (item.type === 'fusebox' && gameState.powerRestored && item.ledMesh) {
        item.ledMesh.material.color.setHex(0x38ff88);
      }
    }
    updateInventoryUI();
    showToast('Checkpoint Loaded.', 2.8);
  }

  function serializeCheckpoint(name = 'Auto') {
    return JSON.stringify({
      saveName: name,
      floor: getCurrentFloor(),
      difficulty: gameState.difficulty,
      elapsedSec: Math.round(gameState.elapsedSec),
      health: Math.round(gameState.health),
      stamina: Math.round(gameState.stamina),
      battery: Math.round(gameState.battery),
      px: gameState.pos.x,
      py: gameState.pos.y,
      pz: gameState.pos.z,
      yaw: gameState.yaw,
      keys: gameState.keys,
      fuses: gameState.fuses,
      powerRestored: gameState.powerRestored,
      purgeActive: gameState.purgeActive,
      openedDoors: gameState.openedDoors,
      openedDrawers: gameState.openedDrawers,
      collectedPickups: gameState.collectedPickups,
      timestamp: Date.now()
    });
  }

  function saveCheckpoint(name = 'Tape Recorder') {
    const json = serializeCheckpoint(name);
    if (window.HospitalBridge && window.HospitalBridge.onSaveCheckpoint) {
      window.HospitalBridge.onSaveCheckpoint(json);
    } else {
      try { localStorage.setItem('hospital_save', json); } catch (e) {}
    }
    HospitalAudio.playSaveChime();
    showToast(`Checkpoint Saved (${name})`, 3.0);
  }

  function getCurrentFloor() {
    if (gameState.pos.y > 2.2) return 2;
    if (gameState.pos.y < -2.2) return 0;
    return 1;
  }

  function updateInventoryUI() {
    const labels = [];
    if (gameState.keys.includes('basement_key')) labels.push('Basement Key');
    if (gameState.keys.includes('surgical_key')) labels.push('Surgical Key');
    if (gameState.keys.includes('master_keycard')) labels.push('Master Keycard');
    if (gameState.keys.includes('override_key')) labels.push('Override Key');
    if (gameState.keys.includes('crowbar')) labels.push('Crowbar');
    if (gameState.fuses.length > 0 && !gameState.powerRestored) labels.push(`Fuses: ${gameState.fuses.length}/2`);
    if (gameState.powerRestored) labels.push('POWER ON');
    if (gameState.purgeActive) labels.push('PURGE ARMED');
    $('inv-strip').textContent = labels.length ? labels.join('  •  ') : 'No Key Items';

    let obj = 'Search Emergency (ER) for Basement Key & Staff Room for Surgical Key.';
    if (gameState.purgeActive) obj = 'Containment Purge active! Escape via Floor 2 Rooftop Exit.';
    else if (gameState.powerRestored && gameState.keys.includes('master_keycard')) obj = 'Power & Keycard ready! Escape through Main Reception Gate.';
    else if (gameState.powerRestored) obj = 'Power online! Check Floor 2 X-Ray Room for Lab PIN to claim Master Keycard.';
    else if (gameState.fuses.length >= 2) obj = 'Insert both Fuses into the Basement Boiler Breaker Box.';
    else if (gameState.keys.includes('basement_key')) obj = 'Collect 2 Industrial Fuses (Floor 2 Operation Theater & Basement Morgue).';
    $('objective-text').textContent = obj;
  }

  function openDoor(d) {
    d.isOpen = true;
    d.targetAngle = -Math.PI / 2.05;
    d.collider.disabled = true;
    if (!gameState.openedDoors.includes(d.id)) gameState.openedDoors.push(d.id);
    HospitalAudio.playDoorCreak(d, false);
    monster.notifyNoise(d.x, d.y, d.z, 14);
  }

  function triggerEnding(endingId) {
    gameState.ended = true;
    gameState.started = false;
    if (document.pointerLockElement) document.exitPointerLock();
    if (window.HospitalBridge && window.HospitalBridge.onEndingReached) {
      window.HospitalBridge.onEndingReached(endingId, Math.round(gameState.elapsedSec));
    } else {
      alert(`ESCAPED! Ending ${endingId} in ${Math.round(gameState.elapsedSec)}s`);
    }
  }

  function handleInteract(item) {
    if (!item) return;
    HospitalAudio.unlock();

    if (item.type === 'locker') {
      if (!gameState.hiding) {
        gameState.hiding = true;
        gameState.hideMode = 'locker';
        gameState.currentHideSpot = item.ref;
        gameState.flashlightOn = false;
        $('btn-light').classList.remove('active');
        $('locker-overlay').classList.remove('hidden');
        HospitalAudio.playDoorCreak(item, false);
        showToast('Hiding inside locker.', 2.2);
      }
      return;
    }

    if (item.type === 'hide_bed') {
      if (!gameState.hiding) {
        gameState.hiding = true;
        gameState.hideMode = 'bed';
        gameState.currentHideSpot = item.ref;
        gameState.flashlightOn = false;
        $('btn-light').classList.remove('active');
        $('bed-overlay').classList.remove('hidden');
        showToast('Hiding under hospital bed. Watch the floor!', 2.4);
      }
      return;
    }

    if (item.type === 'elevator') {
      if (!gameState.powerRestored && gameState.difficulty !== 'story') {
        HospitalAudio.playDoorCreak(item, true);
        showToast('Elevator offline — Restore Basement Generator Power (or use Stairwell).', 3.4);
        return;
      }
      $('elevator-modal').classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }

    if (item.type === 'door') {
      const d = item.ref;
      if (d.endingType === 'A') {
        if (!gameState.powerRestored || !gameState.keys.includes('master_keycard')) {
          HospitalAudio.playDoorCreak(d, true);
          showToast(d.lockedText, 3.2);
          return;
        }
        triggerEnding('A');
        return;
      }
      if (d.endingType === 'C') {
        if (!gameState.purgeActive) {
          HospitalAudio.playDoorCreak(d, true);
          showToast(d.lockedText, 3.2);
          return;
        }
        triggerEnding('C');
        return;
      }
      if (d.reqKeypad && !d.isOpen) {
        activeKeypadDoor = d;
        keypadBuffer = '';
        $('keypad-display').textContent = '----';
        $('keypad-title').textContent = d.lockedText;
        $('keypad-modal').classList.remove('hidden');
        if (document.pointerLockElement) document.exitPointerLock();
        return;
      }
      if (d.reqKey && !gameState.keys.includes(d.reqKey)) {
        HospitalAudio.playDoorCreak(d, true);
        showToast(d.lockedText, 3.2);
        return;
      }
      if (!d.isOpen) {
        openDoor(d);
      } else {
        d.isOpen = false;
        d.targetAngle = 0;
        d.collider.disabled = false;
        HospitalAudio.playDoorCreak(d, false);
      }
      return;
    }

    if (item.type === 'drawer') {
      if (item.opened) { showToast('Drawer is empty.', 1.8); return; }
      item.opened = true;
      item.drawerMesh.position.z = 0.34;
      if (!gameState.openedDrawers.includes(item.id)) gameState.openedDrawers.push(item.id);
      HospitalAudio.playDrawerSlide(item);
      const l = item.loot;
      if (l.itemType === 'battery') gameState.battery = Math.min(100, gameState.battery + l.amount);
      else if (l.itemType === 'medkit') gameState.health = Math.min(gameState.maxHealth, gameState.health + l.amount);
      else if (l.itemType === 'key') gameState.keys.push(l.keyId);
      else if (l.itemType === 'fuse') gameState.fuses.push(l.fuseId);
      HospitalAudio.playPickup(l.itemType === 'key' || l.itemType === 'fuse');
      showToast(l.message, 3.5);
      updateInventoryUI();
      return;
    }

    if (item.type === 'pickup' && !item.collected) {
      if (item.itemType === 'note') {
        $('note-title').textContent = item.title;
        $('note-body').textContent = item.body;
        $('note-modal').classList.remove('hidden');
        if (document.pointerLockElement) document.exitPointerLock();
        HospitalAudio.playPickup(false);
        return;
      }
      item.collected = true;
      item.meshGroup.visible = false;
      gameState.collectedPickups.push(item.id);
      if (item.itemType === 'battery') {
        gameState.battery = Math.min(100, gameState.battery + (item.amount || 45));
        showToast(`Battery Recharged (+${item.amount || 45}%)`, 2.5);
      } else if (item.itemType === 'medkit') {
        gameState.health = Math.min(gameState.maxHealth, gameState.health + (item.amount || 40));
        showToast(`Medkit Applied (+${item.amount || 40} HP)`, 2.5);
      } else if (item.itemType === 'key' || item.itemType === 'crowbar') {
        if (!gameState.keys.includes(item.keyId)) gameState.keys.push(item.keyId);
        showToast(`Acquired: ${item.keyName}`, 3.2);
      }
      HospitalAudio.playPickup(item.itemType === 'key' || item.itemType === 'crowbar');
      updateInventoryUI();
      return;
    }

    if (item.type === 'save') {
      saveCheckpoint(item.saveName);
      return;
    }

    if (item.type === 'fusebox') {
      if (gameState.powerRestored) { showToast('Emergency Power is already online.', 2.4); return; }
      fuseSeq = [];
      $('fuse-status').textContent = `Fuses Inserted: ${gameState.fuses.length}/2`;
      $('fuse-seq-display').textContent = 'Switch Sequence: _ _ _ (Hint: I → III → II)';
      $('fuse-modal').classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      return;
    }

    if (item.type === 'purge') {
      if (!gameState.keys.includes('override_key')) {
        showToast('Requires Containment Override Key (Floor 1 Pharmacy Vault).', 3.4);
        return;
      }
      if (!gameState.purgeActive) {
        gameState.purgeActive = true;
        HospitalAudio.playAlarmLoopOnce();
        showToast('CONTAINMENT PURGE ARMED! Reach Floor 2 Rooftop Exit!', 4.5);
        updateInventoryUI();
        saveCheckpoint('Purge Armed');
      }
      return;
    }

    if (item.type === 'sewer_hatch') {
      if (!gameState.keys.includes('crowbar')) {
        showToast('Rusted Shut — Requires Rusted Crowbar (found nearby in Sub-Lab).', 3.2);
        return;
      }
      triggerEnding('B');
    }
  }

  function exitHiding() {
    if (!gameState.hiding || !gameState.currentHideSpot) return;
    gameState.pos.copy(gameState.currentHideSpot.exitPos);
    gameState.hiding = false;
    gameState.hideMode = null;
    gameState.currentHideSpot = null;
    $('locker-overlay').classList.add('hidden');
    $('bed-overlay').classList.add('hidden');
    HospitalAudio.playDoorCreak(gameState.pos, false);
  }

  function bindInputs() {
    const joyZone = $('joystick-zone');
    const joyKnob = $('joystick-knob');
    let joyTouchId = null;
    let joyOrigin = { x: 0, y: 0 };
    const maxR = 44;

    joyZone.addEventListener('touchstart', e => {
      e.preventDefault();
      HospitalAudio.unlock();
      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      const rect = joyZone.getBoundingClientRect();
      joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      updateJoy(t);
    }, { passive: false });

    joyZone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === joyTouchId) updateJoy(t);
    }, { passive: false });

    const endJoy = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          joyTouchId = null; input.joyX = 0; input.joyY = 0;
          joyKnob.style.transform = 'translate(0px, 0px)';
        }
      }
    };
    joyZone.addEventListener('touchend', endJoy);
    joyZone.addEventListener('touchcancel', endJoy);

    function updateJoy(t) {
      let dx = t.clientX - joyOrigin.x, dy = t.clientY - joyOrigin.y;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      input.joyX = dx / maxR;
      input.joyY = -dy / maxR;
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    const lookZone = $('look-zone');
    let lookTouchId = null;
    let lastLook = { x: 0, y: 0 };

    lookZone.addEventListener('touchstart', e => {
      HospitalAudio.unlock();
      if (lookTouchId !== null) return;
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastLook = { x: t.clientX, y: t.clientY };
    }, { passive: true });

    lookZone.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          const dx = t.clientX - lastLook.x, dy = t.clientY - lastLook.y;
          lastLook = { x: t.clientX, y: t.clientY };
          const sens = 0.0042 * settings.sensitivity;
          gameState.yaw -= dx * sens;
          const yDir = settings.invertY ? 1 : -1;
          gameState.pitch = Math.max(-1.25, Math.min(1.25, gameState.pitch + dy * sens * yDir));
        }
      }
    }, { passive: true });

    const endLook = e => {
      for (const t of e.changedTouches) if (t.identifier === lookTouchId) lookTouchId = null;
    };
    lookZone.addEventListener('touchend', endLook);
    lookZone.addEventListener('touchcancel', endLook);

    const canvas = $('glcanvas');
    canvas.addEventListener('click', () => {
      HospitalAudio.unlock();
      if (gameState.started && !gameState.paused && !gameState.dead && canvas.requestPointerLock) {
        try { canvas.requestPointerLock(); } catch (e) {}
      }
    });
    document.addEventListener('mousemove', e => {
      if (document.pointerLockElement === canvas && gameState.started && !gameState.paused) {
        const sens = 0.0024 * settings.sensitivity;
        gameState.yaw -= e.movementX * sens;
        const yDir = settings.invertY ? 1 : -1;
        gameState.pitch = Math.max(-1.25, Math.min(1.25, gameState.pitch + e.movementY * sens * yDir));
      }
    });

    window.addEventListener('keydown', e => {
      input.keysDown[e.code] = true;
      if (e.code === 'KeyF') toggleFlashlight();
      if (e.code === 'KeyC') toggleCrouch();
      if (e.code === 'KeyE') {
        if (gameState.hiding) exitHiding();
        else if (input.activeInteract) handleInteract(input.activeInteract);
      }
      if (e.code === 'Escape' && gameState.started && !gameState.dead) triggerPause();
    });
    window.addEventListener('keyup', e => { input.keysDown[e.code] = false; });

    $('btn-light').addEventListener('click', () => { HospitalAudio.unlock(); toggleFlashlight(); });
    $('btn-crouch').addEventListener('click', () => { HospitalAudio.unlock(); toggleCrouch(); });
    $('btn-sprint').addEventListener('touchstart', e => { e.preventDefault(); input.sprintBtn = true; }, { passive: false });
    $('btn-sprint').addEventListener('touchend', () => { input.sprintBtn = false; });
    $('btn-sprint').addEventListener('click', () => { input.sprintBtn = !input.sprintBtn; });
    $('btn-interact').addEventListener('click', () => {
      if (gameState.hiding) exitHiding();
      else if (input.activeInteract) handleInteract(input.activeInteract);
    });
    $('btn-pause').addEventListener('click', triggerPause);
    $('btn-retry').addEventListener('click', () => {
      if (window.HospitalBridge && window.HospitalBridge.onRequestContinue) {
        window.HospitalBridge.onRequestContinue();
      } else {
        resetState(gameState.difficulty);
      }
    });

    // Elevator buttons
    document.querySelectorAll('.elev-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetFl = parseInt(btn.dataset.floor, 10);
        gameState.pos.set(12.1 * map.CELL, map.FLOOR_Y[targetFl], 5 * map.CELL);
        gameState.yaw = Math.PI / 2;
        $('elevator-modal').classList.add('hidden');
        HospitalAudio.playSaveChime();
        showToast(`Arrived at ${targetFl === 2 ? 'Floor 2: Surgery & Lab' : (targetFl === 0 ? 'Basement & Morgue' : 'Floor 1: Reception & Wards')}`, 2.8);
      });
    });
    $('btn-elev-close').addEventListener('click', () => $('elevator-modal').classList.add('hidden'));

    // Keypad buttons
    document.querySelectorAll('.kp-key').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.key;
        if (val === 'CLR') keypadBuffer = '';
        else if (val === 'ESC') { $('keypad-modal').classList.add('hidden'); return; }
        else if (val === 'ENT') {
          if (activeKeypadDoor && keypadBuffer === activeKeypadDoor.reqKeypad) {
            $('keypad-modal').classList.add('hidden');
            openDoor(activeKeypadDoor);
            showToast('Access Granted!', 2.6);
          } else {
            HospitalAudio.playDoorCreak(activeKeypadDoor || gameState.pos, true);
            keypadBuffer = '';
            showToast('Invalid PIN Code!', 2.0);
          }
        } else if (keypadBuffer.length < 4) {
          keypadBuffer += val;
        }
        $('keypad-display').textContent = keypadBuffer.padEnd(4, '-');
      });
    });

    // Fuse Box switches
    document.querySelectorAll('.fuse-switch').forEach(btn => {
      btn.addEventListener('click', () => {
        if (gameState.fuses.length < 2) {
          showToast('Need 2 Industrial Fuses first (Operation Theater & Morgue)!', 3.0);
          return;
        }
        const s = btn.dataset.sw;
        fuseSeq.push(s);
        $('fuse-seq-display').textContent = `Entered: ${fuseSeq.join(' → ')}`;
        if (fuseSeq.length === 3) {
          if (fuseSeq[0] === 'I' && fuseSeq[1] === 'III' && fuseSeq[2] === 'II') {
            gameState.powerRestored = true;
            const fb = map.interactables.find(i => i.type === 'fusebox');
            if (fb && fb.ledMesh) fb.ledMesh.material.color.setHex(0x38ff88);
            $('fuse-modal').classList.add('hidden');
            HospitalAudio.playSaveChime();
            showToast('EMERGENCY POWER RESTORED! Elevator & Main Gate online.', 4.0);
            updateInventoryUI();
            saveCheckpoint('Power Restored');
          } else {
            fuseSeq = [];
            HospitalAudio.playDoorCreak(gameState.pos, true);
            showToast('Breaker tripped! Follow diagram: I → III → II', 2.8);
            $('fuse-seq-display').textContent = 'Switch Sequence: _ _ _ (Hint: I → III → II)';
          }
        }
      });
    });
    $('btn-fuse-close').addEventListener('click', () => $('fuse-modal').classList.add('hidden'));
    $('btn-note-close').addEventListener('click', () => $('note-modal').classList.add('hidden'));
  }

  function toggleFlashlight() {
    if (gameState.hiding) return;
    if (gameState.battery <= 0) {
      gameState.flashlightOn = false;
      $('btn-light').classList.remove('active');
      showToast('Flashlight Battery Empty!', 2.0);
      return;
    }
    gameState.flashlightOn = !gameState.flashlightOn;
    $('btn-light').classList.toggle('active', gameState.flashlightOn);
    HospitalAudio.playFlashlightClick();
  }

  function toggleCrouch() {
    if (gameState.hiding) return;
    gameState.crouching = !gameState.crouching;
    $('btn-crouch').classList.toggle('active', gameState.crouching);
  }

  function triggerPause() {
    if (!gameState.started || gameState.dead) return;
    gameState.paused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    if (window.HospitalBridge && window.HospitalBridge.onGamePaused) {
      window.HospitalBridge.onGamePaused();
    }
  }

  function findNearestInteractable() {
    if (gameState.hiding) return { type: 'exit_hide', label: gameState.hideMode === 'bed' ? 'CRAWL OUT' : 'EXIT LOCKER' };
    let best = null;
    let bestScore = Infinity;
    const camDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(gameState.pitch, gameState.yaw, 0, 'YXZ'));

    for (const item of map.interactables) {
      if (item.collected) continue;
      const dy = Math.abs(item.y - (gameState.pos.y + 1.0));
      if (dy > 2.2) continue;
      const dx = item.x - gameState.pos.x;
      const dz = item.z - gameState.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 2.85) continue;
      const toItem = new THREE.Vector3(dx, item.y - (gameState.pos.y + gameState.eyeHeight), dz).normalize();
      const dot = camDir.dot(toItem);
      if (dot < 0.3 && dist > 1.45) continue;
      const score = dist - dot * 0.85;
      if (score < bestScore) { bestScore = score; best = item; }
    }
    return best;
  }

  function tick() {
    animId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, clock.getDelta());

    if (!gameState.started || gameState.paused || gameState.dead || gameState.ended) {
      renderer.render(scene, camera);
      return;
    }

    gameState.elapsedSec += dt;

    let moveF = input.joyY;
    let moveR = input.joyX;
    if (input.keysDown['KeyW'] || input.keysDown['ArrowUp']) moveF += 1;
    if (input.keysDown['KeyS'] || input.keysDown['ArrowDown']) moveF -= 1;
    if (input.keysDown['KeyD'] || input.keysDown['ArrowRight']) moveR += 1;
    if (input.keysDown['KeyA'] || input.keysDown['ArrowLeft']) moveR -= 1;

    const mag = Math.hypot(moveF, moveR);
    if (mag > 1) { moveF /= mag; moveR /= mag; }

    const wantsSprint = (input.sprintBtn || input.keysDown['ShiftLeft'] || input.keysDown['ShiftRight']) && !gameState.crouching && mag > 0.2;
    if (wantsSprint && gameState.stamina > 4) {
      gameState.sprinting = true;
      gameState.stamina = Math.max(0, gameState.stamina - dt * 24);
    } else {
      gameState.sprinting = false;
      gameState.stamina = Math.min(100, gameState.stamina + dt * 15);
    }

    if (!gameState.hiding) {
      const speed = gameState.sprinting ? 5.25 : (gameState.crouching ? 1.9 : 3.3);
      const targetEye = gameState.crouching ? 0.92 : 1.65;
      gameState.eyeHeight += (targetEye - gameState.eyeHeight) * Math.min(1, dt * 10);

      if (mag > 0.05) {
        const sinY = Math.sin(gameState.yaw), cosY = Math.cos(gameState.yaw);
        gameState.pos.x += (-sinY * moveF + cosY * moveR) * speed * dt;
        gameState.pos.z += (-cosY * moveF - sinY * moveR) * speed * dt;
        gameState.pos.y = map.getGroundY(gameState.pos.x, gameState.pos.z, gameState.pos.y);

        map.resolveCollision(gameState.pos, 0.36, gameState.eyeHeight);
        input.walkBob += dt * speed * 2.5;
        HospitalAudio.playPlayerStep(gameState.sprinting, gameState.crouching);

        if (gameState.sprinting) monster.notifyNoise(gameState.pos.x, gameState.pos.y, gameState.pos.z, 18);
      }
    } else if (gameState.currentHideSpot) {
      if (gameState.hideMode === 'bed') {
        gameState.pos.copy(gameState.currentHideSpot.underPos);
        gameState.eyeHeight = 0.36;
      } else {
        gameState.pos.copy(gameState.currentHideSpot.insidePos);
        gameState.eyeHeight = 1.55;
      }
    }

    for (const d of map.doors) {
      d.currentAngle += (d.targetAngle - d.currentAngle) * Math.min(1, dt * 7);
      d.pivot.rotation.y = d.currentAngle;
    }

    const nowSec = performance.now() * 0.001;
    for (const l of map.lights) {
      let mult = 1;
      if (l.flickerMode === 'flicker') mult = Math.sin(nowSec * 22 + l.phase) > -0.45 ? 1.0 : 0.35;
      else if (l.flickerMode === 'slow') mult = 0.78 + Math.sin(nowSec * 2.2 + l.phase) * 0.2;
      l.light.intensity = l.baseIntensity * mult;
      l.bulbMat.color.setScalar(0.5 + 0.5 * mult);
    }

    const mInfo = monster.update(dt, gameState, gameState.difficulty, {
      openDoorByMonster: d => openDoor(d),
      onMonsterSpot: () => showToast('THE SURGEON SPOTTED YOU! RUN OR HIDE!', 2.6),
      onMonsterAttack: () => {
        const dmg = gameState.difficulty === 'nightmare' ? 50 : (gameState.difficulty === 'story' ? 22 : 35);
        gameState.health = Math.max(0, gameState.health - dmg);
        input.hurtAlpha = 0.95;
        input.shakeTimer = 0.45;
        HospitalAudio.playJumpscare();
        if (gameState.health <= 0) {
          gameState.dead = true;
          input.jumpscareTimer = 1.25;
          $('jumpscare-flash').classList.add('active');
          setTimeout(() => {
            $('jumpscare-flash').classList.remove('active');
            $('death-screen').classList.remove('hidden');
            if (document.pointerLockElement) document.exitPointerLock();
          }, 950);
        }
      }
    });

    if (gameState.flashlightOn) {
      gameState.battery = Math.max(0, gameState.battery - dt * 0.85);
      if (gameState.battery <= 0) {
        gameState.flashlightOn = false;
        $('btn-light').classList.remove('active');
      }
    }
    let flashMult = gameState.flashlightOn ? 1 : 0;
    if (gameState.flashlightOn && (gameState.battery < 18 || mInfo.isClose)) {
      if (Math.random() < 0.12) flashMult = 0.25;
    }
    flashlight.intensity = 3.0 * flashMult;

    // Subtle atmospheric fog without excessive color filters
    if (gameState.purgeActive) {
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 5);
      scene.fog.color.setRGB(0.18 + 0.08 * pulse, 0.13, 0.13);
    } else if (getCurrentFloor() === 0) {
      scene.fog.color.setHex(0x181b1a);
    } else {
      scene.fog.color.setHex(0x1e2321);
    }

    const bobY = (!gameState.hiding && mag > 0.1) ? Math.sin(input.walkBob) * (gameState.sprinting ? 0.065 : 0.035) : 0;
    const shakeX = input.shakeTimer > 0 ? (Math.random() - 0.5) * 0.14 : 0;
    const shakeY = input.shakeTimer > 0 ? (Math.random() - 0.5) * 0.14 : 0;
    if (input.shakeTimer > 0) input.shakeTimer -= dt;

    camera.position.set(gameState.pos.x + shakeX, gameState.pos.y + gameState.eyeHeight + bobY + shakeY, gameState.pos.z);
    if (input.jumpscareTimer > 0) {
      input.jumpscareTimer -= dt;
      camera.lookAt(monster.state.pos.x, monster.state.pos.y + 1.65, monster.state.pos.z);
    } else {
      camera.rotation.order = 'YXZ';
      camera.rotation.y = gameState.yaw;
      camera.rotation.x = gameState.pitch;
    }

    handGroup.visible = !gameState.hiding;
    handGroup.position.set(
      0.28 + Math.cos(input.walkBob * 0.5) * 0.012,
      -0.24 + Math.abs(Math.sin(input.walkBob)) * 0.015,
      -0.44
    );

    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    HospitalAudio.updateListener(camera.position, fwd, up);
    HospitalAudio.playHeartbeat(mInfo.totalDist);
    HospitalAudio.maybeTriggerRandomHorrorEvent(gameState.pos);

    dustPoints.position.set(gameState.pos.x, gameState.pos.y + 1.6, gameState.pos.z);

    const near = findNearestInteractable();
    input.activeInteract = near;
    const btnInt = $('btn-interact');
    if (near) {
      btnInt.classList.add('ready');
      $('interact-label').textContent = near.label;
      $('crosshair').classList.add('active');
    } else {
      btnInt.classList.remove('ready');
      $('interact-label').textContent = '';
      $('crosshair').classList.remove('active');
    }

    $('battery-fill').style.width = `${gameState.battery}%`;
    $('battery-fill').style.background = gameState.battery < 22 ? '#e03e3e' : '#f2f6f5';
    $('health-val').textContent = `+ ${Math.round(gameState.health)}`;
    $('stamina-fill').style.width = `${gameState.stamina}%`;
    const fl = getCurrentFloor();
    $('floor-badge').textContent = fl === 2 ? 'FLOOR 2 • SURGERY, X-RAY & LAB' : (fl === 0 ? 'BASEMENT • BOILER & MORGUE' : 'FLOOR 1 • RECEPTION, WARDS & ICU');

    if (input.hurtAlpha > 0) input.hurtAlpha = Math.max(0, input.hurtAlpha - dt * 1.4);
    const lowHpPulse = gameState.health < 40 ? (0.3 + 0.25 * Math.sin(nowSec * 5)) : 0;
    const monsterFear = mInfo.totalDist < 11 ? (1 - mInfo.totalDist / 11) * 0.32 : 0;
    $('blood-vignette').style.opacity = Math.min(1, Math.max(input.hurtAlpha, lowHpPulse, monsterFear));

    if (input.toastTimer > 0) {
      input.toastTimer -= dt;
      if (input.toastTimer <= 0) $('toast').classList.remove('visible');
    }

    renderer.render(scene, camera);
  }

  window.GameAPI = {
    startNew(difficulty, settingsJson) {
      if (settingsJson) Object.assign(settings, JSON.parse(settingsJson));
      if (!renderer) { initThree(); bindInputs(); }
      applyQualitySettings();
      resetState(difficulty || 'survival');
      HospitalAudio.unlock();
      if (!animId) tick();
    },
    loadCheckpoint(saveJson, settingsJson) {
      if (settingsJson) Object.assign(settings, JSON.parse(settingsJson));
      if (!renderer) { initThree(); bindInputs(); }
      applyQualitySettings();
      applySavedCheckpoint(JSON.parse(saveJson));
      HospitalAudio.unlock();
      if (!animId) tick();
    },
    applySettings(settingsJson) {
      Object.assign(settings, JSON.parse(settingsJson));
      applyQualitySettings();
    },
    setPaused(p) {
      gameState.paused = !!p;
      if (!p) clock.getDelta();
    },
    saveNow() {
      if (gameState.started && !gameState.dead && !gameState.ended) saveCheckpoint('Manual Pause');
    }
  };
})();
