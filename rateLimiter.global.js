(() => {
'use strict';

/** Persistent anti-spam limiter for SingTube search submissions. */
const RATE_LIMITER_STORAGE_KEY = 'singtube_search_rate_limit_v1';

const WINDOW_MS = 10_000;
const SAME_QUERY_WINDOW_MS = 3_000;
const NORMAL_DECAY_MS = 10 * 60_000;
const ESCALATION_GAP_MS = 2 * 60_000;
const PENALTIES = Object.freeze([5_000, 120_000, 3_600_000]);

function defaultStorage() { try { return globalThis.localStorage || null; } catch { return null; } }

function safeRead(storage, key) {
  try { return storage?.getItem(key) ?? null; } catch { return null; }
}
function safeWrite(storage, key, value) {
  try { storage?.setItem(key, value); return Boolean(storage); } catch { return false; }
}

function defaultState() {
  return {
    timestamps: [],
    sameQuery: '',
    sameQueryTimestamps: [],
    queryTimestamps: {},
    penaltyStage: 0,
    lastSpamAt: 0,
    lastBlockUntil: 0,
    activeBlockUntil: 0,
    activeBlockDuration: 0,
  };
}

class RateLimiter {
  constructor({ storage = defaultStorage(), key = RATE_LIMITER_STORAGE_KEY, now = () => Date.now() } = {}) {
    this.storage = storage;
    this.key = key;
    this.now = now;
    this.state = this._load();
    this._decayIfCalm();
    this._save();
  }

  _load() {
    const raw = safeRead(this.storage, this.key);
    if (!raw) return defaultState();
    try {
      const parsed = JSON.parse(raw);
      const base = { ...defaultState(), ...parsed };
      base.timestamps = Array.isArray(parsed.timestamps) ? parsed.timestamps.filter(Number.isFinite) : [];
      base.sameQueryTimestamps = Array.isArray(parsed.sameQueryTimestamps) ? parsed.sameQueryTimestamps.filter(Number.isFinite) : [];
      base.queryTimestamps = parsed.queryTimestamps && typeof parsed.queryTimestamps === 'object' && !Array.isArray(parsed.queryTimestamps) ? parsed.queryTimestamps : {};
      base.penaltyStage = Math.max(0, Math.min(3, Number(base.penaltyStage) || 0));
      return base;
    } catch { return defaultState(); }
  }

  _save() { safeWrite(this.storage, this.key, JSON.stringify(this.state)); }

  _decayIfCalm() {
    const now = this.now();
    if (!this.state.lastSpamAt || this.state.activeBlockUntil > now) return;
    const calmIntervals = Math.floor((now - this.state.lastSpamAt) / NORMAL_DECAY_MS);
    if (calmIntervals > 0) {
      this.state.penaltyStage = Math.max(0, this.state.penaltyStage - calmIntervals);
      this.state.lastSpamAt += calmIntervals * NORMAL_DECAY_MS;
      if (this.state.penaltyStage === 0) this.state.lastBlockUntil = 0;
    }
  }

  getStatus() {
    const now = this.now();
    return {
      blocked: this.state.activeBlockUntil > now,
      remainingMs: Math.max(0, this.state.activeBlockUntil - now),
      until: this.state.activeBlockUntil,
      durationMs: this.state.activeBlockDuration,
      penaltyStage: this.state.penaltyStage,
    };
  }

  check(query = '') {
    const now = this.now();
    this._decayIfCalm();
    const current = this.getStatus();
    if (current.blocked) return { allowed: false, ...current };

    this.state.timestamps = [...this.state.timestamps.filter(time => now - time < WINDOW_MS), now];
    const normalizedQuery = String(query).trim().replace(/\s+/g, ' ').toLocaleLowerCase();
    const recentQueries = {};
    for (const [savedQuery, times] of Object.entries(this.state.queryTimestamps || {})) {
      if (!Array.isArray(times)) continue;
      const fresh = times.filter(time => Number.isFinite(time) && now - time < SAME_QUERY_WINDOW_MS);
      if (fresh.length) recentQueries[savedQuery] = fresh;
    }
    const queryTimes = normalizedQuery ? [...(recentQueries[normalizedQuery] || []), now] : [];
    if (normalizedQuery) recentQueries[normalizedQuery] = queryTimes;
    const rankedQueries = Object.entries(recentQueries).sort((a, b) => Math.max(...b[1]) - Math.max(...a[1]));
    this.state.queryTimestamps = Object.fromEntries(rankedQueries.slice(0, 20));
    this.state.sameQuery = normalizedQuery;
    this.state.sameQueryTimestamps = queryTimes;

    const burstSpam = this.state.timestamps.length > 4;
    const repeatedSameQuerySpam = queryTimes.length >= 3;
    if (!burstSpam && !repeatedSameQuerySpam) {
      this._save();
      return { allowed: true, blocked: false, remainingMs: 0, penaltyStage: this.state.penaltyStage };
    }

    let nextStage;
    if (this.state.penaltyStage <= 0) nextStage = 1;
    else if (this.state.penaltyStage === 1 && now <= this.state.lastBlockUntil + ESCALATION_GAP_MS) nextStage = 2;
    else if (this.state.penaltyStage >= 2) nextStage = 3;
    else nextStage = 1;

    const durationMs = PENALTIES[Math.min(nextStage, 3) - 1];
    this.state.penaltyStage = nextStage;
    this.state.lastSpamAt = now;
    this.state.lastBlockUntil = now + durationMs;
    this.state.activeBlockUntil = now + durationMs;
    this.state.activeBlockDuration = durationMs;
    this.state.timestamps = [];
    this.state.sameQueryTimestamps = [];
    this.state.queryTimestamps = {};
    this._save();

    return {
      allowed: false,
      blocked: true,
      remainingMs: durationMs,
      until: this.state.activeBlockUntil,
      durationMs,
      penaltyStage: nextStage,
      reason: burstSpam ? 'burst' : 'same-query',
    };
  }

  clearExpiredBlock() {
    if (this.state.activeBlockUntil <= this.now()) {
      this.state.activeBlockUntil = 0;
      this.state.activeBlockDuration = 0;
      this._decayIfCalm();
      this._save();
      return true;
    }
    return false;
  }
}

window.SingTubeAntiSpam = Object.freeze({ RateLimiter, RATE_LIMITER_STORAGE_KEY });

})();
