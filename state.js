import { getContext, extension_settings } from '../../../extensions.js';
import { saveSettingsDebounced } from '../../../../script.js';
import { MODULE, defaults, SNAP_MAX, SOUND_OF } from './constants.js';
import { lang as getLang, translate } from './locales/i18n.js';

export const rt = {
    settings: null,
    host: null,
    root: null,
    hubEl: null,
    stageEl: null,
    screenSlot: null,
    panelSlot: null,
    backEl: null,
    actorEl: null,
    isOpen: false,
    isMobile: false,
    model: null,
    building: 0,
    lastScreen: '',
    lastDepth: 0,
    lastPanelName: '',
    lastOverlay: '',
    lastPnKey: '',
    lastFocus: null,
    leaveTimer: 0,
    ghostEl: null,
    ghostTimer: 0,
    toastEl: null,
    toastBusy: false,
    toastTimer: 0,
    panelLeaveTimer: 0,
    panelLeaveSeq: 0,
    bgUrl: '',
    bgSeq: 0,
    pRaf: 0,
    pX: 0,
    pY: 0,
    slideStart: Date.now(),
    qTimer: 0,
    snapTimer: 0,
    dngWatch: null,
    overWatch: null,
    phoneWatch: null,
    ceBusy: false,
    yBusy: false,
    geBusy: false,
    recentCache: { at: 0, list: [] },
    suiteFound: null,
    cssText: '',
    cssPromise: null,
    hostPromise: null,
    mapDbOk: null,
    dngPicCache: new Map(),
    spriteSeq: 0,
    preloadedSprites: new Set(),
    fitTimer: 0,
    fitRaf: 0,
    fitWatch: null,
    actx: null,
    noiseBuf: null,
    idbCache: new Map(),
    spriteCache: new Map(),
    fitReaderFonts: false,
};

export const view = {
    screen: 'main',
    panel: null,
    line: 0,
    bgOverride: null,
    deck: { tab: 'all', tag: '', q: '', sort: 'recent', page: 0, sel: null },
    dossier: null,
    dossierFrom: 'deck',
    week: false,
    group: null,
    groupFrom: 'deck',
    gsel: null,
    ge: null,       // group editor: { id | null, name, members: [avatar], del, page, q, tag }
    partyFrom: 'deck',
    dpics: [],      // dossier: the rooms behind
    dtab: 'entries', dpage: 0, dturn: 0,    // diary page
    mmap: null, mroom: null,                // map page
    pp: 0, pzoom: null,                     // panels: the page, the calendar leaf held up
    htab: 'all', hopen: null,               // overheard panel
    ypage: 0, yview: null, yedit: null,     // persona page: the face looked at, the form
    tagEdit: null, deckEnt: null,
    ce: null, ceFrom: 'deck',               // character editor
    pop: null,      // an open tag list: 'tags' (deck) | 'ge-tags' (party) | 'assign'
    opening: false, // a chat / module is being opened: controls stay busy until it resolves
};

export const hooks = {};
export function setHooks(map) {
    Object.assign(hooks, map);
}

export function lang() {
    return getLang(rt.settings);
}

export function t(key, vars) {
    return translate(key, vars, rt.settings);
}

export function loadSettings() {
    if (!extension_settings[MODULE] || typeof extension_settings[MODULE] !== 'object') extension_settings[MODULE] = {};
    const s = extension_settings[MODULE];
    for (const k in defaults) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(defaults[k]));
    if (!['scene', 'random', 'st'].includes(s.bg)) s.bg = 'scene';
    if (!['full', 'calm'].includes(s.motion)) s.motion = 'full';
    if (!['', 'en', 'ru'].includes(s.language)) s.language = '';
    if (!/^#[0-9a-f]{6}$/i.test(String(s.accent))) s.accent = defaults.accent;
    s.sound = s.sound !== false;
    s.volume = Math.max(0, Math.min(100, Math.round(Number(s.volume)))) || (Number(s.volume) === 0 ? 0 : 40);
    if (!s.snaps || typeof s.snaps !== 'object' || Array.isArray(s.snaps)) s.snaps = {};
    if (!s.seen || typeof s.seen !== 'object' || Array.isArray(s.seen)) s.seen = {};
    s.hidden = Array.isArray(s.hidden) ? s.hidden.filter(k => typeof k === 'string' && /^[cg]:/.test(k)).slice(0, 5000) : [];
    s.showcase = Array.isArray(s.showcase) ? s.showcase.filter(k => typeof k === 'string').slice(0, 200) : [];
    rt.settings = s;
}

export function save() {
    saveSettingsDebounced();
}

export const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
export const clipLines = (s0, n) => esc(clip(String(s0 || '').replace(/\s+/g, ' ').trim(), n));
export const nkey = n => String(n || '').trim().toLowerCase().replace(/ё/g, 'е');

