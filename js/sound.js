/* Sana's Colour — cute synthesized voice chirps (no music, no audio files).
   Each sound is a tiny "syllable": a buzzy source shaped by vowel formants,
   pitched high so it sounds like a little cartoon voice. */
(function () {
  'use strict';
  let ac = null, master = null;
  let on = localStorage.getItem('sc_sound') !== '0';
  let talk = localStorage.getItem('sc_talk') !== '0';

  function ctx() {
    if (!on) return null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.55;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 4;
      master.connect(comp); comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  // vowel formants (adult values, scaled up for a tiny voice)
  const VOW = { a: [800, 1200], e: [500, 2000], i: [320, 2500], o: [500, 850], u: [350, 750] };

  function syl(at, o) {
    const a = ctx(); if (!a) return;
    const t0 = a.currentTime + (at || 0);
    const dur = o.dur || 0.12, p0 = o.p0 || 700, p1 = o.p1 || p0, vol = o.vol || 0.32, k = 1.45;
    const v1 = VOW[o.v || 'a'], v2 = VOW[o.v2 || o.v || 'a'];
    const out = a.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    out.gain.setValueAtTime(vol, t0 + dur * 0.55);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    out.connect(master);

    const src = a.createOscillator(); src.type = 'sawtooth';
    const body = a.createOscillator(); body.type = 'sine';
    for (const os of [src, body]) {
      os.frequency.setValueAtTime(p0, t0);
      os.frequency.exponentialRampToValueAtTime(p1, t0 + dur);
    }
    if (o.vib) {
      const lfo = a.createOscillator(), lg = a.createGain();
      lfo.frequency.value = 11; lg.gain.value = p0 * 0.04;
      lfo.connect(lg); lg.connect(src.frequency); lg.connect(body.frequency);
      lfo.start(t0); lfo.stop(t0 + dur + 0.05);
    }
    const mk = (f0, f1, q, g) => {
      const b = a.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q;
      b.frequency.setValueAtTime(f0 * k, t0); b.frequency.linearRampToValueAtTime(f1 * k, t0 + dur);
      const gg = a.createGain(); gg.gain.value = g;
      src.connect(b); b.connect(gg); gg.connect(out);
    };
    mk(v1[0], v2[0], 5, 2.4); mk(v1[1], v2[1], 7, 1.6);
    const bg = a.createGain(); bg.gain.value = 0.45; body.connect(bg); bg.connect(out);
    src.start(t0); body.start(t0); src.stop(t0 + dur + 0.05); body.stop(t0 + dur + 0.05);
  }

  function bell(at, freq, vol) {
    const a = ctx(); if (!a) return;
    const t0 = a.currentTime + at;
    for (const [m, g] of [[1, 1], [2.76, 0.35], [5.4, 0.12]]) {
      const o = a.createOscillator(), gg = a.createGain();
      o.type = 'sine'; o.frequency.value = freq * m;
      gg.gain.setValueAtTime(0.0001, t0); gg.gain.exponentialRampToValueAtTime((vol || 0.18) * g, t0 + 0.01);
      gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9 / m + 0.2);
      o.connect(gg); gg.connect(master); o.start(t0); o.stop(t0 + 1.2);
    }
  }

  function swish(at) {
    const a = ctx(); if (!a) return;
    const t0 = a.currentTime + (at || 0), len = 0.38;
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length);
    const s = a.createBufferSource(); s.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(3200, t0); bp.frequency.exponentialRampToValueAtTime(500, t0 + len);
    const g = a.createGain(); g.gain.value = 0.35;
    s.connect(bp); bp.connect(g); g.connect(master); s.start(t0);
  }

  const R = (a, b) => a + Math.random() * (b - a);
  const PENTA = [0, 2, 4, 7, 9];
  const vibrate = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };

  const Sound = {
    get on() { return on; },
    set on(v) { on = !!v; localStorage.setItem('sc_sound', on ? '1' : '0'); if (!on && window.speechSynthesis) speechSynthesis.cancel(); },
    get talk() { return talk; },
    set talk(v) { talk = !!v; localStorage.setItem('sc_talk', talk ? '1' : '0'); },
    unlock() { ctx(); },
    tap() { syl(0, { p0: R(950, 1100), p1: R(1150, 1300), v: 'i', dur: 0.07, vol: 0.22 }); vibrate(6); },
    fill() { const p = R(620, 760); syl(0, { p0: p, p1: p * 1.5, v: 'o', v2: 'i', dur: 0.17 }); vibrate(10); },
    brush() { syl(0, { p0: R(780, 880), p1: R(900, 980), v: 'u', v2: 'i', dur: 0.08, vol: 0.18 }); },
    erase() { syl(0, { p0: 980, p1: 520, v: 'o', v2: 'u', dur: 0.22, vol: 0.26 }); vibrate(10); },
    undo() { syl(0, { p0: 640, p1: 620, v: 'a', dur: 0.11 }); syl(0.14, { p0: 500, p1: 430, v: 'o', dur: 0.17 }); },
    redo() { syl(0, { p0: 620, p1: 680, v: 'e', dur: 0.09 }); syl(0.11, { p0: 820, p1: 1100, v: 'a', v2: 'i', dur: 0.16 }); },
    color(i) { const n = PENTA[i % 5] + 12 * (Math.floor(i / 5) % 3); const fq = 587 * Math.pow(2, n / 12); syl(0, { p0: fq, p1: fq * 1.06, v: 'i', v2: 'e', dur: 0.09, vol: 0.24 }); vibrate(5); },
    pick() { syl(0, { p0: 900, p1: 1400, v: 'u', v2: 'i', dur: 0.12 }); },
    flip() { swish(0); syl(0.08, { p0: 700, p1: 1250, v: 'e', v2: 'i', dur: 0.2, vol: 0.2 }); },
    magic() { [0, 1, 2, 3, 4].forEach(i => syl(i * 0.07, { p0: 700 + i * 120, p1: 800 + i * 140, v: 'aeiou'[i], dur: 0.08, vol: 0.22 })); [0, 4, 7, 12].forEach((n, i) => bell(0.1 + i * 0.07, 1046 * Math.pow(2, n / 12), 0.08)); },
    hint() { syl(0, { p0: 760, p1: 900, v: 'o', dur: 0.1 }); syl(0.12, { p0: 900, p1: 1200, v: 'i', dur: 0.12 }); },
    babble(n) { for (let i = 0; i < n; i++) syl(i * 0.085, { p0: R(760, 1050), p1: R(800, 1150), v: 'aeiou'[(Math.random() * 5) | 0], dur: 0.07, vol: 0.2 }); },
    cheer(stars) {
      syl(0, { p0: 760, p1: 1250, v: 'a', v2: 'i', dur: 0.42, vib: true, vol: 0.3 });
      const notes = [0, 4, 7, 12, 16];
      for (let i = 0; i < Math.max(1, stars); i++) bell(0.35 + i * 0.16, 784 * Math.pow(2, notes[i] / 12), 0.14);
    },
    pop() { syl(0, { p0: 1200, p1: 1600, v: 'u', v2: 'i', dur: 0.05, vol: 0.18 }); },
    speak(text) {
      if (!on || !talk || !window.speechSynthesis) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?'’-]/gu, ''));
        const vs = speechSynthesis.getVoices();
        const pref = vs.find(v => /en/i.test(v.lang) && /(female|samantha|zira|aria|jenny|libby|sonia|karen|tessa|google uk english female|google us english)/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang));
        if (pref) u.voice = pref;
        u.pitch = 1.9; u.rate = 1.02; u.volume = 1;
        speechSynthesis.speak(u);
      } catch (e) { }
    }
  };
  window.Sound = Sound;
})();
