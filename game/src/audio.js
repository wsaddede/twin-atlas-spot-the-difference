'use strict';
/* Twin Atlas — synthesized WebAudio cues. No audio files, no network.
   The context is created lazily on the first user gesture so browsers
   never block us, and every cue is a tiny oscillator envelope. */
window.TwinAudio = (function () {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, start, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.22, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Pentatonic ladder: each combo step climbs one rung, so a hot streak
  // literally sounds higher than a cold find.
  const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  return {
    unlock() { ensure(); },
    setMuted(value) { muted = !!value; },
    isMuted() { return muted; },
    click() { if (ensure()) tone(660, 0, 0.07, 'triangle', 0.12); },
    found(combo) {
      if (!ensure()) return;
      const rung = LADDER[Math.min(combo, LADDER.length - 1)];
      tone(rung, 0, 0.16, 'sine', 0.26);
      tone(rung * 1.5, 0.07, 0.22, 'sine', 0.2);
      if (combo >= 3) tone(rung * 2, 0.14, 0.26, 'triangle', 0.14);
    },
    wrong() {
      if (!ensure()) return;
      tone(196, 0, 0.2, 'square', 0.1, 147);
      tone(147, 0.05, 0.22, 'square', 0.08, 110);
    },
    hint() {
      if (!ensure()) return;
      tone(1318.5, 0, 0.14, 'sine', 0.16);
      tone(1568, 0.11, 0.2, 'sine', 0.14);
    },
    complete(stars) {
      if (!ensure()) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, i * 0.13, 0.34, 'triangle', 0.22));
      if (stars >= 3) {
        tone(1318.5, 0.55, 0.4, 'sine', 0.2);
        tone(1568, 0.68, 0.5, 'sine', 0.18);
      }
    },
    unlockJingle() {
      if (!ensure()) return;
      tone(783.99, 0, 0.16, 'triangle', 0.18);
      tone(1046.5, 0.1, 0.24, 'triangle', 0.18);
    },
  };
})();
