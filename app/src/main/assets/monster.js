// Articulated 3D Hospital Monster ("The Surgeon") & AI Hunting State Machine
window.HospitalMonster = (function () {
  function create(scene, map) {
    const root = new THREE.Group();
    scene.add(root);

    // Materials inspired by scarred asylum surgeon with surgical goggles & rusty shears
    const fleshMat = new THREE.MeshStandardMaterial({ color: 0x736962, roughness: 0.72, metalness: 0.08 });
    const scarMat = new THREE.MeshStandardMaterial({ color: 0x4b1d1b, roughness: 0.8 });
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x1a3832, roughness: 0.88 });
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x203533, roughness: 0.9 });
    const goggleGlowMat = new THREE.MeshBasicMaterial({ color: 0x9ef7ea });
    const shearMat = new THREE.MeshStandardMaterial({ color: 0x4b3328, roughness: 0.55, metalness: 0.75 });

    // Legs
    const legL = new THREE.Group();
    legL.position.set(-0.18, 0.92, 0);
    const legLM = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.68, 4, 8), apronMat);
    legLM.position.y = -0.42;
    legL.add(legLM);
    root.add(legL);

    const legR = new THREE.Group();
    legR.position.set(0.18, 0.92, 0);
    const legRM = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.68, 4, 8), apronMat);
    legRM.position.y = -0.42;
    legR.add(legRM);
    root.add(legR);

    // Torso (gaunt hunched ribs + bloodied scrub apron)
    const torso = new THREE.Group();
    torso.position.set(0, 1.38, 0);
    root.add(torso);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.76, 10), fleshMat);
    chest.castShadow = true;
    torso.add(chest);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.85, 0.34), apronMat);
    apron.position.set(0, -0.34, 0.04);
    torso.add(apron);

    const wound = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.31), scarMat);
    wound.position.set(0.1, 0.14, 0.04);
    torso.add(wound);

    // Head + Surgical Mask + Glowing Goggles
    const head = new THREE.Group();
    head.position.set(0, 0.52, 0.08);
    torso.add(head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), fleshMat);
    skull.scale.set(0.88, 1.15, 0.95);
    head.add(skull);

    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.22), maskMat);
    mask.position.set(0, -0.07, 0.1);
    head.add(mask);

    const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.14), shearMat);
    goggleFrame.position.set(0, 0.05, 0.14);
    head.add(goggleFrame);

    [-0.08, 0.08].forEach(gx => {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.06, 10), goggleGlowMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(gx, 0.05, 0.19);
      head.add(lens);
    });

    // Subtle eerie point light from monster eyes/presence
    const auraLight = new THREE.PointLight(0x3a9988, 0.7, 5.5);
    auraLight.position.set(0, 1.85, 0.35);
    root.add(auraLight);

    // Left Arm (reaching claw)
    const armL = new THREE.Group();
    armL.position.set(-0.34, 0.28, 0);
    torso.add(armL);
    const armLM = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.65, 4, 8), fleshMat);
    armLM.position.y = -0.34;
    armL.add(armLM);

    // Right Arm + Giant Rusty Surgical Shears (inspired by reference image 2!)
    const armR = new THREE.Group();
    armR.position.set(0.34, 0.28, 0);
    torso.add(armR);
    const armRM = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.65, 4, 8), fleshMat);
    armRM.position.y = -0.34;
    armR.add(armRM);

    const shears = new THREE.Group();
    shears.position.set(0, -0.68, 0.12);
    shears.rotation.x = Math.PI / 2.2;
    armR.add(shears);

    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.025), shearMat);
    blade1.position.set(-0.04, 0.42, 0);
    blade1.rotation.z = 0.09;
    shears.add(blade1);

    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.025), shearMat);
    blade2.position.set(0.04, 0.42, 0.02);
    blade2.rotation.z = -0.09;
    shears.add(blade2);

    // Monster state
    const state = {
      pos: new THREE.Vector3(11 * map.CELL, 0, 5 * map.CELL),
      rotY: -Math.PI / 2,
      mode: 'PATROL', // PATROL | INVESTIGATE | CHASE | SEARCH_LOCKER | COOLDOWN
      target: new THREE.Vector3(5 * map.CELL, 0, 5 * map.CELL),
      waypointIdx: 0,
      searchTimer: 0,
      chaseMemoryTimer: 0,
      cooldownTimer: 0,
      attackAnimTimer: 0,
      walkPhase: 0,
      lastFloor: 1,
      floorChangeTimer: 0,
      alertedRecently: false
    };
    root.position.copy(state.pos);

    function setPosition(x, y, z) {
      state.pos.set(x, y, z);
      root.position.copy(state.pos);
    }

    function notifyNoise(x, y, z, radius) {
      const dist = Math.hypot(x - state.pos.x, z - state.pos.z) + Math.abs(y - state.pos.y) * 1.6;
      if (dist <= radius && state.mode !== 'CHASE' && state.mode !== 'COOLDOWN') {
        state.mode = 'INVESTIGATE';
        state.target.set(x, y, z);
        state.searchTimer = 6.0;
      }
    }

    function pickNextPatrol(playerPos) {
      // Bias slightly toward player's floor occasionally so tension stays high without feeling unfair
      const sameFloorPts = map.patrolPoints.filter(p => Math.abs(p.y - state.pos.y) < 1.5);
      if (sameFloorPts.length > 0 && Math.random() < 0.78) {
        const p = sameFloorPts[Math.floor(Math.random() * sameFloorPts.length)];
        state.target.set(p.x, p.y, p.z);
      } else {
        // Teleport/stalk via stairwell shaft to player's floor when off-screen
        const playerFloorPts = map.patrolPoints.filter(p => Math.abs(p.y - playerPos.y) < 1.5);
        if (playerFloorPts.length > 0) {
          // Pick a far point on player's floor
          let best = playerFloorPts[0], bestD = -1;
          for (const p of playerFloorPts) {
            const d = Math.hypot(p.x - playerPos.x, p.z - playerPos.z);
            if (d > bestD) { bestD = d; best = p; }
          }
          if (bestD > 10) {
            state.pos.set(best.x, best.y, best.z);
            state.target.set(best.x, best.y, best.z);
          }
        }
      }
    }

    function update(dt, playerState, difficulty, callbacks) {
      const pPos = playerState.pos;
      const distToPlayer = Math.hypot(pPos.x - state.pos.x, pPos.z - state.pos.z);
      const yDiff = Math.abs(pPos.y - state.pos.y);
      const totalDist = distToPlayer + yDiff * 1.8;

      if (state.cooldownTimer > 0) state.cooldownTimer -= dt;
      if (state.attackAnimTimer > 0) state.attackAnimTimer -= dt;

      // Detection range depends on player stealth & flashlight
      let detectRange = 18.0;
      if (!playerState.flashlightOn) detectRange *= 0.6;
      if (playerState.crouching) detectRange *= 0.62;
      if (difficulty === 'nightmare') detectRange *= 1.25;
      if (difficulty === 'story') detectRange *= 0.72;

      const canSee = !playerState.hiding &&
        yDiff < 1.8 &&
        distToPlayer < detectRange &&
        map.hasLineOfSight(state.pos, pPos);

      if (canSee && state.cooldownTimer <= 0) {
        if (state.mode !== 'CHASE') {
          HospitalAudio.playMonsterAlert(state.pos);
          callbacks.onMonsterSpot();
        }
        state.mode = 'CHASE';
        state.target.copy(pPos);
        state.chaseMemoryTimer = 4.5;
      } else if (state.mode === 'CHASE') {
        state.chaseMemoryTimer -= dt;
        if (playerState.hiding && distToPlayer < 4.5 && Math.random() < 0.025) {
          // Monster noticed you dive into a locker!
          state.mode = 'SEARCH_LOCKER';
          state.target.copy(pPos);
          state.searchTimer = 3.2;
        } else if (state.chaseMemoryTimer <= 0 || playerState.hiding) {
          state.mode = 'SEARCH_LOCKER';
          state.searchTimer = 3.8;
        } else {
          state.target.copy(pPos);
        }
      } else if (state.mode === 'INVESTIGATE' || state.mode === 'SEARCH_LOCKER') {
        state.searchTimer -= dt;
        if (state.searchTimer <= 0) {
          state.mode = 'PATROL';
          pickNextPatrol(pPos);
        }
      }

      // Open any unlocked doors monster bumps into
      for (const d of map.doors) {
        if (!d.isOpen && !d.reqKey && !d.reqKeypad && !d.reqPower && !d.reqPurge) {
          if (Math.abs(d.y - state.pos.y) < 1.5 && Math.hypot(d.x - state.pos.x, d.z - state.pos.z) < 2.2) {
            callbacks.openDoorByMonster(d);
          }
        }
      }

      // Movement speed
      let speed = 2.05;
      if (state.mode === 'CHASE') {
        speed = difficulty === 'nightmare' ? 4.45 : (difficulty === 'story' ? 3.2 : 3.9);
      } else if (state.mode === 'INVESTIGATE') {
        speed = 2.65;
      } else if (state.mode === 'SEARCH_LOCKER' || state.cooldownTimer > 0) {
        speed = 0.9;
      }

      // Move toward target
      const dx = state.target.x - state.pos.x;
      const dz = state.target.z - state.pos.z;
      const dTarget = Math.hypot(dx, dz);

      if (dTarget > 0.65 && state.cooldownTimer <= 1.2) {
        const prevX = state.pos.x;
        const prevZ = state.pos.z;
        const dirX = dx / dTarget;
        const dirZ = dz / dTarget;
        state.pos.x += dirX * speed * dt;
        state.pos.z += dirZ * speed * dt;
        state.pos.y = map.getGroundY(state.pos.x, state.pos.z, state.pos.y);

        map.resolveCollision(state.pos, 0.48, 1.85);

        // If wedged against a wall, steer tangentially
        const moved = Math.hypot(state.pos.x - prevX, state.pos.z - prevZ);
        if (moved < speed * dt * 0.25 && state.mode === 'PATROL') {
          pickNextPatrol(pPos);
        } else if (moved < speed * dt * 0.25) {
          // Try sidestep
          state.pos.x += -dirZ * speed * dt * 0.8;
          state.pos.z += dirX * speed * dt * 0.8;
          map.resolveCollision(state.pos, 0.48, 1.85);
        }

        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - state.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.rotY += diff * Math.min(1, dt * 8);

        state.walkPhase += dt * speed * 2.4;
        if (totalDist < 24) {
          HospitalAudio.playMonsterStep(state.pos, state.mode === 'CHASE');
        }
      } else if (state.mode === 'PATROL') {
        pickNextPatrol(pPos);
      }

      // Attack player if in reach
      if (!playerState.hiding && yDiff < 1.5 && distToPlayer < 1.68 && state.cooldownTimer <= 0) {
        state.cooldownTimer = 2.6;
        state.attackAnimTimer = 0.65;
        callbacks.onMonsterAttack();
      }

      // Procedural horror skeletal animations
      const sway = Math.sin(state.walkPhase);
      const limp = Math.sin(state.walkPhase * 0.5) * 0.14;
      legL.rotation.x = sway * 0.55;
      legR.rotation.x = -sway * 0.55;
      torso.rotation.z = limp;
      torso.rotation.x = state.mode === 'CHASE' ? 0.28 : 0.14;
      head.rotation.z = Math.sin(performance.now() * 0.009) * 0.16;
      head.rotation.y = Math.sin(performance.now() * 0.004) * 0.12;

      if (state.attackAnimTimer > 0) {
        armR.rotation.x = -1.9 + Math.sin(state.attackAnimTimer * 12) * 0.7;
        armL.rotation.x = -1.5;
      } else {
        armL.rotation.x = -0.45 - sway * 0.35;
        armR.rotation.x = state.mode === 'CHASE' ? -1.1 + sway * 0.3 : -0.35 + sway * 0.25;
      }
      // Snapping blades!
      const snap = Math.abs(Math.sin(performance.now() * (state.mode === 'CHASE' ? 0.012 : 0.003))) * 0.18;
      blade1.rotation.z = 0.05 + snap;
      blade2.rotation.z = -0.05 - snap;

      root.position.copy(state.pos);
      root.rotation.y = state.rotY;

      return {
        totalDist,
        mode: state.mode,
        isClose: totalDist < 12
      };
    }

    return {
      root,
      state,
      setPosition,
      notifyNoise,
      update
    };
  }

  return { create };
})();
