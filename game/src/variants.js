'use strict';
/* Twin Atlas editions: every hand-coded world ships in three editions.
 * Daylight is the classic hunt (Original clean, Twin flipped). Twilight
 * splits the flips across BOTH pictures under a warm dusk wash, so neither
 * panel is the "true" one. Midnight mirrors both pictures left-right,
 * splits the flips, drops a starfield over a deep-blue night and tightens
 * par. 14 worlds x 3 editions = 42 levels, 360 targets, 126 stars. */
window.TwinVariants = (function () {
  const EDITIONS = [
    { id: 'daylight', name: 'Daylight', icon: '☀', split: false, mirror: false, parScale: 1,
      blurb: 'The classic hunt: one clean Original, one flipped Twin.' },
    { id: 'twilight', name: 'Twilight', icon: '◐', split: true, mirror: false, parScale: 0.95,
      blurb: 'Dusk light, and the changes hide in BOTH pictures.' },
    { id: 'midnight', name: 'Midnight', icon: '☾', split: true, mirror: true, parScale: 0.85,
      blurb: 'Mirrored twins under stars. Split flips, tighter par.' },
  ];

  function buildAtlasEditions(levels) {
    return EDITIONS.map((ed, e) => ({
      edition: ed,
      levels: levels.map((lv, i) => ({
        key: e + ':' + i,
        name: lv.name + ' · ' + ed.name,
        par: Math.round(lv.par * ed.parScale),
        targets: lv.diffs.length,
      })),
    }));
  }

  function splitBilateralDiffs(level, editionIndex) {
    const left = new Set(), right = new Set();
    level.diffs.forEach((d, i) => {
      if (!EDITIONS[editionIndex].split || i % 2 === 1) right.add(d[0]);
      else left.add(d[0]);
    });
    return { left, right };
  }

  function parForEdition(level, editionIndex) {
    return Math.round(level.par * EDITIONS[editionIndex].parScale);
  }

  function applyEditionAtmosphere(c, editionIndex, W, H) {
    if (editionIndex === 0) return;
    const g = c.createLinearGradient(0, 0, 0, H);
    if (editionIndex === 1) {
      g.addColorStop(0, 'rgba(255,140,60,.27)');
      g.addColorStop(0.55, 'rgba(214,84,120,.16)');
      g.addColorStop(1, 'rgba(70,40,110,.38)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const sun = c.createRadialGradient(W * 0.78, H * 0.16, 4, W * 0.78, H * 0.16, 150);
      sun.addColorStop(0, 'rgba(255,190,90,.55)');
      sun.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = sun; c.fillRect(0, 0, W, H);
    } else {
      g.addColorStop(0, 'rgba(10,18,64,.42)');
      g.addColorStop(0.6, 'rgba(16,30,86,.34)');
      g.addColorStop(1, 'rgba(6,10,40,.48)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      let s = 987654321;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 110; i++) {
        const x = rnd() * W, y = rnd() * H * 0.72, r = 0.7 + rnd() * 1.7;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
        c.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd() * 0.6).toFixed(2) + ')';
        c.fill();
      }
      const moon = c.createRadialGradient(W * 0.12, H * 0.13, 2, W * 0.12, H * 0.13, 90);
      moon.addColorStop(0, 'rgba(220,232,255,.5)');
      moon.addColorStop(1, 'rgba(220,232,255,0)');
      c.fillStyle = moon; c.fillRect(0, 0, W, H);
    }
  }

  return { EDITIONS, buildAtlasEditions, splitBilateralDiffs, parForEdition, applyEditionAtmosphere };
})();
