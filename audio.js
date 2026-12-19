/* Web Audio Underground-Idol ASMR & Live Stage Synth Engine (zero external audio files) */
(() => {
  'use strict';

  let ctx;
  let master;
  let noiseBuf;
  let muted = false;
  let bgmEnabled = true;
  let volume = 0.55;
  let lastShot = -Infinity;
  let beatTimer = null;
  let beatStep = 0;
  let beatFast = false;
  let bgmTheme = 'live'; // live | boss_cyber | boss_rock | boss_eclipse
  let lastBeatTimeMs = performance.now();
  let currentStepMs = 152;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (min, max) => min + Math.random() * (max - min);

  function syncGain() {
    if (!ctx || !master) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.02);
  }

  async function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : volume;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        master.connect(comp);
        comp.connect(ctx.destination);

        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') await ctx.resume();
      return ctx.state === 'running';
    } catch (_) {
      return false;
    }
  }

  function ready() {
    return !muted && ctx && ctx.state === 'running';
  }

  function tone({ delay = 0, duration = 0.14, freq = 440, endFreq = null, type = 'sine', level = 0.14 }) {
    if (!ready()) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), now + Math.min(0.012, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.015);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
  }

  function noise({ delay = 0, duration = 0.08, level = 0.12, type = 'bandpass', freq = 1800, endFreq = null, q = 1.4 }) {
    if (!ready() || !noiseBuf) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noiseBuf;
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(freq, now);
    if (endFreq != null) flt.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), now + Math.min(0.008, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(now, rand(0, 0.4), duration);
    src.stop(now + duration + 0.01);
    src.onended = () => { src.disconnect(); flt.disconnect(); g.disconnect(); };
  }

  function cue(name) {
    if (!ready()) return;
    const now = ctx.currentTime;

    if (name === 'shot') {
      if (now - lastShot < 0.07) return;
      lastShot = now;
      tone({ duration: 0.055, freq: rand(680, 760), endFreq: 980, type: 'sine', level: 0.032 });
      return;
    }

    if (name === 'hit') {
      tone({ duration: 0.06, freq: 340, endFreq: 480, type: 'triangle', level: 0.06 });
      return;
    }

    if (name === 'convert') {
      // Sparkling idol conversion chord (입덕 완료!)
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone({ delay: i * 0.032, duration: 0.16, freq: f, endFreq: f * 1.03, type: 'triangle', level: 0.095 });
      });
      return;
    }

    if (name === 'perfect') {
      [783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone({ delay: i * 0.028, duration: 0.18, freq: f, endFreq: f * 1.02, type: 'sine', level: 0.11 });
      });
      return;
    }

    if (name === 'graze') {
      // Crisp electric spark chime for Near-Miss Graze / Just Dodge!
      noise({ duration: 0.024, level: 0.14, type: 'highpass', freq: 4200, q: 2.0 });
      tone({ duration: 0.09, freq: 1174.66, endFreq: 1760, type: 'sine', level: 0.095 });
      tone({ delay: 0.03, duration: 0.11, freq: 1567.98, endFreq: 2093, type: 'triangle', level: 0.07 });
      return;
    }

    if (name === 'jump') {
      // Breezy ski-jump launch swoosh + ascending lift tone!
      noise({ duration: 0.18, level: 0.14, type: 'bandpass', freq: 700, endFreq: 2800, q: 1.2 });
      tone({ duration: 0.22, freq: 392, endFreq: 880, type: 'triangle', level: 0.11 });
      tone({ delay: 0.06, duration: 0.18, freq: 659.25, endFreq: 1318.5, type: 'sine', level: 0.08 });
      return;
    }

    if (name === 'trick') {
      // 360° Air Trick sparkling chord arpeggio!
      [659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        tone({ delay: i * 0.035, duration: 0.18, freq: f, endFreq: f * 1.04, type: 'triangle', level: 0.095 });
      });
      return;
    }

    if (name === 'gate') {
      // Slalom speed boost turbo chime!
      tone({ duration: 0.12, freq: 587.33, endFreq: 1174.66, type: 'sine', level: 0.1 });
      tone({ delay: 0.05, duration: 0.16, freq: 880, endFreq: 1760, type: 'triangle', level: 0.09 });
      return;
    }

    if (name === 'cutin') {
      // Dramatic anime cut-in whoosh + shimmering major-9th flash chord!
      noise({ duration: 0.16, level: 0.16, type: 'bandpass', freq: 900, endFreq: 3400, q: 1.3 });
      [523.25, 659.25, 783.99, 1174.66].forEach((f, i) => {
        tone({ delay: 0.03 + i * 0.022, duration: 0.24, freq: f, endFreq: f * 1.015, type: 'triangle', level: 0.075 });
      });
      return;
    }

    if (name === 'kingblade') {
      // Tactile Kingblade switch click (딸깍!) + sparkle chime
      noise({ duration: 0.025, level: 0.22, type: 'highpass', freq: 2600, q: 2.2 });
      tone({ delay: 0.015, duration: 0.04, freq: 1450, endFreq: 900, type: 'square', level: 0.05 });
      tone({ delay: 0.04, duration: 0.14, freq: 660, endFreq: 990, type: 'triangle', level: 0.11 });
      tone({ delay: 0.1, duration: 0.16, freq: 990, endFreq: 1320, type: 'sine', level: 0.1 });
      return;
    }

    if (name === 'uo') {
      // Iconic Ultra Orange glowstick SNAP-CRACK (빠직!) + blazing swell!
      noise({ duration: 0.035, level: 0.32, type: 'bandpass', freq: 3200, endFreq: 1400, q: 2.4 });
      noise({ delay: 0.028, duration: 0.04, level: 0.25, type: 'highpass', freq: 2400, q: 1.5 });
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
        tone({ delay: 0.04 + i * 0.03, duration: 0.34, freq: f, endFreq: f * 1.04, type: 'sawtooth', level: 0.065 });
      });
      return;
    }

    if (name === 'cheki') {
      // Instax camera shutter click (찰칵!) + polaroid film eject whir (위잉~)
      noise({ duration: 0.024, level: 0.26, type: 'bandpass', freq: 2900, q: 1.8 });
      noise({ delay: 0.03, duration: 0.022, level: 0.18, type: 'highpass', freq: 3600, q: 1.2 });
      tone({ delay: 0.06, duration: 0.22, freq: 240, endFreq: 310, type: 'sawtooth', level: 0.035 });
      noise({ delay: 0.06, duration: 0.2, level: 0.05, type: 'bandpass', freq: 950, endFreq: 1200, q: 3 });
      tone({ delay: 0.05, duration: 0.12, freq: 880, endFreq: 1174, type: 'sine', level: 0.08 });
      return;
    }

    if (name === 'mix') {
      // Rhythmic double clap + hype rise!
      noise({ duration: 0.05, level: 0.18, type: 'bandpass', freq: 1400, q: 1.1 });
      noise({ delay: 0.11, duration: 0.05, level: 0.2, type: 'bandpass', freq: 1600, q: 1.1 });
      [523.25, 659.25, 783.99, 987.77].forEach((f, i) => {
        tone({ delay: i * 0.05, duration: 0.14, freq: f, type: 'triangle', level: 0.095 });
      });
      return;
    }

    if (name === 'join') {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        tone({ delay: i * 0.06, duration: 0.22, freq: f, type: 'triangle', level: 0.12 });
      });
      return;
    }

    if (name === 'fever') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        tone({ delay: i * 0.04, duration: 0.28, freq: f, type: 'triangle', level: 0.11 });
      });
      return;
    }

    if (name === 'shield' || name === 'heal') {
      tone({ duration: 0.14, freq: 440, endFreq: 660, type: 'sine', level: 0.1 });
      tone({ delay: 0.07, duration: 0.16, freq: 660, endFreq: 880, type: 'sine', level: 0.09 });
      return;
    }

    if (name === 'hurt') {
      tone({ duration: 0.18, freq: 210, endFreq: 95, type: 'sawtooth', level: 0.12 });
      noise({ duration: 0.1, level: 0.14, type: 'lowpass', freq: 650 });
      return;
    }

    if (name === 'boss') {
      [330, 392, 440, 523.25].forEach((f, i) => {
        tone({ delay: i * 0.08, duration: 0.18, freq: f, type: 'square', level: 0.07 });
      });
      return;
    }

    if (name === 'clear') {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5].forEach((f, i) => {
        tone({ delay: i * 0.085, duration: 0.24, freq: f, type: 'triangle', level: 0.11 });
      });
      return;
    }

    if (name === 'skill') {
      [659.25, 880, 1046.5, 1318.5].forEach((f, i) => {
        tone({ delay: i * 0.036, duration: 0.2, freq: f, type: 'sine', level: 0.1 });
      });
      return;
    }

    if (name === 'rank') {
      noise({ duration: 0.045, level: 0.24, type: 'lowpass', freq: 950 });
      tone({ duration: 0.22, freq: 180, endFreq: 70, type: 'triangle', level: 0.14 });
      [523.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
        tone({ delay: 0.05 + i * 0.04, duration: 0.3, freq: f, type: 'triangle', level: 0.095 });
      });
    }
  }

  // 4-Theme Procedural Idol Live & Rival Boss BGM Engine with Live Beat-Sync Clock!
  const BGM_TRACKS = {
    live: {
      stepMs: 148,
      fastMs: 122,
      bass: [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 196.0, 196.0],
      melo: [523.25, 0, 659.25, 783.99, 659.25, 0, 880, 783.99, 698.46, 0, 659.25, 587.33, 523.25, 587.33, 659.25, 0],
      leadType: 'sine',
      bassType: 'triangle'
    },
    boss_cyber: {
      stepMs: 132,
      fastMs: 112,
      bass: [110.0, 110.0, 130.81, 146.83, 110.0, 110.0, 164.81, 146.83],
      melo: [440, 523.25, 659.25, 880, 659.25, 523.25, 783.99, 659.25, 587.33, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 523.25],
      leadType: 'sawtooth',
      bassType: 'sawtooth'
    },
    boss_rock: {
      stepMs: 128,
      fastMs: 110,
      bass: [98.0, 98.0, 116.54, 130.81, 146.83, 146.83, 130.81, 116.54],
      melo: [392, 0, 466.16, 587.33, 523.25, 0, 466.16, 392, 587.33, 698.46, 622.25, 587.33, 523.25, 587.33, 783.99, 0],
      leadType: 'square',
      bassType: 'sawtooth'
    },
    boss_eclipse: {
      stepMs: 140,
      fastMs: 118,
      bass: [123.47, 123.47, 110.0, 110.0, 98.0, 98.0, 110.0, 123.47],
      melo: [493.88, 587.33, 739.99, 0, 987.77, 880, 739.99, 587.33, 659.25, 739.99, 880, 0, 987.77, 1174.66, 987.77, 739.99],
      leadType: 'triangle',
      bassType: 'triangle'
    },
    xmas: {
      // Twinkling Jingle-Bell Christmas Idol Synth Pop!
      stepMs: 142,
      fastMs: 120,
      bass: [130.81, 130.81, 174.61, 174.61, 196.0, 196.0, 130.81, 196.0],
      melo: [659.25, 659.25, 659.25, 0, 659.25, 659.25, 659.25, 0, 659.25, 783.99, 523.25, 587.33, 659.25, 0, 783.99, 1046.5],
      leadType: 'triangle',
      bassType: 'sine',
      sleighBells: true
    },
    newyear: {
      // Radiant Korean Pentatonic Sunrise Festival Idol Synth!
      stepMs: 138,
      fastMs: 116,
      bass: [146.83, 146.83, 164.81, 196.0, 220.0, 196.0, 164.81, 146.83],
      melo: [587.33, 659.25, 880.0, 987.77, 1174.66, 987.77, 880.0, 659.25, 783.99, 880.0, 1174.66, 1318.51, 1174.66, 987.77, 880.0, 587.33],
      leadType: 'sine',
      bassType: 'triangle',
      festiveBell: true
    }
  };

  function tickBeat() {
    const track = BGM_TRACKS[bgmTheme] || BGM_TRACKS.live;
    currentStepMs = beatFast ? track.fastMs : track.stepMs;
    if (beatStep % 4 === 0) lastBeatTimeMs = performance.now();

    if (ready() && bgmEnabled) {
      const step = beatStep % 16;
      // Punchy kick on quarter beats
      if (step % 4 === 0) {
        tone({ duration: 0.095, freq: 128, endFreq: 46, type: 'sine', level: bgmTheme === 'live' ? 0.08 : 0.105 });
      }
      // Snare / idol hand-clap on 4 and 12
      if (step === 4 || step === 12) {
        noise({ duration: 0.055, level: 0.06, type: 'bandpass', freq: 1750, q: 1.2 });
      }
      // Crisp hi-hat (or twinkling sleigh bells for Christmas / chime for New Year!)
      if (step % 2 === 1) {
        if (track.sleighBells) {
          noise({ duration: 0.042, level: 0.045, type: 'bandpass', freq: 6800, q: 2.2 });
          tone({ duration: 0.055, freq: step % 4 === 1 ? 2637 : 3136, type: 'sine', level: 0.018 });
        } else if (track.festiveBell && step % 4 === 3) {
          tone({ duration: 0.09, freq: 1760, endFreq: 1765, type: 'sine', level: 0.022 });
          noise({ duration: 0.024, level: 0.028, type: 'highpass', freq: 5200, q: 1.5 });
        } else {
          noise({ duration: 0.024, level: 0.032, type: 'highpass', freq: 5400, q: 1.5 });
        }
      }
      // Driving synth bass
      if (step % 2 === 0) {
        const bf = track.bass[(step / 2) % track.bass.length];
        tone({ duration: 0.12, freq: bf, type: track.bassType, level: track.bassType === 'sawtooth' ? 0.036 : 0.05 });
      }
      // Lead melody (shifts up bright octave/major lift during Fever/UO!)
      const mf = track.melo[step];
      if (mf > 0) {
        const f = beatFast ? mf * 1.122 : mf;
        tone({ duration: 0.115, freq: f, type: track.leadType, level: track.leadType === 'sine' ? 0.042 : 0.028 });
        if (beatFast && step % 4 === 0) {
          tone({ duration: 0.14, freq: f * 1.5, type: 'sine', level: 0.022 });
        }
      }
      beatStep++;
    }
    if (beatTimer !== null) {
      beatTimer = setTimeout(tickBeat, currentStepMs);
    }
  }

  function startBgm(fast = false, theme = null) {
    beatFast = Boolean(fast);
    if (theme && BGM_TRACKS[theme]) bgmTheme = theme;
    if (beatTimer !== null) return;
    beatStep = 0;
    lastBeatTimeMs = performance.now();
    beatTimer = setTimeout(tickBeat, 100);
  }

  function setBgmFast(fast) {
    beatFast = Boolean(fast);
  }

  function setBgmTheme(theme) {
    bgmTheme = BGM_TRACKS[theme] ? theme : 'live';
  }

  function getBeatPulse() {
    // Returns smooth 1 -> 0 decay synced to exact quarter-beat clock!
    const beatMs = Math.max(200, currentStepMs * 4);
    const elapsed = (performance.now() - lastBeatTimeMs) % beatMs;
    const t = Math.max(0, Math.min(1, elapsed / beatMs));
    return Math.pow(1 - t, 2.2);
  }

  function stopBgm() {
    if (beatTimer !== null) {
      clearTimeout(beatTimer);
      beatTimer = null;
    }
  }

  window.LiveRushAudio = {
    unlock,
    cue,
    startBgm,
    setBgmFast,
    setBgmTheme,
    getBeatPulse,
    stopBgm,
    setMuted(v) {
      muted = Boolean(v);
      syncGain();
    },
    setBgmEnabled(v) {
      bgmEnabled = Boolean(v);
    },
    setVolume(v) {
      volume = clamp(Number(v) || 0.55, 0, 1);
      syncGain();
    }
  };
})();
