// 3D Positional WebAudio Horror Sound Synthesizer
window.HospitalAudio = (function () {
  let ctx = null;
  let masterGain = null;
  let reverbNode = null;
  let droneOsc1 = null;
  let droneOsc2 = null;
  let droneGain = null;
  let volume = 0.85;
  let initialized = false;
  let lastHeartbeat = 0;
  let lastStep = 0;
  let lastMonsterStep = 0;
  let lastRandomEvent = 0;

  function createReverbBuffer(audioCtx, duration = 2.4, decay = 2.8) {
    const length = audioCtx.sampleRate * duration;
    const impulse = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  function ensureInit() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = volume;
    masterGain.connect(ctx.destination);

    reverbNode = ctx.createConvolver();
    reverbNode.buffer = createReverbBuffer(ctx, 2.2, 2.5);
    const revGain = ctx.createGain();
    revGain.gain.value = 0.35;
    reverbNode.connect(revGain);
    revGain.connect(masterGain);

    // Creepy sub-bass hospital drone ambience
    droneGain = ctx.createGain();
    droneGain.gain.value = 0.14;
    droneGain.connect(masterGain);

    droneOsc1 = ctx.createOscillator();
    droneOsc1.type = 'sawtooth';
    droneOsc1.frequency.value = 46;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 115;
    droneOsc1.connect(lp);
    lp.connect(droneGain);
    droneOsc1.start();

    droneOsc2 = ctx.createOscillator();
    droneOsc2.type = 'triangle';
    droneOsc2.frequency.value = 69.5;
    droneOsc2.connect(lp);
    droneOsc2.start();

    initialized = true;
  }

  function updateListener(pos, forward, up) {
    if (!ctx || !initialized) return;
    const l = ctx.listener;
    if (l.positionX) {
      l.positionX.value = pos.x;
      l.positionY.value = pos.y;
      l.positionZ.value = pos.z;
      l.forwardX.value = forward.x;
      l.forwardY.value = forward.y;
      l.forwardZ.value = forward.z;
      l.upX.value = up.x;
      l.upY.value = up.y;
      l.upZ.value = up.z;
    } else if (l.setPosition) {
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  function makePanner(pos) {
    const p = ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 2.0;
    p.maxDistance = 32.0;
    p.rolloffFactor = 1.4;
    if (p.positionX) {
      p.positionX.value = pos.x;
      p.positionY.value = pos.y;
      p.positionZ.value = pos.z;
    } else if (p.setPosition) {
      p.setPosition(pos.x, pos.y, pos.z);
    }
    p.connect(masterGain);
    p.connect(reverbNode);
    return p;
  }

  function playNoiseBurst(duration, filterFreq, gainVal, pos = null, q = 1.0) {
    if (!ctx || !initialized) return;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    if (pos) {
      g.connect(makePanner(pos));
    } else {
      g.connect(masterGain);
    }
    src.start(now);
    src.stop(now + duration);
  }

  function playTone(freqStart, freqEnd, duration, type = 'sine', gainVal = 0.25, pos = null) {
    if (!ctx || !initialized) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(g);
    if (pos) g.connect(makePanner(pos));
    else { g.connect(masterGain); g.connect(reverbNode); }
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    unlock() { ensureInit(); },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
    },
    updateListener,
    playFlashlightClick() {
      ensureInit();
      playNoiseBurst(0.04, 2400, 0.28, null, 3.0);
    },
    playPlayerStep(isSprinting, isCrouching) {
      if (!ctx || !initialized) return;
      const now = performance.now();
      const interval = isSprinting ? 310 : (isCrouching ? 620 : 450);
      if (now - lastStep < interval) return;
      lastStep = now;
      const gain = isSprinting ? 0.22 : (isCrouching ? 0.06 : 0.13);
      playNoiseBurst(0.08, isCrouching ? 420 : 780, gain, null, 1.4);
      playTone(95, 45, 0.07, 'sine', gain * 0.7, null);
    },
    playDoorCreak(pos, locked = false) {
      ensureInit();
      if (locked) {
        playTone(180, 90, 0.12, 'square', 0.2, pos);
        setTimeout(() => playTone(140, 75, 0.12, 'square', 0.18, pos), 110);
      } else {
        playTone(125, 290, 0.55, 'sawtooth', 0.14, pos);
        playNoiseBurst(0.35, 520, 0.12, pos, 2.0);
      }
    },
    playDrawerSlide(pos) {
      ensureInit();
      playNoiseBurst(0.24, 950, 0.2, pos, 1.8);
      playTone(210, 140, 0.2, 'triangle', 0.12, pos);
    },
    playPickup(isKey = false) {
      ensureInit();
      if (isKey) {
        playTone(980, 1480, 0.14, 'triangle', 0.22);
        setTimeout(() => playTone(1320, 1840, 0.2, 'sine', 0.18), 90);
      } else {
        playTone(440, 680, 0.15, 'sine', 0.2);
      }
    },
    playHeartbeat(distance) {
      if (!ctx || !initialized) return;
      if (distance > 18) return;
      const now = performance.now();
      const t = Math.max(0, Math.min(1, 1 - distance / 18));
      const bpmMs = 950 - t * 560; // speeds up from ~63bpm to ~153bpm
      if (now - lastHeartbeat < bpmMs) return;
      lastHeartbeat = now;
      const gain = 0.12 + t * 0.42;
      playTone(62, 34, 0.12, 'sine', gain);
      setTimeout(() => playTone(56, 30, 0.14, 'sine', gain * 0.75), 140);
    },
    playMonsterStep(pos, isChasing) {
      if (!ctx || !initialized) return;
      const now = performance.now();
      const interval = isChasing ? 320 : 680;
      if (now - lastMonsterStep < interval) return;
      lastMonsterStep = now;
      // Heavy limping thud + metallic shear scrape
      playTone(85, 34, 0.18, 'triangle', isChasing ? 0.42 : 0.26, pos);
      playNoiseBurst(0.14, 1600, isChasing ? 0.24 : 0.12, pos, 4.0);
    },
    playMonsterAlert(pos) {
      ensureInit();
      playTone(240, 620, 0.45, 'sawtooth', 0.34, pos);
      playTone(170, 95, 0.65, 'square', 0.24, pos);
      playNoiseBurst(0.5, 1100, 0.28, pos, 1.2);
    },
    playJumpscare() {
      ensureInit();
      playTone(130, 740, 0.75, 'sawtooth', 0.55);
      playTone(185, 920, 0.85, 'square', 0.45);
      playNoiseBurst(0.85, 1400, 0.6, null, 0.7);
    },
    playSaveChime() {
      ensureInit();
      playTone(523.25, 523.25, 0.18, 'sine', 0.2);
      setTimeout(() => playTone(659.25, 659.25, 0.28, 'sine', 0.2), 140);
    },
    playAlarmLoopOnce() {
      ensureInit();
      playTone(420, 680, 0.35, 'sawtooth', 0.25);
      setTimeout(() => playTone(680, 420, 0.35, 'sawtooth', 0.22), 360);
    },
    maybeTriggerRandomHorrorEvent(playerPos) {
      if (!ctx || !initialized) return;
      const now = performance.now();
      if (now - lastRandomEvent < 17000) return;
      if (Math.random() > 0.015) return;
      lastRandomEvent = now;
      const angle = Math.random() * Math.PI * 2;
      const dist = 10 + Math.random() * 10;
      const evPos = {
        x: playerPos.x + Math.cos(angle) * dist,
        y: playerPos.y,
        z: playerPos.z + Math.sin(angle) * dist
      };
      const roll = Math.random();
      if (roll < 0.35) {
        // Distant metallic slam
        playNoiseBurst(0.28, 320, 0.36, evPos, 1.1);
        playTone(110, 40, 0.3, 'square', 0.26, evPos);
      } else if (roll < 0.7) {
        // Distant eerie scream
        playTone(580, 310, 1.3, 'sawtooth', 0.18, evPos);
        playTone(595, 290, 1.3, 'sine', 0.14, evPos);
      } else {
        // Pipe hiss / whisper
        playNoiseBurst(1.1, 2200, 0.18, evPos, 2.5);
      }
    }
  };
})();
