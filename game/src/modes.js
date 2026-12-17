'use strict';
/* Extra ways to play the atlas: a Daily Puzzle (one seeded world+edition
 * per calendar day, with a streak) and 90-second Blitz (a draining clock
 * that hops between worlds; finds buy time, mistakes burn it). */
window.TwinModes = (function () {
  const BLITZ_SECONDS = 90;
  const BLITZ_FIND_BONUS = 4;   // seconds per find
  const BLITZ_WRONG_COST = 5;   // seconds per mistake

  function hashString(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function todayKey(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
      '-' + String(d.getDate()).padStart(2, '0');
  }

  function pickDailyChallenge(levelCount, editionCount, date) {
    const key = todayKey(date);
    const h = hashString('twin-atlas-daily-' + key);
    return { dateKey: key, level: h % levelCount, edition: Math.floor(h / 97) % editionCount };
  }

  function recordDailyResult(daily, dateKey) {
    const out = Object.assign({ streak: 0, lastDone: '', bestStreak: 0 }, daily || {});
    if (out.lastDone === dateKey) return out;
    const yesterday = new Date(dateKey + 'T12:00:00');
    yesterday.setDate(yesterday.getDate() - 1);
    out.streak = out.lastDone === todayKey(yesterday) ? out.streak + 1 : 1;
    out.lastDone = dateKey;
    out.bestStreak = Math.max(out.bestStreak, out.streak);
    return out;
  }

  function blitzClockText(msLeft) {
    const s = Math.max(0, Math.ceil(msLeft / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  return {
    BLITZ_SECONDS, BLITZ_FIND_BONUS, BLITZ_WRONG_COST,
    hashString, todayKey, pickDailyChallenge, recordDailyResult, blitzClockText,
  };
})();
