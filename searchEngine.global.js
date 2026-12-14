(() => {
'use strict';

/**
 * SingTube browser search pipeline.
 * Order: YouTube Data API (personal key) -> YouTube HTML through public CORS
 * relays -> configured Invidious/Piped APIs. No server or build step required.
 * Public relays are best-effort services: the browser cannot force them to
 * allow CORS, and their availability/rate limits may change without notice.
 */

const SEARCH_ENGINE_STORAGE_KEYS = Object.freeze({
  apiKey: 'singtube_yt_api_key',
  officialEnabled: 'singtube_yt_api_enabled',
  cache: 'singtube_search_cache_v2',
});

const CORS_PROXY_POOL = Object.freeze([
  { name: 'AllOrigins', build: url => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}` },
  { name: 'Corsproxy.io', build: url => `https://corsproxy.io/?${encodeURIComponent(url)}` },
  { name: 'CodeTabs', build: url => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}` },
]);

const DEFAULT_PUBLIC_SERVERS = Object.freeze([
  // Explicitly requested instances first, followed by the current official list.
  { name: 'Invidious FDN', baseUrl: 'https://invidious.fdn.fr', type: 'invidious' },
  { name: 'Invidious Tux', baseUrl: 'https://inv.tux.pizza', type: 'invidious' },
  { name: 'Piped Tokhmi', baseUrl: 'https://pipedapi.tokhmi.xyz', type: 'piped' },
  { name: 'Invidious Nadeko', baseUrl: 'https://inv.nadeko.net', type: 'invidious' },
  { name: 'Invidious NerdVPN', baseUrl: 'https://invidious.nerdvpn.de', type: 'invidious' },
  { name: 'Invidious ChocolateMoo', baseUrl: 'https://yt.chocolatemoo53.com', type: 'invidious' },
  { name: 'Invidious Tiekoetter', baseUrl: 'https://invidious.tiekoetter.com', type: 'invidious' },
  { name: 'Piped Kavin', baseUrl: 'https://pipedapi.kavin.rocks', type: 'piped' },
]);

const OFFICIAL_API_URL = 'https://www.googleapis.com/youtube/v3/search';
const VIDEO_DETAILS_API_URL = 'https://www.googleapis.com/youtube/v3/videos';
const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const DEFAULT_PROXY_TIMEOUT_MS = 4500;
const DEFAULT_PUBLIC_TIMEOUT_MS = 3500;
const MAX_RESULTS = 12;

class SearchEngineError extends Error {
  constructor(message, { code = 'SEARCH_ERROR', status = null, details = null } = {}) {
    super(message);
    this.name = 'SearchEngineError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const storageRef = name => {
  try { return globalThis[name] || null; } catch { return null; }
};
const safeGet = (storage, key) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };
const safeSet = (storage, key, value) => { try { storage?.setItem(key, value); return Boolean(storage); } catch { return false; } };
const safeRemove = (storage, key) => { try { storage?.removeItem(key); } catch {} };

function prepareKaraokeQuery(value) {
  const query = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!query) throw new SearchEngineError('Inserisci il titolo o il nome della canzone.', { code: 'EMPTY_QUERY' });
  return /\bkaraoke\b/i.test(query) ? query : `${query} karaoke`;
}

function extractYouTubeVideoId(value) {
  if (typeof value !== 'string') return null;
  const input = value.trim();
  if (VIDEO_ID_PATTERN.test(input)) return input;
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = null;
    if (host === 'youtu.be') candidate = url.pathname.split('/').filter(Boolean)[0];
    else if (['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
      candidate = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1];
    }
    return candidate && VIDEO_ID_PATTERN.test(candidate) ? candidate : null;
  } catch {
    const match = input.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/i);
    return match?.[1] || null;
  }
}

function decodeEntities(value) {
  return String(value ?? '').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function parseDuration(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  const text = String(value ?? '').trim();
  if (!text) return null;
  if (/^\d+(?:\.\d+)?$/.test(text)) return Math.floor(Number(text));
  if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(text)) {
    const parts = text.split(':').map(Number);
    return parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

function parseIso8601Duration(value) {
  const match = String(value || '').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  return Number.isFinite(total) ? Math.floor(total) : null;
}

function pickText(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value?.runs)) return value.runs.map(run => run?.text || '').join('');
  return value?.simpleText || '';
}

function extractYtInitialData(html) {
  if (typeof html !== 'string' || !html) throw new SearchEngineError('HTML YouTube vuoto.', { code: 'EMPTY_YOUTUBE_HTML' });
  const patterns = [
    /(?:var|let|const)\s+ytInitialData\s*=\s*/,
    /ytInitialData\s*=\s*/,
    /(?:window\s*\[\s*["']ytInitialData["']\s*\]|window\.ytInitialData)\s*=\s*/,
  ];
  let start = -1;
  for (const pattern of patterns) {
    const match = pattern.exec(html);
    if (match) { start = match.index + match[0].length; break; }
  }
  if (start < 0) throw new SearchEngineError('ytInitialData non trovato: YouTube potrebbe aver restituito una pagina di consenso o un CAPTCHA.', { code: 'YT_INITIAL_DATA_MISSING' });

  while (/\s/.test(html[start] || '')) start += 1;
  if (html[start] !== '{') throw new SearchEngineError('Blocco ytInitialData non riconosciuto.', { code: 'YT_INITIAL_DATA_INVALID' });
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < html.length; index += 1) {
    const char = html[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') { inString = true; continue; }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        try { return JSON.parse(html.slice(start, index + 1)); }
        catch (error) { throw new SearchEngineError('Il JSON ytInitialData non è valido.', { code: 'YT_INITIAL_DATA_INVALID', details: error.message }); }
      }
    }
  }
  throw new SearchEngineError('Il blocco ytInitialData è incompleto.', { code: 'YT_INITIAL_DATA_TRUNCATED' });
}

function videoRendererToResult(renderer) {
  const id = renderer?.videoId;
  const title = pickText(renderer?.title).trim();
  if (!VIDEO_ID_PATTERN.test(String(id || '')) || !title) return null;
  const thumbnails = renderer?.thumbnail?.thumbnails;
  const thumbnail = Array.isArray(thumbnails) && thumbnails.length
    ? thumbnails[thumbnails.length - 1]?.url
    : `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  const owner = pickText(renderer?.ownerText) || pickText(renderer?.shortBylineText) || null;
  const durationText = renderer?.lengthText?.simpleText || renderer?.lengthText?.accessibility?.accessibilityData?.label || null;
  return {
    id,
    title: decodeEntities(title),
    thumbnail: thumbnail || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    duration: parseDuration(durationText),
    channel: owner ? decodeEntities(owner) : null,
  };
}

function extractYouTubeResults(initialData, maxResults = MAX_RESULTS) {
  const primary = initialData?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents;
  const output = [];
  const seen = new Set();
  const collect = value => {
    if (!value || typeof value !== 'object' || output.length >= maxResults) return;
    if (Array.isArray(value)) { for (const entry of value) collect(entry); return; }
    if (value.videoRenderer) {
      const normalized = videoRendererToResult(value.videoRenderer);
      if (normalized && !seen.has(normalized.id)) { seen.add(normalized.id); output.push(normalized); }
    }
    for (const [key, nested] of Object.entries(value)) {
      if (key !== 'videoRenderer') collect(nested);
      if (output.length >= maxResults) break;
    }
  };
  collect(primary || initialData);
  return output;
}

function normalizePublicItem(item) {
  if (!item || typeof item !== 'object') return null;
  if (item.type && !['video', 'stream'].includes(String(item.type).toLowerCase())) return null;
  const rawId = item.videoId || item.id || item.url || item.videoUrl;
  const id = extractYouTubeVideoId(String(rawId || '')) || (VIDEO_ID_PATTERN.test(String(rawId || '')) ? String(rawId) : null);
  const title = pickText(item.title).trim();
  if (!id || !title) return null;
  const thumb = item.thumbnail || item.thumbnailUrl || item.thumbnailURL || item.videoThumbnails?.slice?.().sort((a,b)=>(b?.width||0)-(a?.width||0))[0]?.url;
  return {
    id,
    title: decodeEntities(title),
    thumbnail: thumb || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
    duration: parseDuration(item.lengthSeconds ?? item.duration ?? item.durationSeconds ?? item.length),
    channel: item.author || item.uploaderName || item.uploader || item.channelTitle || item.channel || null,
  };
}

function normalizeOfficialItem(item) {
  const id = item?.id?.videoId;
  const title = item?.snippet?.title;
  if (!VIDEO_ID_PATTERN.test(String(id || '')) || !title) return null;
  const thumbs = item.snippet.thumbnails || {};
  const thumbnail = thumbs.high?.url || thumbs.medium?.url || thumbs.default?.url || `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  return { id, title: decodeEntities(title), thumbnail, duration: parseIso8601Duration(item.contentDetails?.duration), channel: item.snippet.channelTitle || null };
}

function makeHttpError(response, payload) {
  const status = Number(response?.status) || null;
  const reason = payload?.error?.errors?.[0]?.reason || payload?.error?.message || null;
  return new SearchEngineError(`Risposta HTTP non valida (${status ?? 'sconosciuto'}).`, {
    code: status === 403 ? 'API_FORBIDDEN' : status === 400 ? 'API_KEY_INVALID' : 'HTTP_ERROR',
    status,
    details: reason,
  });
}

function withTimeout(fetchImpl, url, { timeoutMs = DEFAULT_PROXY_TIMEOUT_MS, signal, headers = {}, responseType = 'json' } = {}) {
  if (signal?.aborted) return Promise.reject(new SearchEngineError('Ricerca annullata.', { code: 'SEARCH_ABORTED' }));
  const controller = new AbortController();
  let timer;
  const abort = () => controller.abort();
  signal?.addEventListener?.('abort', abort, { once: true });
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new SearchEngineError(`Timeout dopo ${timeoutMs} ms.`, { code: 'REQUEST_TIMEOUT' }));
    }, timeoutMs);
  });
  const request = Promise.resolve().then(() => fetchImpl(url, {
    method: 'GET',
    signal: controller.signal,
    headers: { Accept: responseType === 'text' ? 'text/html,application/xhtml+xml' : 'application/json', ...headers },
    cache: 'no-store',
  })).then(async response => {
    let body = null;
    if (responseType === 'text') body = await response.text();
    else {
      try { body = await response.json(); }
      catch { throw new SearchEngineError('La risposta del servizio non contiene JSON valido.', { code: 'INVALID_JSON' }); }
    }
    if (!response?.ok) throw makeHttpError(response, body);
    return { response, body };
  });
  return Promise.race([request, timeout]).finally(() => {
    clearTimeout(timer);
    signal?.removeEventListener?.('abort', abort);
  });
}

class YouTubeSearchManager {
  constructor({
    fetchImpl = globalThis.fetch?.bind(globalThis),
    storage = storageRef('localStorage'),
    sessionCache = storageRef('sessionStorage'),
    proxies = CORS_PROXY_POOL,
    servers = DEFAULT_PUBLIC_SERVERS,
    proxyTimeoutMs = DEFAULT_PROXY_TIMEOUT_MS,
    publicTimeoutMs = DEFAULT_PUBLIC_TIMEOUT_MS,
    officialTimeoutMs = 6500,
    cacheTtlMs = CACHE_TTL_MS,
    maxCacheEntries = MAX_CACHE_ENTRIES,
    maxResults = MAX_RESULTS,
    onNotice = () => {},
    onSourceChange = () => {},
  } = {}) {
    if (typeof fetchImpl !== 'function') throw new SearchEngineError('Fetch non è disponibile in questo browser.', { code: 'FETCH_UNAVAILABLE' });
    this.fetchImpl = fetchImpl;
    this.storage = storage;
    this.sessionCache = sessionCache;
    this.proxies = proxies;
    this.servers = servers.map(server => ({ ...server, baseUrl: String(server.baseUrl).replace(/\/+$/, '') }));
    this.proxyTimeoutMs = proxyTimeoutMs;
    this.publicTimeoutMs = publicTimeoutMs;
    this.officialTimeoutMs = officialTimeoutMs;
    this.cacheTtlMs = cacheTtlMs;
    this.maxCacheEntries = maxCacheEntries;
    this.maxResults = maxResults;
    this.onNotice = onNotice;
    this.onSourceChange = onSourceChange;
    this.apiKey = String(safeGet(storage, SEARCH_ENGINE_STORAGE_KEYS.apiKey) || '').trim();
    this.useOfficialApi = Boolean(this.apiKey) && safeGet(storage, SEARCH_ENGINE_STORAGE_KEYS.officialEnabled) !== 'false';
    this.apiKeyValidated = false;
    this.cache = new Map();
    this.inFlight = new Map();
    this.lastSource = null;
    this._loadCache();
  }

  getState() {
    return { hasApiKey: Boolean(this.apiKey), useOfficialApi: this.useOfficialApi, apiKeyValidated: this.apiKeyValidated, source: this.lastSource, proxyCount: this.proxies.length, publicServerCount: this.servers.length };
  }

  async initialize() { return this.getState(); }

  _officialUrl(query, key, maxResults = this.maxResults) {
    const url = new URL(OFFICIAL_API_URL);
    url.search = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: String(maxResults), q: query, key }).toString();
    return url.toString();
  }

  _videoDetailsUrl(ids, key) {
    const url = new URL(VIDEO_DETAILS_API_URL);
    url.search = new URLSearchParams({ part: 'contentDetails', id: ids.join(','), key }).toString();
    return url.toString();
  }

  async validateApiKey(candidate = this.apiKey) {
    const key = String(candidate || '').trim();
    if (!key) throw new SearchEngineError('Inserisci una API Key YouTube.', { code: 'API_KEY_EMPTY' });
    const { body: payload } = await withTimeout(this.fetchImpl, this._officialUrl('karaoke', key, 1), { timeoutMs: this.officialTimeoutMs, responseType: 'json' });
    if (!Array.isArray(payload?.items)) throw new SearchEngineError('YouTube ha restituito una risposta API non valida.', { code: 'INVALID_OFFICIAL_PAYLOAD' });
    return { valid: true, status: 200 };
  }

  async setApiKey(candidate) {
    const key = String(candidate || '').trim();
    await this.validateApiKey(key);
    this.apiKey = key;
    this.apiKeyValidated = true;
    this.useOfficialApi = true;
    safeSet(this.storage, SEARCH_ENGINE_STORAGE_KEYS.apiKey, key);
    safeSet(this.storage, SEARCH_ENGINE_STORAGE_KEYS.officialEnabled, 'true');
    this.clearCache();
    this._notify({ level: 'success', code: 'API_KEY_SAVED', message: 'API Key YouTube verificata e salvata.' });
    return this.getState();
  }

  async setOfficialApiEnabled(enabled) {
    if (!enabled) {
      this.useOfficialApi = false;
      safeSet(this.storage, SEARCH_ENGINE_STORAGE_KEYS.officialEnabled, 'false');
      return this.getState();
    }
    if (!this.apiKey) throw new SearchEngineError('Salva prima una API Key YouTube valida.', { code: 'API_KEY_MISSING' });
    await this.validateApiKey(this.apiKey);
    this.useOfficialApi = true;
    this.apiKeyValidated = true;
    safeSet(this.storage, SEARCH_ENGINE_STORAGE_KEYS.officialEnabled, 'true');
    return this.getState();
  }

  clearApiKey() {
    this.apiKey = '';
    this.useOfficialApi = false;
    this.apiKeyValidated = false;
    safeRemove(this.storage, SEARCH_ENGINE_STORAGE_KEYS.apiKey);
    safeRemove(this.storage, SEARCH_ENGINE_STORAGE_KEYS.officialEnabled);
    this.clearCache();
    return this.getState();
  }

  async search(rawQuery, { signal } = {}) {
    const input = String(rawQuery ?? '').trim();
    if (!input) throw new SearchEngineError('Inserisci il titolo o il nome della canzone.', { code: 'EMPTY_QUERY' });

    const directId = extractYouTubeVideoId(input);
    if (directId) {
      const result = {
        id: directId,
        title: `YouTube · ${directId}`,
        thumbnail: `https://i.ytimg.com/vi/${directId}/mqdefault.jpg`,
        duration: null,
        channel: 'YouTube',
        direct: true,
      };
      const source = { type: 'direct-link', label: 'YouTube link diretto', serverIndex: null };
      this._publishSource(source, false, input);
      return { query: input, results: [result], source, fromCache: false, direct: true };
    }

    const query = prepareKaraokeQuery(input);
    const key = query.toLocaleLowerCase();
    const cached = this._getCache(key);
    if (cached) {
      this._publishSource(cached.source, true, query);
      return { query, results: cached.results, source: cached.source, fromCache: true };
    }
    const existing = this.inFlight.get(key);
    if (existing && !existing.signal?.aborted) return existing.promise;
    const work = this._performSearch(query, key, signal);
    const request = { promise: work, signal };
    this.inFlight.set(key, request);
    try { return await work; }
    finally { if (this.inFlight.get(key) === request) this.inFlight.delete(key); }
  }

  async _performSearch(query, cacheKey, signal) {
    const errors = [];

    // Level 1: personal YouTube Data API key. Invalid/quota-limited keys fail quietly into level 2.
    if (this.useOfficialApi && this.apiKey) {
      try {
        const { body: payload } = await withTimeout(this.fetchImpl, this._officialUrl(query, this.apiKey), { timeoutMs: this.officialTimeoutMs, signal, responseType: 'json' });
        if (!Array.isArray(payload?.items)) throw new SearchEngineError('Risposta YouTube API non valida.', { code: 'INVALID_OFFICIAL_PAYLOAD' });
        let results = payload.items.map(normalizeOfficialItem).filter(Boolean).slice(0, this.maxResults);
        if (results.length) {
          const ids = results.map(item => item.id).filter(Boolean);
          if (ids.length) {
            try {
              const { body: detailsPayload } = await withTimeout(
                this.fetchImpl,
                this._videoDetailsUrl(ids, this.apiKey),
                { timeoutMs: this.officialTimeoutMs, signal, responseType: 'json' },
              );
              const durations = new Map((detailsPayload?.items || []).map(item => [item.id, parseIso8601Duration(item.contentDetails?.duration)]));
              results = results.map(item => ({ ...item, duration: durations.get(item.id) ?? item.duration ?? null }));
            } catch (durationError) {
              if (signal?.aborted || durationError?.code === 'SEARCH_ABORTED') throw durationError;
              this._notify({ level: 'info', code: 'API_DURATION_LOOKUP_FAILED', message: 'Durata dei video non disponibile; mostro comunque i risultati.' });
            }
          }
          return this._complete(query, results, { type: 'youtube-api', label: 'YouTube Data API v3' }, cacheKey);
        }
        errors.push({ source: 'YouTube Data API v3', code: 'NO_RESULTS' });
      } catch (error) {
        if (signal?.aborted || error?.code === 'SEARCH_ABORTED') throw error;
        errors.push({ source: 'YouTube Data API v3', code: error.code || 'API_ERROR', status: error.status });
        if (error.status === 400 || error.status === 403 || error.code === 'API_KEY_INVALID' || error.code === 'API_FORBIDDEN') {
          this.useOfficialApi = false;
          this.apiKeyValidated = false;
          safeSet(this.storage, SEARCH_ENGINE_STORAGE_KEYS.officialEnabled, 'false');
          this._notify({ level: 'warning', code: error.status === 403 ? 'API_FORBIDDEN' : 'API_KEY_INVALID', message: 'YouTube API non disponibile o quota esaurita: passo alle sorgenti alternative.' });
        }
      }
    }

    // Level 2: YouTube results HTML through public CORS relays. Each relay attempt has a hard 4.5s timeout by default.
    const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    for (const proxy of this.proxies) {
      try {
        const relayUrl = proxy.build(youtubeUrl);
        const { body: html } = await withTimeout(this.fetchImpl, relayUrl, {
          timeoutMs: this.proxyTimeoutMs,
          signal,
          responseType: 'text',
          headers: { Accept: 'text/html,application/xhtml+xml' },
        });
        const initialData = extractYtInitialData(html);
        const results = extractYouTubeResults(initialData, this.maxResults);
        if (!results.length) throw new SearchEngineError('La pagina YouTube non contiene video validi.', { code: 'YOUTUBE_RESULTS_EMPTY' });
        return this._complete(query, results, { type: 'youtube-proxy', label: `YouTube · ${proxy.name}`, proxyName: proxy.name }, cacheKey);
      } catch (error) {
        if (signal?.aborted || error?.code === 'SEARCH_ABORTED') throw error;
        errors.push({ source: proxy.name, code: error.code || 'PROXY_ERROR', message: error.message });
      }
    }

    // Level 3: final Invidious/Piped backstops.
    for (let index = 0; index < this.servers.length; index += 1) {
      const server = this.servers[index];
      try {
        const url = this._publicUrl(server, query);
        const { body: payload } = await withTimeout(this.fetchImpl, url, { timeoutMs: this.publicTimeoutMs, signal, responseType: 'json' });
        const items = Array.isArray(payload) ? payload : payload?.items || payload?.results || payload?.data;
        if (!Array.isArray(items)) throw new SearchEngineError('Formato risultati non valido.', { code: 'INVALID_PUBLIC_PAYLOAD' });
        const results = items.map(normalizePublicItem).filter(Boolean).slice(0, this.maxResults);
        if (!results.length) throw new SearchEngineError('Nessun video valido restituito.', { code: 'EMPTY_PUBLIC_RESULTS' });
        return this._complete(query, results, { type: 'public', label: server.name, serverName: server.name, serverIndex: index }, cacheKey);
      } catch (error) {
        if (signal?.aborted || error?.code === 'SEARCH_ABORTED') throw error;
        errors.push({ source: server.name, code: error.code || 'PUBLIC_SERVER_ERROR', message: error.message });
      }
    }

    this._publishSource(null, false, query);
    this._notify({ level: 'warning', code: 'ALL_SEARCH_SOURCES_FAILED', message: 'Le sorgenti di ricerca hanno fallito. Prova di nuovo o configura la tua API Key personale.', error: errors });
    throw new SearchEngineError('Nessuna sorgente di ricerca ha risposto. I proxy pubblici possono essere offline o bloccare le richieste CORS; prova a configurare la tua API Key YouTube.', {
      code: 'ALL_SEARCH_SOURCES_FAILED', details: errors,
    });
  }

  _publicUrl(server, query) {
    const base = `${server.baseUrl.replace(/\/+$/, '')}${server.type === 'invidious' ? '/api/v1/search' : '/search'}`;
    const params = new URLSearchParams(server.type === 'invidious' ? { q: query, type: 'video' } : { q: query, filter: 'videos' });
    return `${base}?${params.toString()}`;
  }

  _complete(query, results, source, cacheKey) {
    this._setCache(cacheKey, { cachedAt: Date.now(), results, source });
    this._publishSource(source, false, query);
    return { query, results, source, fromCache: false };
  }

  clearCache() {
    this.cache.clear();
    safeRemove(this.sessionCache, SEARCH_ENGINE_STORAGE_KEYS.cache);
  }

  _publishSource(source, fromCache, query) {
    this.lastSource = source;
    try { this.onSourceChange({ source, fromCache, query }); } catch {}
  }
  _notify(payload) { try { this.onNotice(payload); } catch {} }

  _loadCache() {
    const raw = safeGet(this.sessionCache, SEARCH_ENGINE_STORAGE_KEYS.cache);
    if (!raw) return;
    try {
      const entries = JSON.parse(raw);
      for (const [key, entry] of Object.entries(entries || {})) {
        if (entry && Number.isFinite(entry.cachedAt) && Array.isArray(entry.results) && entry.source && Date.now() - entry.cachedAt < this.cacheTtlMs) this.cache.set(key, entry);
      }
      this._trimCache();
    } catch { safeRemove(this.sessionCache, SEARCH_ENGINE_STORAGE_KEYS.cache); }
  }
  _getCache(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.cachedAt >= this.cacheTtlMs) { this.cache.delete(key); this._persistCache(); return null; }
    this.cache.delete(key); this.cache.set(key, entry);
    return entry;
  }
  _setCache(key, entry) { this.cache.delete(key); this.cache.set(key, entry); this._trimCache(); this._persistCache(); }
  _trimCache() { while (this.cache.size > this.maxCacheEntries) this.cache.delete(this.cache.keys().next().value); }
  _persistCache() {
    const entries = Object.fromEntries(this.cache.entries());
    safeSet(this.sessionCache, SEARCH_ENGINE_STORAGE_KEYS.cache, JSON.stringify(entries));
  }
}



window.SingTubeSearch = Object.freeze({ YouTubeSearchManager, SearchEngineError, prepareKaraokeQuery, extractYouTubeVideoId, extractYtInitialData, extractYouTubeResults, parseDuration, parseIso8601Duration, DEFAULT_PUBLIC_SERVERS, CORS_PROXY_POOL, SEARCH_ENGINE_STORAGE_KEYS });

})();
