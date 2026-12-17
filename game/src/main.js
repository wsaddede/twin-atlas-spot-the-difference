'use strict';
/* Twin Atlas: 42 editions, twin loupe, Daily + Blitz. */
(function () {
  const { W, H, LEVELS } = window.TwinScenes;
  const { EDITIONS, splitBilateralDiffs, parForEdition, applyEditionAtmosphere } = window.TwinVariants;
  const Modes = window.TwinModes;
  const SAVE_KEY = 'twin-atlas-v2'; // v2: 42 editions, per-edition progress
  const comboWindow = () => 9000 + run.level * 400;
  const SHOT_MODE = new URLSearchParams(location.search).has('shot');
  const HINTS_PER_LEVEL = 3;
  const $ = (id) => document.getElementById(id);
  const els = {
    play: $('screen-play'), levels: $('screen-levels'), help: $('screen-help'),
    pause: $('overlay-pause'), complete: $('overlay-complete'), campaign: $('overlay-campaign'),
    left: $('canvas-left'), right: $('canvas-right'), panels: $('panels'),
    hudLevel: $('hud-level'), hudSub: $('hud-sub'),
    remaining: $('stat-remaining'), found: $('stat-found'), score: $('stat-score'),
    combo: $('stat-combo'), comboBox: $('stat-combo-box'), comboFill: $('combo-fill'),
    time: $('stat-time'), mistakes: $('stat-mistakes'),
    hintBtn: $('btn-hint'), hintCount: $('hint-count'),
    dots: $('found-dots'), toast: $('toast'),
    chipStars: $('chip-stars'), chipScore: $('chip-score'),
    grid: $('level-grid'), levelsSub: $('levels-sub'),
    footProgress: $('foot-progress'),
    completeKicker: $('complete-kicker'), completeTitle: $('complete-title'),
    completeStars: $('complete-stars'), completeTable: $('complete-table'),
    campaignStars: $('campaign-stars'), campaignSummary: $('campaign-summary'),
    campaignTable: $('campaign-table'),
    soundBtn: $('btn-sound'), loupeBtn: $('btn-loupe'),
    editionTabs: $('edition-tabs'), spotted: $('complete-spotted'),
    completeNote: $('complete-note'), modeChip: $('mode-chip'),
  };
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const un = Array.isArray(parsed.unlocked) ? parsed.unlocked : [parsed.unlocked | 0, 0, 0];
          return {
            unlocked: EDITIONS.map((_, e) => Math.min(Math.max(un[e] | 0, 0), LEVELS.length - 1)),
            stars: parsed.stars || {}, // keyed "edition:level"
            best: parsed.best || {},
            muted: !!parsed.muted,
            daily: parsed.daily || { streak: 0, lastDone: '', bestStreak: 0 },
            blitzBest: parsed.blitzBest | 0,
          };
        }
      }
    } catch (err) {  }
    return { unlocked: [0, 0, 0], stars: {}, best: {}, muted: false, daily: { streak: 0, lastDone: '', bestStreak: 0 }, blitzBest: 0 };
  }
  const save = loadSave();
  function persist() {
    if (SHOT_MODE) return; // screenshot poses must not overwrite a real save
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (err) {  }
  }
  window.TwinAudio.setMuted(save.muted);
  const run = {
    level: 0,
    found: new Set(),
    score: 0,
    combo: 0,
    lastFindAt: 0,
    mistakes: 0,
    hintsLeft: HINTS_PER_LEVEL,
    hintsUsed: 0,
    startedAt: 0,
    elapsedBeforePause: 0,
    paused: false,
    finished: false,
    hintId: null,
    hintUntil: 0,
    wrongMarks: [], // {x, y, until}
    pausedAt: 0,
    frozen: false, // timer frozen while on levels/help screens
    frozenAt: 0,
    lastWrongAt: -1e9,
    particles: [], // {x, y, vx, vy, born, life, color, size}
    floaters: [], // {x, y, text, born}
    reticle: { x: W / 2, y: H / 2, visible: false },
    shot: null,
    edition: 0,          // 0 Daylight, 1 Twilight, 2 Midnight
    gridEdition: 0,      // edition tab shown on the level select
    mode: 'campaign',    // campaign | daily | blitz
    daily: null,         // {dateKey, level, edition}
    blitz: null,         // {endsAt, foundTotal, scenes, score}
    loupeOn: true,
    loupe: { x: W / 2, y: H / 2, active: false },
    unlockTimer: 0,
  };
  let cacheLeft = null;
  let cacheRight = null;
  let toastTimer = 0;
  function level() { return LEVELS[run.level]; }
  function edition() { return EDITIONS[run.edition]; }
  function saveKey() { return run.edition + ':' + run.level; }
  function par() { return parForEdition(level(), run.edition); }
  function mx(x) { return edition().mirror ? W - x : x; }
  function paintCache(side) {
    const sets = splitBilateralDiffs(level(), run.edition);
    const raw = document.createElement('canvas');
    raw.width = W; raw.height = H;
    level().paint(raw.getContext('2d'), side === 'left' ? sets.left : sets.right);
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    if (edition().mirror) { c.translate(W, 0); c.scale(-1, 1); }
    c.drawImage(raw, 0, 0);
    c.setTransform(1, 0, 0, 1, 0, 0);
    applyEditionAtmosphere(c, run.edition, W, H);
    return cv;
  }
  function elapsedMs(now) {
    if (run.shot) return run.shot.elapsed;
    if (run.paused || run.finished || run.frozen || !run.startedAt) return run.elapsedBeforePause;
    return run.elapsedBeforePause + (now - run.startedAt);
  }
  function ensureTimer(now) { if (!run.startedAt) run.startedAt = now; }
  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  let activeScreen = 'play';
  function show(screen) {
    const now = performance.now();
    if (screen !== 'play' && activeScreen === 'play' && !run.finished && !run.paused && !run.frozen) {
      run.elapsedBeforePause = elapsedMs(now); // freeze the clock off-screen
      run.frozen = true;
      run.frozenAt = now;
    }
    if (screen === 'play' && run.frozen) {
      const away = now - run.frozenAt;
      run.lastFindAt += away;
      run.startedAt = run.startedAt ? now : 0;
      run.frozen = false;
    }
    activeScreen = screen;
    els.play.classList.toggle('hidden', screen !== 'play');
    els.levels.classList.toggle('hidden', screen !== 'levels');
    els.help.classList.toggle('hidden', screen !== 'help');
    els.pause.classList.add('hidden');
    els.complete.classList.add('hidden');
    els.campaign.classList.add('hidden');
    if (screen === 'play' && run.paused && !run.finished) els.pause.classList.remove('hidden');
    if (screen === 'play' && run.finished) {
      const isCampaignFinal = run.mode === 'campaign' && run.level === LEVELS.length - 1;
      (isCampaignFinal ? els.campaign : els.complete).classList.remove('hidden');
    }
  }
  function toast(msg, bad) {
    els.toast.textContent = msg;
    els.toast.classList.toggle('bad', !!bad);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.textContent = ''; }, 2600);
  }
  function totalStars() {
    return Object.values(save.stars).reduce((a, b) => a + b, 0);
  }
  function refreshChrome() {
    const totalBest = Object.values(save.best).reduce((a, b) => a + (b ? b.score : 0), 0);
    els.chipStars.textContent = '★ ' + totalStars() + ' / ' + LEVELS.length * EDITIONS.length * 3;
    els.chipScore.textContent = 'Best total ' + totalBest.toLocaleString('en-US');
    const cleared = Object.keys(save.stars).filter((k) => save.stars[k]).length;
    els.footProgress.textContent = cleared + ' of ' + LEVELS.length * EDITIONS.length +
      ' editions cleared · daily streak ' + (save.daily.streak || 0);
    els.soundBtn.innerHTML = (save.muted ? 'Sound off' : 'Sound on') + ' <kbd>M</kbd>';
  }
  function refreshHud(now) {
    const total = level().diffs.length;
    els.hudLevel.textContent = (run.level + 1) + '. ' + level().name + ' · ' + edition().name;
    els.hudSub.textContent = run.mode === 'blitz'
      ? 'Blitz: find buys +' + Modes.BLITZ_FIND_BONUS + 's, a miss burns −' + Modes.BLITZ_WRONG_COST + 's.'
      : run.mode === 'daily'
        ? 'Daily Puzzle ' + run.daily.dateKey + ' · streak ' + (save.daily.streak || 0)
        : level().blurb;
    els.modeChip.textContent = run.mode === 'blitz' ? '⚡ BLITZ'
      : run.mode === 'daily' ? '📅 DAILY' : edition().icon + ' ' + edition().name.toUpperCase();
    els.remaining.textContent = String(total - run.found.size);
    els.found.textContent = run.found.size + ' / ' + total;
    els.score.textContent = run.score.toLocaleString('en-US');
    const comboNow = run.paused ? run.pausedAt : run.frozen ? run.frozenAt : now;
    const comboLive = run.combo > 0 && (comboNow - run.lastFindAt) < comboWindow() && !run.finished;
    els.combo.textContent = '×' + (comboLive ? Math.min(run.combo, 5) : 1);
    els.comboBox.classList.toggle('hot', comboLive && run.combo >= 2);
    els.comboFill.style.width = comboLive
      ? Math.max(0, 100 - ((comboNow - run.lastFindAt) / comboWindow()) * 100) + '%'
      : '0%';
    els.time.textContent = run.mode === 'blitz' && run.blitz
      ? Modes.blitzClockText(run.blitz.endsAt - now) : fmtTime(elapsedMs(now));
    els.mistakes.textContent = String(run.mistakes);
    els.hintCount.textContent = String(run.hintsLeft);
    els.hintBtn.disabled = run.hintsLeft <= 0 || run.finished || run.paused;
    els.dots.innerHTML = level().diffs
      .map((d) => '<span class="dot' + (run.found.has(d[0]) ? ' on' : '') + '"></span>')
      .join('');
  }
  function startLevel(index, opts) {
    opts = opts || {};
    clearTimeout(run.unlockTimer);
    if (opts.edition !== undefined) run.edition = opts.edition;
    if (opts.mode) run.mode = opts.mode;
    run.level = Math.max(0, Math.min(index, LEVELS.length - 1));
    run.found = new Set();
    run.score = 0;
    run.combo = 0;
    run.lastFindAt = 0;
    run.mistakes = 0;
    run.hintsLeft = HINTS_PER_LEVEL;
    run.hintsUsed = 0;
    run.elapsedBeforePause = 0;
    run.startedAt = 0; // clock starts on first interaction
    run.paused = false;
    run.frozen = false;
    run.lastWrongAt = -1e9;
    run.finished = false;
    run.hintId = null;
    run.wrongMarks = [];
    run.particles = [];
    run.floaters = [];
    run.reticle.visible = false;
    if (!opts.keepShot) run.shot = null;
    cacheLeft = paintCache('left');
    cacheRight = paintCache('right');
    els.pause.classList.add('hidden');
    els.complete.classList.add('hidden');
    els.campaign.classList.add('hidden');
    show('play');
    refreshChrome();
    refreshHud(performance.now());
    if (!opts.quiet) {
      toast('Find ' + level().diffs.length + ' differences in ' + level().name +
        ' (' + edition().name + ').');
    }
  }
  function starsFor(seconds) {
    if (run.mistakes <= 1 && run.hintsUsed === 0 && seconds <= par()) return 3;
    if (run.mistakes <= 3 && run.hintsUsed <= 1) return 2;
    return 1;
  }
  function spottedChips() {
    els.spotted.innerHTML = '<span class="spotted-label">Spotted</span>' + level().diffs
      .map((d) => '<span class="chip">' + d[4] + '</span>').join('');
  }
  function finishLevel(now) {
    run.elapsedBeforePause = elapsedMs(now); // before finished, or it reads back 0
    if (run.mode === 'blitz') { finishBlitzScene(now); return; }
    run.finished = true;
    const seconds = Math.round(run.elapsedBeforePause / 1000);
    const speedBonus = Math.max(0, Math.round(600 * (1 - seconds / (par() * 2))));
    const cleanBonus = Math.max(0, 300 - run.mistakes * 60 - run.hintsUsed * 90);
    const bonus = speedBonus + cleanBonus;
    run.score += bonus;
    const stars = starsFor(seconds);
    const key = saveKey();
    const prevBest = save.best[key];
    const isBest = !prevBest || run.score > prevBest.score;
    if (isBest) save.best[key] = { score: run.score, seconds };
    if (stars > (save.stars[key] || 0)) save.stars[key] = stars;
    const wasLocked = run.mode === 'campaign' &&
      run.level === save.unlocked[run.edition] && run.level < LEVELS.length - 1;
    if (wasLocked) save.unlocked[run.edition] = run.level + 1;
    if (run.mode === 'daily' && run.daily) {
      save.daily = Modes.recordDailyResult(save.daily, run.daily.dateKey);
    }
    persist();
    refreshChrome();
    refreshHud(now);
    spawnConfetti(now);
    window.TwinAudio.complete(stars);
    if (wasLocked) run.unlockTimer = setTimeout(() => window.TwinAudio.unlockJingle(), 650);
    const isFinal = run.mode === 'campaign' && run.level === LEVELS.length - 1;
    if (isFinal) { showCampaign(stars, seconds, bonus); return; }
    els.completeKicker.textContent = run.mode === 'daily'
      ? 'Daily Puzzle solved · streak ' + save.daily.streak
      : wasLocked ? 'Scene cleared · next page unlocked' : 'Scene cleared';
    els.completeTitle.textContent = level().name + ' · ' + edition().name;
    els.completeStars.innerHTML = starRow(stars);
    els.completeTable.innerHTML = [
      ['Differences found', level().diffs.length + ' / ' + level().diffs.length],
      ['Time', fmtTime(run.elapsedBeforePause) + ' (par ' + fmtTime(par() * 1000) + ')'],
      ['Mistakes', run.mistakes],
      ['Hints used', run.hintsUsed],
      ['Finish bonus', '+' + bonus],
      ['Score', run.score.toLocaleString('en-US') + (isBest ? ' · new best!' : '')],
      ['Best score', save.best[key].score.toLocaleString('en-US')],
    ].map((row) => '<tr><td>' + row[0] + '</td><td>' + row[1] + '</td></tr>').join('');
    spottedChips();
    const nextEdition = EDITIONS[run.edition + 1];
    els.completeNote.textContent = run.level === LEVELS.length - 1 && nextEdition
      ? 'Atlas page complete — try this world in ' + nextEdition.name + ' ' + nextEdition.icon +
        ' (' + nextEdition.blurb + ')'
      : '42 editions await: Daylight ☀ · Twilight ◐ split flips · Midnight ☾ mirrored.';
    $('btn-next').textContent = run.mode === 'daily' ? 'Back to atlas →' : 'Next scene →';
    els.complete.classList.remove('hidden');
  }
  function spawnConfetti(now) {
    const born = run.shot ? now - 350 : now;
    for (let i = 0; i < 90; i++) {
      run.particles.push({
        x: Math.random() * W, y: -12 - Math.random() * 90,
        vx: (Math.random() - 0.5) * 46, vy: 92 + Math.random() * 110,
        born, life: 2400 + Math.random() * 900,
        color: ['#e4572e', '#f2b134', '#1b998b', '#ef6f9c', '#57b8c9'][i % 5],
        size: 3.4 + Math.random() * 3.6, confetti: true,
      });
    }
  }
  function startDailyChallenge() {
    run.daily = Modes.pickDailyChallenge(LEVELS.length, EDITIONS.length);
    startLevel(run.daily.level, { edition: run.daily.edition, mode: 'daily' });
  }
  function startBlitzMode() {
    run.blitz = {
      endsAt: performance.now() + Modes.BLITZ_SECONDS * 1000,
      foundTotal: 0, scenes: 0, score: 0,
    };
    const lv = Math.floor(Math.random() * LEVELS.length);
    const ed = Math.floor(Math.random() * EDITIONS.length);
    startLevel(lv, { edition: ed, mode: 'blitz' });
    toast('Blitz! ' + Modes.BLITZ_SECONDS + ' seconds on the clock.');
  }
  function finishBlitzScene(now) {
    run.blitz.scenes += 1;
    run.blitz.score += run.score;
    window.TwinAudio.complete(3);
    spawnConfetti(now);
    toast('Scene cleared! Next twin incoming…');
    const keep = run.blitz;
    let lv = Math.floor(Math.random() * LEVELS.length);
    if (lv === run.level) lv = (lv + 1) % LEVELS.length;
    const ed = Math.floor(Math.random() * EDITIONS.length);
    startLevel(lv, { edition: ed, mode: 'blitz', quiet: true });
    run.blitz = keep; // startLevel must not reset the blitz clock
    refreshHud(now);
  }
  function endBlitz(now) {
    run.finished = true;
    run.blitz.score += run.score;
    const isBest = run.blitz.score > save.blitzBest;
    if (isBest) save.blitzBest = run.blitz.score;
    persist();
    refreshChrome();
    window.TwinAudio.complete(2);
    els.completeKicker.textContent = 'Blitz over · ' + run.blitz.scenes + ' scenes cleared';
    els.completeTitle.textContent = run.blitz.foundTotal + ' differences spotted';
    els.completeStars.innerHTML = starRow(run.blitz.scenes >= 2 ? 3 : run.blitz.scenes === 1 ? 2 : 1);
    els.completeTable.innerHTML = [
      ['Differences found', run.blitz.foundTotal],
      ['Scenes cleared', run.blitz.scenes],
      ['Mistakes', run.mistakes],
      ['Blitz score', run.blitz.score.toLocaleString('en-US') + (isBest ? ' · new best!' : '')],
      ['Best blitz', save.blitzBest.toLocaleString('en-US')],
    ].map((row) => '<tr><td>' + row[0] + '</td><td>' + row[1] + '</td></tr>').join('');
    spottedChips();
    els.completeNote.textContent = 'Every find buys +' + Modes.BLITZ_FIND_BONUS +
      's. Chain combos to bank score before the clock dies.';
    $('btn-next').textContent = 'Blitz again →';
    els.complete.classList.remove('hidden');
  }
  function starRow(stars) {
    let out = '';
    for (let i = 0; i < 3; i++) out += i < stars ? '★' : '<span class="dim">★</span>';
    return out;
  }
  function showCampaign(finalStars, seconds, bonus) {
    const starsTotal = totalStars();
    const totalBest = Object.values(save.best).reduce((a, b) => a + (b ? b.score : 0), 0);
    els.campaignStars.innerHTML = starRow(starsTotal >= LEVELS.length * 9 ? 3 : starsTotal >= LEVELS.length * 6 ? 2 : 1);
    els.campaignSummary.textContent =
      'You cleared the ' + edition().name + ' atlas — all ' + LEVELS.length +
      ' worlds, ' + LEVELS.reduce((s, l) => s + l.diffs.length, 0) + ' differences. ' +
      'Final scene: ' + finalStars + ' stars in ' + fmtTime(seconds * 1000) + ' (+' + bonus + ' bonus).';
    els.campaignTable.innerHTML = [
      ['Total stars', starsTotal + ' / ' + LEVELS.length * EDITIONS.length * 3],
      ['Best-score total', totalBest.toLocaleString('en-US')],
      ['Editions at 3 stars', Object.values(save.stars).filter((v) => v === 3).length + ' / ' + LEVELS.length * EDITIONS.length],
      ['Final scene mistakes', run.mistakes],
      ['Final scene hints used', run.hintsUsed],
      ['Final scene score', run.score.toLocaleString('en-US')],
    ].map((row) => '<tr><td>' + row[0] + '</td><td>' + row[1] + '</td></tr>').join('');
    els.campaign.classList.remove('hidden');
  }
  function zoneScore(d, x, y) {
    let best = Infinity;
    for (const z of d[5] || [[d[1], d[2], d[3]]]) {
      const v = Math.hypot(x - z[0], y - z[1]) / z[2];
      if (v < best) best = v;
    }
    return best;
  }
  function guess(x, y) {
    if (run.paused || run.finished || activeScreen !== 'play') return 'ignored';
    const now = performance.now();
    if (now - run.lastWrongAt < 500) return 'ignored'; // anti-spam cooldown
    ensureTimer(now);
    const gx = mx(x); // clicks arrive in display coords; diffs are logical
    let hit = null, hitScore = Infinity, ringed = null, ringedScore = Infinity;
    for (const d of level().diffs) {
      const v = zoneScore(d, gx, y);
      if (v > 1) continue;
      if (run.found.has(d[0])) { if (v < ringedScore) { ringedScore = v; ringed = d; } }
      else if (v < hitScore) { hitScore = v; hit = d; }
    }
    if (hit && ringed && hitScore > ringedScore * 2.2) hit = null;
    if (!hit && ringed) {
      toast('Already ringed — keep looking.');
      return 'already';
    }
    if (hit) {
      run.found.add(hit[0]);
      run.combo = (now - run.lastFindAt) < comboWindow() ? run.combo + 1 : 1;
      run.lastFindAt = now;
      const gained = 200 * Math.min(run.combo, 5);
      run.score += gained;
      if (run.hintId === hit[0]) run.hintId = null;
      spawnBurst(hit[1], hit[2], run.combo);
      run.floaters.push({ x: hit[1], y: hit[2] - hit[3] - 6, text: '+' + gained, born: now });
      if (run.mode === 'blitz' && run.blitz) {
        run.blitz.endsAt += Modes.BLITZ_FIND_BONUS * 1000;
        run.blitz.foundTotal += 1;
      }
      window.TwinAudio.found(run.combo);
      const left = level().diffs.length - run.found.size;
      toast('+' + gained + ' · ' + hit[4] + (left ? ' — ' + left + ' to go.' : ''));
      refreshHud(now);
      if (left === 0) finishLevel(now);
      return 'found:' + hit[0];
    }
    run.mistakes += 1;
    run.lastWrongAt = now;
    run.combo = 0;
    run.score = Math.max(0, run.score - 75);
    run.wrongMarks.push({ x, y, until: now + 650 }); // display coords
    if (run.mode === 'blitz' && run.blitz) run.blitz.endsAt -= Modes.BLITZ_WRONG_COST * 1000;
    els.panels.classList.remove('shake');
    void els.panels.offsetWidth;
    els.panels.classList.add('shake');
    window.TwinAudio.wrong();
    toast('No difference there. −75', true);
    refreshHud(now);
    return 'wrong';
  }
  function useHint() {
    if (run.paused || run.finished || run.hintsLeft <= 0 || activeScreen !== 'play') return false;
    if (run.hintId && !run.found.has(run.hintId)) return false; // already pulsing; no double charge
    ensureTimer(performance.now());
    const remaining = level().diffs.filter((d) => !run.found.has(d[0]));
    if (!remaining.length) return false;
    remaining.sort((a, b) => {
      const da = (a[1] - W / 2) ** 2 + (a[2] - H / 2) ** 2;
      const db = (b[1] - W / 2) ** 2 + (b[2] - H / 2) ** 2;
      return da - db;
    });
    run.hintId = remaining[0][0];
    run.hintsLeft -= 1;
    run.hintsUsed += 1;
    run.score = Math.max(0, run.score - 150);
    window.TwinAudio.hint();
    toast('Hint: watch the pulsing ring. −150');
    refreshHud(performance.now());
    return true;
  }
  function setPaused(value) {
    if (run.finished) return;
    if (value === run.paused) return;
    const now = performance.now();
    if (value) {
      run.elapsedBeforePause = elapsedMs(now);
      run.pausedAt = now;
      if (run.mode === 'blitz' && run.blitz) run.blitz.leftAtPause = run.blitz.endsAt - now;
      run.paused = true;
      els.pause.classList.remove('hidden');
    } else {
      run.lastFindAt += now - run.pausedAt; // combo window survives the pause
      run.startedAt = run.startedAt ? now : 0;
      if (run.mode === 'blitz' && run.blitz && run.blitz.leftAtPause) {
        run.blitz.endsAt = now + run.blitz.leftAtPause;
      }
      run.paused = false;
      els.pause.classList.add('hidden');
    }
    refreshHud(now);
  }
  function spawnBurst(x, y, combo) {
    const now = performance.now();
    const colors = ['#f2b134', '#e4572e', '#1b998b', '#ffd166'];
    const count = 16 + Math.min(combo, 5) * 5;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 52 + Math.random() * 96;
      run.particles.push({
        x, y,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 34,
        born: now, life: 620 + Math.random() * 380,
        color: colors[i % colors.length],
        size: 2.6 + Math.random() * 3.2,
      });
    }
  }
  function drawPanel(canvas, cache, now) {
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, W, H);
    if (cache) c.drawImage(cache, 0, 0);
    level().diffs.forEach((d) => {
      if (!run.found.has(d[0])) return;
      const dx = mx(d[1]);
      c.beginPath(); c.arc(dx, d[2], d[3] * 0.82, 0, Math.PI * 2);
      c.strokeStyle = '#e4572e'; c.lineWidth = 4.6; c.stroke();
      c.beginPath(); c.arc(dx, d[2], d[3] * 0.82 + 4.6, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.stroke();
      c.beginPath(); c.arc(dx + d[3] * 0.58, d[2] - d[3] * 0.58, 10, 0, Math.PI * 2);
      c.fillStyle = '#1b998b'; c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(dx + d[3] * 0.58 - 4.4, d[2] - d[3] * 0.58);
      c.lineTo(dx + d[3] * 0.58 - 1.2, d[2] - d[3] * 0.58 + 3.6);
      c.lineTo(dx + d[3] * 0.58 + 4.8, d[2] - d[3] * 0.58 - 3.8);
      c.stroke();
    });
    if (run.hintId) { // pulses until that diff is found
      const d = level().diffs.find((x) => x[0] === run.hintId);
      if (d) {
        const phase = (now % 700) / 700;
        c.beginPath(); c.arc(mx(d[1]), d[2], d[3] * (0.7 + phase * 0.9), 0, Math.PI * 2);
        c.strokeStyle = 'rgba(242,177,52,' + (1 - phase) + ')';
        c.lineWidth = 5; c.stroke();
        c.beginPath(); c.arc(mx(d[1]), d[2], d[3] * 0.7, 0, Math.PI * 2);
        c.strokeStyle = '#f2b134'; c.lineWidth = 3.4; c.stroke();
      }
    }
    run.wrongMarks = run.wrongMarks.filter((m) => now < m.until);
    run.wrongMarks.forEach((m) => {
      const a = Math.max(0, (m.until - now) / 650);
      c.strokeStyle = 'rgba(228,87,46,' + a + ')';
      c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(m.x - 11, m.y - 11); c.lineTo(m.x + 11, m.y + 11);
      c.moveTo(m.x + 11, m.y - 11); c.lineTo(m.x - 11, m.y + 11);
      c.stroke();
    });
    run.particles = run.particles.filter((p) => now - p.born < p.life);
    run.particles.forEach((p) => {
      const t = (now - p.born) / 1000;
      const px = mx(p.x + p.vx * t);
      const py = p.y + p.vy * t + (p.confetti ? 0 : 150 * t * t);
      const fade = 1 - (now - p.born) / p.life;
      c.save();
      c.globalAlpha = Math.max(0, fade);
      c.translate(px, py);
      if (p.confetti) c.rotate(t * 5 + p.x);
      c.fillStyle = p.color;
      if (p.confetti) c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else { c.beginPath(); c.arc(0, 0, p.size * fade + 0.6, 0, Math.PI * 2); c.fill(); }
      c.restore();
    });
    run.floaters = run.floaters.filter((f) => now - f.born < 1150);
    run.floaters.forEach((f) => {
      const t = (now - f.born) / 1150;
      c.save();
      c.globalAlpha = 1 - t * t;
      c.font = '800 21px "Avenir Next", "Segoe UI", system-ui, sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 4; c.strokeStyle = 'rgba(255,250,240,.92)';
      const fy = f.y - t * 40;
      c.strokeText(f.text, mx(f.x), fy);
      c.fillStyle = '#e4572e';
      c.fillText(f.text, mx(f.x), fy);
      c.restore();
    });
    if (run.reticle.visible && !run.paused && !run.finished) {
      const { x, y } = run.reticle;
      c.beginPath(); c.arc(x, y, 17, 0, Math.PI * 2);
      c.strokeStyle = '#1d2440'; c.lineWidth = 3; c.stroke();
      c.beginPath(); c.arc(x, y, 17, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = '#1d2440'; c.lineWidth = 3; c.lineCap = 'round';
      [[0, -26, 0, -19], [0, 19, 0, 26], [-26, 0, -19, 0], [19, 0, 26, 0]].forEach(([x1, y1, x2, y2]) => {
        c.beginPath(); c.moveTo(x + x1, y + y1); c.lineTo(x + x2, y + y2); c.stroke();
      });
      c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2);
      c.fillStyle = '#e4572e'; c.fill();
    }
    if (run.loupeOn && run.loupe.active && !run.paused && !run.finished) {
      window.TwinLoupe.drawTwinLoupe(c, cache, run.loupe.x, run.loupe.y, W, H);
    }
    if (run.paused) {
      c.fillStyle = 'rgba(29,36,64,.92)'; // opaque: no free scouting while paused
      c.fillRect(0, 0, W, H);
    }
  }
  function frame(now) {
    if (!els.play.classList.contains('hidden')) {
      drawPanel(els.left, cacheLeft, now);
      drawPanel(els.right, cacheRight, now);
      if (run.mode === 'blitz' && run.blitz && !run.finished) {
        const left = run.paused ? (run.blitz.leftAtPause || 0) : run.blitz.endsAt - now;
        els.time.textContent = Modes.blitzClockText(left);
        els.time.parentElement.classList.toggle('danger', left < 15000);
        if (left <= 0 && !run.paused) endBlitz(now);
      } else {
        els.time.textContent = fmtTime(elapsedMs(now));
        els.time.parentElement.classList.remove('danger');
      }
      const comboNow = run.paused ? run.pausedAt : now;
      const comboLive = run.combo > 0 && (comboNow - run.lastFindAt) < comboWindow() && !run.finished;
      els.comboFill.style.width = comboLive
        ? Math.max(0, 100 - ((comboNow - run.lastFindAt) / comboWindow()) * 100) + '%'
        : '0%';
      if (!comboLive && run.combo > 0 && !run.finished && !run.paused) {
        run.combo = 0;
        els.combo.textContent = '×1';
        els.comboBox.classList.remove('hot');
      }
    }
    requestAnimationFrame(frame);
  }
  function editionThumb(lv, e) {
    const thumb = document.createElement('canvas');
    thumb.width = W; thumb.height = H;
    const raw = document.createElement('canvas');
    raw.width = W; raw.height = H;
    lv.paint(raw.getContext('2d'), new Set());
    const tc = thumb.getContext('2d');
    if (EDITIONS[e].mirror) { tc.translate(W, 0); tc.scale(-1, 1); }
    tc.drawImage(raw, 0, 0);
    tc.setTransform(1, 0, 0, 1, 0, 0);
    applyEditionAtmosphere(tc, e, W, H);
    return thumb;
  }
  function buildLevelGrid() {
    const e = run.gridEdition;
    els.editionTabs.innerHTML = '';
    EDITIONS.forEach((ed, i) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'edition-tab' + (i === e ? ' active' : '');
      const edStars = LEVELS.reduce((sum, _l, j) => sum + (save.stars[i + ':' + j] || 0), 0);
      tab.innerHTML = ed.icon + ' ' + ed.name + ' <span>★ ' + edStars + '/' + LEVELS.length * 3 + '</span>';
      tab.title = ed.blurb;
      tab.addEventListener('click', () => { run.gridEdition = i; buildLevelGrid(); });
      els.editionTabs.appendChild(tab);
    });
    els.grid.innerHTML = '';
    els.levelsSub.textContent =
      '14 hand-coded worlds · 42 editions · 360 targets · ★ ' + totalStars() + ' / 126. ' +
      EDITIONS[e].blurb;
    LEVELS.forEach((lv, i) => {
      const locked = i > save.unlocked[e];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card' + (locked ? ' locked' : '') +
        (i === run.level && e === run.edition ? ' current' : '');
      card.disabled = locked;
      const thumb = editionThumb(lv, e);
      if (locked) {
        const tc = thumb.getContext('2d');
        tc.fillStyle = 'rgba(29,36,64,.45)'; tc.fillRect(0, 0, W, H);
        tc.fillStyle = '#ffffff'; tc.font = 'bold 64px Georgia, serif'; tc.textAlign = 'center';
        tc.fillText('🔒', W / 2, H / 2 + 22);
      }
      const body = document.createElement('div');
      body.className = 'lc-body';
      const stars = save.stars[e + ':' + i] || 0;
      const best = save.best[e + ':' + i];
      body.innerHTML =
        '<div class="lc-top"><span class="lc-name">' + (i + 1) + '. ' + lv.name + '</span>' +
        '<span class="lc-stars">' + '★'.repeat(stars) + '<span style="opacity:.3">' + '★'.repeat(3 - stars) + '</span></span></div>' +
        '<div class="lc-meta"><span>' + lv.diffs.length + ' diffs · par ' +
        fmtTime(parForEdition(lv, e) * 1000) + '</span>' +
        '<span>' + (locked ? 'Locked' : best ? 'Best ' + best.score.toLocaleString('en-US') : 'Not cleared') + '</span></div>';
      card.appendChild(thumb);
      card.appendChild(body);
      card.addEventListener('click', () => {
        window.TwinAudio.unlock(); window.TwinAudio.click();
        startLevel(i, { edition: e, mode: 'campaign' });
      });
      els.grid.appendChild(card);
    });
    const daily = Modes.pickDailyChallenge(LEVELS.length, EDITIONS.length);
    const modeCard = document.createElement('div');
    modeCard.className = 'level-card mode-card';
    modeCard.innerHTML =
      '<div class="mode-card-head">More ways to hunt</div>' +
      '<button type="button" id="card-daily" class="mode-btn">📅 Daily Puzzle' +
      '<span>' + LEVELS[daily.level].name + ' · ' + EDITIONS[daily.edition].name +
      ' · streak ' + (save.daily.streak || 0) + '</span></button>' +
      '<button type="button" id="card-blitz" class="mode-btn blitz">⚡ 90s Blitz' +
      '<span>find +' + Modes.BLITZ_FIND_BONUS + 's · miss −' + Modes.BLITZ_WRONG_COST +
      's · best ' + save.blitzBest.toLocaleString('en-US') + '</span></button>';
    els.grid.appendChild(modeCard);
    $('card-daily').addEventListener('click', () => { window.TwinAudio.unlock(); startDailyChallenge(); });
    $('card-blitz').addEventListener('click', () => { window.TwinAudio.unlock(); startBlitzMode(); });
  }
  function canvasPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left - canvas.clientLeft) / canvas.clientWidth) * W,
      y: ((event.clientY - rect.top - canvas.clientTop) / canvas.clientHeight) * H,
    };
  }
  [els.left, els.right].forEach((canvas) => {
    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
      window.TwinAudio.unlock();
      const p = canvasPoint(canvas, event);
      run.reticle.x = p.x; run.reticle.y = p.y;
      run.loupe.x = p.x; run.loupe.y = p.y; run.loupe.active = true;
      guess(p.x, p.y);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!event.isPrimary) return;
      const p = canvasPoint(canvas, event);
      run.loupe.x = Math.max(0, Math.min(W, p.x));
      run.loupe.y = Math.max(0, Math.min(H, p.y));
      run.loupe.active = true;
    });
    canvas.addEventListener('pointerleave', () => { run.loupe.active = false; });
  });
  function toggleLoupe() {
    run.loupeOn = !run.loupeOn;
    els.loupeBtn.innerHTML = (run.loupeOn ? '🔍 Loupe on' : '🔍 Loupe off') + ' <kbd>Z</kbd>';
    els.loupeBtn.classList.toggle('off', !run.loupeOn);
    toast(run.loupeOn ? 'Twin loupe on — hover either picture.' : 'Twin loupe off.');
  }
  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (activeScreen !== 'play') {
      if (key === 'm') toggleMute();
      else if (key === 'escape') show('play');
      else if (key === 'l' && activeScreen !== 'levels') { buildLevelGrid(); show('levels'); }
      return;
    }
    if ((key === 'enter' || key === ' ') && event.target.closest && event.target.closest('button')) {
      return; // let the focused button handle it; don't also guess
    }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    window.TwinAudio.unlock();
    const step = event.shiftKey ? 28 : 13;
    if (key.startsWith('arrow')) {
      run.reticle.visible = true;
      if (key === 'arrowleft') run.reticle.x = Math.max(8, run.reticle.x - step);
      if (key === 'arrowright') run.reticle.x = Math.min(W - 8, run.reticle.x + step);
      if (key === 'arrowup') run.reticle.y = Math.max(8, run.reticle.y - step);
      if (key === 'arrowdown') run.reticle.y = Math.min(H - 8, run.reticle.y + step);
      return;
    }
    if (key === 'enter' || key === ' ') {
      run.reticle.visible = true;
      guess(run.reticle.x, run.reticle.y);
    } else if (key === 'h') useHint();
    else if (key === 'z') toggleLoupe();
    else if (key === 'p' || key === 'escape') setPaused(!run.paused);
    else if (key === 'r') { if (run.mode === 'blitz') startBlitzMode(); else startLevel(run.level); }
    else if (key === 'l') { buildLevelGrid(); show('levels'); }
    else if (key === 'm') toggleMute();
  });
  function toggleMute() {
    save.muted = !save.muted;
    window.TwinAudio.setMuted(save.muted);
    persist();
    refreshChrome();
    toast(save.muted ? 'Sound off.' : 'Sound on.');
  }
  $('btn-hint').addEventListener('click', () => { window.TwinAudio.unlock(); useHint(); });
  $('btn-pause').addEventListener('click', () => setPaused(true));
  $('btn-restart').addEventListener('click', () => run.mode === 'blitz' ? startBlitzMode() : startLevel(run.level));
  $('btn-resume').addEventListener('click', () => setPaused(false));
  $('btn-pause-restart').addEventListener('click', () => run.mode === 'blitz' ? startBlitzMode() : startLevel(run.level));
  $('btn-pause-levels').addEventListener('click', () => {
    buildLevelGrid(); show('levels'); // stays paused; show() freezes + hides overlay
  });
  $('btn-levels').addEventListener('click', () => { buildLevelGrid(); show('levels'); });
  $('btn-back-play').addEventListener('click', () => show('play'));
  $('btn-help').addEventListener('click', () => show('help'));
  $('btn-help-close').addEventListener('click', () => show('play'));
  $('btn-sound').addEventListener('click', toggleMute);
  $('btn-next').addEventListener('click', () => {
    if (run.mode === 'blitz') { startBlitzMode(); return; }
    if (run.mode === 'daily') { buildLevelGrid(); show('levels'); return; }
    if (run.level >= LEVELS.length - 1 && run.edition < EDITIONS.length - 1) {
      startLevel(0, { edition: run.edition + 1, mode: 'campaign' }); return;
    }
    startLevel(Math.min(run.level + 1, LEVELS.length - 1), { mode: 'campaign' });
  });
  $('btn-replay').addEventListener('click', () => startLevel(run.level));
  els.loupeBtn.addEventListener('click', toggleLoupe);
  $('btn-daily').addEventListener('click', () => { window.TwinAudio.unlock(); startDailyChallenge(); });
  $('btn-blitz').addEventListener('click', () => { window.TwinAudio.unlock(); startBlitzMode(); });
  $('btn-complete-levels').addEventListener('click', () => {
    els.complete.classList.add('hidden'); buildLevelGrid(); show('levels');
  });
  $('btn-campaign-levels').addEventListener('click', () => {
    els.campaign.classList.add('hidden'); buildLevelGrid(); show('levels');
  });
  $('btn-campaign-replay').addEventListener('click', () => startLevel(LEVELS.length - 1, { mode: 'campaign' }));
  function seedProgress(cleared, editionIndex) {
    const e = editionIndex || 0;
    const pattern = [3, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2];
    for (let i = 0; i < cleared; i++) {
      save.stars[e + ':' + i] = pattern[i % pattern.length];
      save.best[e + ':' + i] = { score: 1500 + i * 137, seconds: 80 + i * 6 };
    }
    save.unlocked[e] = Math.min(cleared, LEVELS.length - 1);
  }
  function applyShot(name) {
    const now = performance.now();
    if (name === 'cover') {
      seedProgress(3);
      startLevel(3, { quiet: true, keepShot: true, edition: 0, mode: 'campaign' });
      run.shot = { elapsed: 48000 };
      ['apples', 'lantern', 'bowl'].forEach((id) => run.found.add(id));
      run.score = 2000; run.combo = 3; run.lastFindAt = now;
      run.mistakes = 1; run.hintsLeft = 2; run.hintsUsed = 1;
      run.floaters.push({ x: 498, y: 196, text: '+600', born: now + 1500 });
      spawnBurst(498, 238, 3);
      run.particles.forEach((pt) => { pt.born = now + 1500; });
      toast('Nice eye — 5 differences to go.');
    } else if (name === 'reef') {
      seedProgress(6);
      startLevel(6, { quiet: true, keepShot: true, edition: 1, mode: 'blitz' });
      run.shot = { elapsed: 63000 };
      run.blitz = { endsAt: now + 47000, foundTotal: 11, scenes: 1, score: 3400 };
      ['coral', 'clown', 'school'].forEach((id) => run.found.add(id));
      run.score = 1200; run.combo = 3; run.lastFindAt = now;
      run.hintId = 'jelly';
      run.hintsLeft = 2; run.hintsUsed = 1;
      run.loupe = { x: 480, y: 266, active: true };
      toast('Blitz! Find buys +4s — the seahorse is pulsing.');
    } else if (name === 'levels') {
      seedProgress(9, 0);
      seedProgress(5, 1);
      seedProgress(2, 2);
      save.daily = { streak: 4, lastDone: Modes.todayKey(), bestStreak: 6 };
      save.blitzBest = 8450;
      run.level = 9; run.edition = 0; run.gridEdition = 1;
      buildLevelGrid();
      show('levels');
      refreshChrome();
      return;
    } else if (name === 'complete') {
      seedProgress(11);
      startLevel(11, { quiet: true, keepShot: true, edition: 0, mode: 'campaign' });
      run.shot = { elapsed: 132000 };
      level().diffs.forEach((d) => run.found.add(d[0]));
      run.score = 2950; run.mistakes = 1; run.hintsUsed = 0; run.hintsLeft = 3;
      run.finished = false;
      finishLevel(now); // confetti pre-aged in shot mode, spotted chips shown
      return;
    } else if (name === 'festival') {
      seedProgress(13);
      startLevel(13, { quiet: true, keepShot: true, edition: 0, mode: 'campaign' });
      run.shot = { elapsed: 94000 };
      ['banner', 'horn', 'balloon', 'kite'].forEach((id) => run.found.add(id));
      run.score = 2100; run.combo = 4; run.lastFindAt = now;
      run.mistakes = 2;
      toast('The dragon is hiding more than horns…');
    }
    refreshHud(now);
  }
  const params = new URLSearchParams(location.search);
  const startAt = Math.min(save.unlocked[0], LEVELS.length - 1);
  startLevel(startAt, { quiet: true, edition: 0, mode: 'campaign' });
  if (params.has('shot')) applyShot(params.get('shot'));
  requestAnimationFrame(frame);
  window.__twinAtlas = {
    run, save, LEVELS, EDITIONS, guess, useHint, startLevel, setPaused,
    buildLevelGrid, show, startBlitzMode, startDailyChallenge, toggleLoupe,
    splitBilateralDiffs, totalStars,
  };
})();