export function same(a, b) {
    a = nkey(a); b = nkey(b);
    if (!a || !b) return false;
    if (a === b) return true;
    const fa = a.split(/[\s(,]/)[0], fb = b.split(/[\s(,]/)[0];
    return (fa === b) || (fb === a);
}

export function findKey(obj, name) {
    if (!obj || typeof obj !== 'object') return null;
    return Object.keys(obj).find(k => same(k, name)) || null;
}

/* A message as plain words: no HTML, no markdown marks, no think blocks. */
export function plain(text) {
    return String(text || '')
        .replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, ' ')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/<[^>]{0,400}>/g, ' ')
        .replace(/[*_~`#]+/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/[ \t]+/g, ' ')
        .replace(/\s*\n\s*/g, '\n')
        .trim();
}

/* What the sprite says: the quoted speech of the last reply, or its first sentences. */
export function speechLines(text) {
    const s = plain(text).slice(0, 4000);
    if (!s) return [];
    const quotes = [];
    const re = /«([^»]{2,400})»|“([^”]{2,400})”|"([^"\n]{2,400})"/g;
    let m;
    while ((m = re.exec(s)) && quotes.length < 6) {
        const q = (m[1] || m[2] || m[3] || '').trim();
        if (q.length > 1) quotes.push(clip(q, 220));
    }
    if (quotes.length) return quotes;
    const parts = s.replace(/\n+/g, ' ').split(/(?<=[.!?…])\s+/).filter(Boolean);
    const out = [];
    let cur = '';
    for (const p of parts) {
        if ((cur + ' ' + p).trim().length > 170 && cur) { out.push(cur.trim()); cur = p; } else cur = (cur + ' ' + p).trim();
        if (out.length >= 5) break;
    }
    if (cur && out.length < 5) out.push(cur.trim());
    return out.map(x => clip(x, 220));
}

/* Only pictures we can trust go into src: this site, https, or an image data URL. */
export function safeUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(u)) return u;
    if (/^blob:/i.test(u)) return u;
    try {
        const x = new URL(u, location.href);
        if (x.origin === location.origin) return x.href;
        if (x.protocol === 'https:') return x.href;
    } catch (e) { /* not a URL */ }
    return '';
}

export const safeColor = c => /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(String(c || '').trim()) ? String(c).trim() : '';
export const avatarUrl = file => file ? `/characters/${encodeURIComponent(file)}` : '';
export const thumbUrl = file => file ? `/thumbnail?type=avatar&file=${encodeURIComponent(file)}` : '';
export const personaUrl = file => file ? `/User%20Avatars/${encodeURIComponent(file)}` : '';

/* the ticket stub is narrow: a short count */
export function msgs(n) { return lang() === 'ru' ? `${n} сообщ.` : `${n} msg`; }

/* {{char}} and {{user}} in card text shown to a person (never in what is sent to the model) */
export function macros(text, charName) {
    const s0 = String(text || '');
    if (s0.indexOf('{{') === -1) return s0;
    let user = 'User';
    try { user = getContext().name1 || 'User'; } catch (e) { /* ignore */ }
    return s0.replace(/\{\{char\}\}/gi, () => charName || '').replace(/\{\{user\}\}/gi, () => user);
}

/* a long name gets smaller instead of running over everything below it */
export function nameFit(name) {
    const n = String(name || '').length;
    return `font-size:${n <= 12 ? 46 : n <= 20 ? 38 : n <= 32 ? 30 : 24}px`;
}

export function fmtDate(ms) {
    const n = Number(ms);
    if (!n) return '';
    try { return new Date(n).toLocaleDateString(lang() === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return ''; }
}

export function talkOf(v) {
    const n = Number(v);
    return v === undefined || v === null || v === '' || !Number.isFinite(n) ? 0.5 : Math.max(0, Math.min(1, n));
}

/* ============================================================ SOUNDS */
export function audioCtx() {
    try {
        if (!rt.actx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; rt.actx = new C(); }
        if (rt.actx.state === 'suspended') rt.actx.resume().catch(() => {});
        return rt.actx;
    } catch (e) { return null; }
}

export function sound(kind) {
    if (!rt.settings || !rt.settings.sound || !rt.settings.volume) return;
    const a = audioCtx();
    if (!a) return;
    try {
        const now = a.currentTime;
        const out = a.createGain();
        out.gain.value = (rt.settings.volume / 100) * 0.32;
        out.connect(a.destination);
        const tone = (f, t0, dur, type, g) => {
            const o = a.createOscillator(), e = a.createGain();
            o.type = type || 'sine'; o.frequency.setValueAtTime(f, now + t0);
            e.gain.setValueAtTime(0.0001, now + t0); e.gain.exponentialRampToValueAtTime(g || 0.5, now + t0 + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            o.connect(e); e.connect(out); o.start(now + t0); o.stop(now + t0 + dur + 0.03);
        };
        const noise = (t0, dur, freq, q, g) => {
            if (!rt.noiseBuf) { rt.noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate); const d = rt.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
            const src = a.createBufferSource(), f = a.createBiquadFilter(), e = a.createGain();
            src.buffer = rt.noiseBuf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, now + t0); f.frequency.exponentialRampToValueAtTime(freq * 1.8, now + t0 + dur); f.Q.value = q;
            e.gain.setValueAtTime(0.0001, now + t0); e.gain.exponentialRampToValueAtTime(g, now + t0 + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            src.connect(f); f.connect(e); e.connect(out); src.start(now + t0); src.stop(now + t0 + dur + 0.03);
        };
        if (kind === 'select') { tone(1320, 0, 0.09, 'triangle', 0.45); tone(1980, 0.02, 0.14, 'sine', 0.22); }
        else if (kind === 'deal') noise(0, 0.13, 2200, 0.9, 0.8);
        else if (kind === 'page') { noise(0, 0.24, 900, 0.6, 0.55); noise(0.09, 0.2, 2600, 0.7, 0.3); }
        else if (kind === 'seal') { tone(105, 0, 0.3, 'sine', 0.9); noise(0, 0.09, 500, 1, 0.6); tone(210, 0.02, 0.2, 'triangle', 0.25); }
        else if (kind === 'open') [660, 880, 1320].forEach((f, i) => tone(f, i * 0.07, 0.55, 'sine', 0.3));
        else if (kind === 'rip') { noise(0, 0.08, 2800, 0.5, 0.9); noise(0.06, 0.12, 3600, 0.4, 0.8); noise(0.16, 0.16, 2200, 0.6, 0.6); }
        else if (kind === 'back') { tone(880, 0, 0.08, 'triangle', 0.3); tone(620, 0.05, 0.12, 'triangle', 0.26); }
        else if (kind === 'close') [990, 740, 550].forEach((f, i) => tone(f, i * 0.06, 0.4, 'sine', 0.22));
        setTimeout(() => { try { out.disconnect(); } catch (e) { /* ignore */ } }, 1500);
    } catch (e) { /* no sound is fine */ }
}

export const soundFor = act => Object.keys(SOUND_OF).find(k => SOUND_OF[k].includes(act)) || '';

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function waitFor(fn, ms = 4000) {
    const end = Date.now() + ms;
    while (Date.now() < end) { try { const v = fn(); if (v) return v; } catch (e) { /* keep waiting */ } await sleep(80); }
    return null;
}

export function focusFirst(sel) {
    requestAnimationFrame(() => { const f = rt.stageEl && rt.stageEl.querySelector(sel); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } });
}

export const keyOfEnt = e => e ? (e.kind === 'group' ? 'g:' + e.g.id : 'c:' + e.ch.avatar) : '';
export const entityKey = e => e ? (e.kind === 'group' ? e.g.id : e.ch.avatar) : '';

export function tagsOfKey(key) {
    const map = getContext().tagMap || {};
    return map[String(key).slice(2)] || [];
}

export function isShown(key) {
    if (!key || rt.settings.hidden.includes(key)) return false;
    if (!rt.settings.showcase.length) return true;
    const live = rt.settings.showcase.filter(id => (getContext().tags || []).some(t0 => t0.id === id));
    if (!live.length) return true;            // the showcased tags were deleted: show everything
    return tagsOfKey(key).some(id => live.includes(id));
}

export function entityOf(rec) {
    const ctx = getContext();
    if (!rec) return null;
    if (rec.group) {
        const g = (ctx.groups || []).find(x => x.id === rec.group);
        return g ? { kind: 'group', g } : null;
    }
    const idx = (ctx.characters || []).findIndex(c => c.avatar === rec.avatar);
    return idx >= 0 ? { kind: 'char', ch: ctx.characters[idx], idx } : null;
}

export const recShown = r => { const e = entityOf(r); return !!e && isShown(keyOfEnt(e)); };

export function entityByKey(key) {
    const ctx = getContext();
    key = String(key || '');
    if (key.startsWith('c:')) { const idx = (ctx.characters || []).findIndex(c => c.avatar === key.slice(2)); return idx >= 0 ? { kind: 'char', ch: ctx.characters[idx], idx } : null; }
    if (key.startsWith('g:')) { const g = (ctx.groups || []).find(x => x.id === key.slice(2)); return g ? { kind: 'group', g } : null; }
    return null;
}

export function clearScreenDrafts() {
    if (rt.qTimer) { clearTimeout(rt.qTimer); rt.qTimer = 0; }
    view.pop = null;
    view.tagEdit = null;
    view.yedit = null;
    view.pzoom = null;
    view.hopen = null;
}

export function pruneSeen() {
    const keys = Object.keys(rt.settings.seen);
    if (keys.length > SNAP_MAX) keys.filter(k => !rt.settings.snaps[k]).forEach(k => delete rt.settings.seen[k]);
}
