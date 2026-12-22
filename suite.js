import { getContext, extension_settings } from '../../../extensions.js';
import * as stExtensions from '../../../extensions.js';
import { getRequestHeaders } from '../../../../script.js';
import { openGroupById } from '../../../group-chats.js';
import { SUITE, SUITE_KEY, SAD_FACES, SNAP_MAX } from './constants.js';
import { img } from './icons.js';
import { rt, t, save, esc, clip, same, findKey, plain, safeUrl, thumbUrl, sleep, waitFor, pruneSeen } from './state.js';

export function suiteExt(kind) {
    if (!rt.suiteFound) {
        const names = stExtensions.extensionNames;
        if (!Array.isArray(names) || !names.length) return undefined;   // not loaded yet: unknown
        rt.suiteFound = {};
        names.forEach(n => {
            const short = String(n).replace(/^third-party\//, '');
            let dn = '';
            try { const mf = typeof stExtensions.getExtensionManifest === 'function' ? stExtensions.getExtensionManifest(n) : null; dn = mf && mf.display_name ? String(mf.display_name) : ''; } catch (e) { /* no manifest */ }
            Object.keys(SUITE).forEach(k => { if (!rt.suiteFound[k] && (SUITE[k].test(dn) || SUITE[k].test(short.replace(/[-_]+/g, ' ')))) rt.suiteFound[k] = n; });
        });
    }
    return rt.suiteFound[kind] || null;
}

export function installed(kind, fallback) {
    const f = suiteExt(kind);
    return f === undefined ? fallback() : !!f;
}

export const hasMap = () => installed('map', () => !!(extension_settings.rpg_map_engine || (window.RPG && window.RPG.map)));
export const hasDiary = () => installed('diary', () => !!(extension_settings.rpg_diary || (window.RPG && window.RPG.diary)));
export const hasCodex = () => { try { return !!(window.CODEX && window.CODEX.available && extension_settings.rpg_codex && extension_settings.rpg_codex.enabled !== false && getContext().chatId); } catch (e) { return false; } };
export const hasPhone = () => installed('phone', () => !!(extension_settings.rpg_phone || document.getElementById('rph-btn')));
export const hasDungeons = () => installed('dungeons', () => !!(extension_settings.rpg_dungeons || (window.RPG && window.RPG.dungeons)));

export function dungeonsOf(name) {
    if (!hasDungeons()) return null;
    try {
        const live = window.RPG && window.RPG.dungeons && typeof window.RPG.dungeons.getProfile === 'function' ? window.RPG.dungeons.getProfile() : null;
        const ctx = getContext();
        if (live && ctx.characterId !== undefined && ctx.characters[ctx.characterId] && same(ctx.characters[ctx.characterId].name, name)) return live;
        const ps = extension_settings.rpg_dungeons && extension_settings.rpg_dungeons.profiles;
        const k = findKey(ps, name);
        return k && ps[k] && typeof ps[k] === 'object' ? ps[k] : null;
    } catch (e) { return null; }
}

export async function dungeonsPicture(v) {
    v = String(v || '');
    if (v.startsWith('data:')) return safeUrl(v);
    if (!v.startsWith('rdg_img:')) return '';
    if (rt.dngPicCache.has(v)) return rt.dngPicCache.get(v);
    try {
        const lf = (window.SillyTavern && SillyTavern.libs && SillyTavern.libs.localforage) || window.localforage;
        const got = lf ? await lf.getItem(v) : null;
        const url = typeof got === 'string' ? safeUrl(got) : '';
        rt.dngPicCache.set(v, url);
        if (rt.dngPicCache.size > 24) rt.dngPicCache.delete(rt.dngPicCache.keys().next().value);
        return url;
    } catch (e) { return ''; }
}

export const isOff = key => {
    if (extension_settings[key] && extension_settings[key].enabled === false) return true;
    const f = SUITE_KEY[key] ? suiteExt(SUITE_KEY[key]) : null;
    return !!f && Array.isArray(extension_settings.disabledExtensions) && extension_settings.disabledExtensions.includes(f);
};

export function mapStateOf(chatId) {
    if (!hasMap()) return null;
    const s = extension_settings.rpg_map_engine;
    const ms = chatId && s && s.mapStates && s.mapStates[chatId];
    return ms && typeof ms === 'object' ? ms : null;
}

export function diaryOf(chatId) {
    if (!hasDiary()) return null;
    const s = extension_settings.rpg_diary;
    const d = chatId && s && s.chatStates && s.chatStates[chatId];
    return d && typeof d === 'object' ? d : null;
}

export const phoneHere = () => hasPhone() && !isOff('rpg_phone') && !!(document.getElementById('rph-btn') || (window.RPG && window.RPG.phone));

export function phoneUnread() {
    if (!phoneHere()) return 0;
    const s = extension_settings.rpg_phone;
    if (!s || !s.unread || typeof s.unread !== 'object') return 0;
    return Object.values(s.unread).reduce((a, n) => a + (Number(n) > 0 ? Number(n) : 0), 0);
}

export function roomsOf(ms) {
    const out = [];
    if (!ms || !Array.isArray(ms.maps)) return out;
    ms.maps.forEach(m => (m && Array.isArray(m.blocks) ? m.blocks : []).forEach(b => (b && Array.isArray(b.locations) ? b.locations : []).forEach(l => (l && Array.isArray(l.sublocs) ? l.sublocs : []).forEach(s => {
        if (s && s.name) out.push({ map: String(m.name || ''), mapId: m.id || null, block: String(b.name || ''), loc: String(l.name || ''), room: String(s.name), sub: s });
    }))));
    return out;
}

export function hereRoom(ms) {
    const a = ms && ms.activeSubloc;
    if (!a || !a.name) return null;
    const all = roomsOf(ms);
    return all.find(r => r.room === a.name && (!ms.hereMap || r.mapId === ms.hereMap)) || all.find(r => r.room === a.name) || { room: String(a.name), block: '', loc: '', map: '', sub: a };
}

export function whereOf(ms, name) {
    const wh = ms && ms.where;
    const k = findKey(wh, name);
    return k && wh[k] && wh[k].kind ? wh[k] : null;
}

export function whereText(w) {
    if (!w) return '';
    if (w.kind === 'room') return [w.loc || w.block, w.room].filter(Boolean).map(String).join(' · ');
    if (w.kind === 'away') return String(w.text || t('away'));
    if (w.kind === 'you') return t('with_you');
    return '';
}

export function chronicleOf(ms, only) {
    const c = ms && ms.chronicle;
    if (!c || typeof c !== 'object') return [];
    const groups = new Map();
    let order = 0;
    Object.entries(c).forEach(([name, list]) => {
        if (!Array.isArray(list)) return;
        if (only && !same(name, only)) return;
        list.forEach(x => {
            if (!x || !x.text) return;
            const k = (x.at || '') + '|' + x.text;
            if (!groups.has(k)) groups.set(k, { at: Number(x.at) || 0, when: String(x.when || ''), text: String(x.text), names: [], n: order++ });
            const g = groups.get(k);
            if (!g.names.some(n => same(n, name))) g.names.push(name);
        });
    });
    return [...groups.values()].sort((a, b) => (b.at - a.at) || (b.n - a.n));
}

export function heardOf(ms) {
    return (ms && Array.isArray(ms.overheard) ? ms.overheard : []).filter(o => o && !o.forgotten && (o.kind === 'door' || o.kind === 'letter'));
}

export function routineOf(ms, name) {
    const r = ms && ms.routine;
    const k = findKey(r, name);
    return k ? r[k] : null;
}

export function slotText(s) {
    if (!s || !s.kind) return '';
    return s.kind === 'room' ? [s.loc || s.block, s.room].filter(Boolean).map(String).join(' · ') : String(s.text || '');
}

export function npcOf(dy, name) {
    return dy && Array.isArray(dy.npcs) ? dy.npcs.find(n => n && same(n.name, name)) || null : null;
}

export async function mapDbExists() {
    if (rt.mapDbOk === true) return true;
    try {
        if (!indexedDB || typeof indexedDB.databases !== 'function') return false;
        const list = await indexedDB.databases();
        const ok = Array.isArray(list) && list.some(d => d && d.name === 'rpgMapImages');
        if (ok) rt.mapDbOk = true;
        return ok;
    } catch (e) { return false; }
}

export async function idbImage(key) {
    if (rt.idbCache.has(key)) return rt.idbCache.get(key);
    if (!(await mapDbExists())) return '';
    return new Promise(resolve => {
        let req;
        const done = v => { rt.idbCache.set(key, v); if (rt.idbCache.size > 10) rt.idbCache.delete(rt.idbCache.keys().next().value); resolve(v); };
        try { req = indexedDB.open('rpgMapImages'); } catch (e) { resolve(''); return; }
        req.onupgradeneeded = () => { try { req.transaction.abort(); } catch (e) { /* ignore */ } };
        req.onerror = () => resolve('');
        req.onblocked = () => resolve('');
        req.onsuccess = () => {
            const db = req.result;
            try {
                if (!db.objectStoreNames.contains('imgs')) { db.close(); resolve(''); return; }
                const rq = db.transaction('imgs', 'readonly').objectStore('imgs').get(key);
                rq.onsuccess = () => { db.close(); done(safeUrl(typeof rq.result === 'string' ? rq.result : '')); };
                rq.onerror = () => { db.close(); resolve(''); };
            } catch (e) { try { db.close(); } catch (x) { /* ignore */ } resolve(''); }
        };
    });
}

export const hasPicture = sub => !!(sub && ((typeof sub.image === 'string' && sub.image) || (typeof sub.bgFile === 'string' && sub.bgFile)));

export async function roomPicture(sub) {
    if (!sub) return '';
    if (typeof sub.image === 'string' && sub.image) {
        if (sub.image.startsWith('idb:')) { const v = await idbImage(sub.image.slice(4)); if (v) return v; }
        else { const v = safeUrl(sub.image); if (v) return v; }
    }
    if (typeof sub.bgFile === 'string' && sub.bgFile) return safeUrl('backgrounds/' + encodeURIComponent(sub.bgFile));
    return '';
}

export function chatBackground() {
    try {
        const el = document.getElementById('bg1') || document.getElementById('bg_custom');
        const m = el && getComputedStyle(el).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
        return m ? safeUrl(m[1]) : '';
    } catch (e) { return ''; }
}

export async function spritesOf(ch) {
    if (!ch || !ch.name) return [];
    const file = String(ch.avatar || '').replace(/\.[^.]+$/, '');
    const ov = Array.isArray(extension_settings.expressionOverrides) ? extension_settings.expressionOverrides.find(e => e && e.name === file) : null;
    const folder = (ov && ov.path) || ch.name;
    if (rt.spriteCache.has(folder)) return rt.spriteCache.get(folder);
    let out = [];
    try {
        const r = await fetch('/api/sprites/get?name=' + encodeURIComponent(folder), { headers: getRequestHeaders() });
        if (r.ok) {
            const list = await r.json();
            if (Array.isArray(list)) {
                const all = list.filter(x => x && x.path).map(x => ({ label: String(x.label || '').toLowerCase(), url: safeUrl(x.path) })).filter(x => x.url);
                const kind = all.filter(x => !SAD_FACES.includes(x.label));
                out = kind.length ? kind : all.filter(x => x.label === 'neutral');
            }
        }
    } catch (e) { /* no sprites */ }
    rt.spriteCache.set(folder, out);
    return out;
}

export function spriteCacheFor(ch) {
    if (!ch || !ch.name) return null;
    const file = String(ch.avatar || '').replace(/\.[^.]+$/, '');
    const ov = Array.isArray(extension_settings.expressionOverrides) ? extension_settings.expressionOverrides.find(e => e && e.name === file) : null;
    const folder = (ov && ov.path) || ch.name;
    return rt.spriteCache.has(folder) ? rt.spriteCache.get(folder) : null;
}

export function preloadSprites(list) {
    if (!Array.isArray(list) || !list.length) return;
    list.slice(0, 8).forEach(item => {
        const url = item && item.url;
        if (!url || rt.preloadedSprites.has(url)) return;
        rt.preloadedSprites.add(url);
        try {
            const im = new Image();
            im.decoding = 'async';
            im.src = url;
        } catch (e) { /* ignore */ }
    });
}

export function pickSprite(list, not) {
    if (!list || !list.length) return '';
    const pool = list.length > 1 ? list.filter(x => x.url !== not) : list;
    return pool[Math.floor(Math.random() * pool.length)].url;
}

export async function spriteOf(ch) { return pickSprite(await spritesOf(ch)); }

export function fallbackRecentChats() {
    const ctx = getContext();
    const chars = ctx.characters || [], groups = ctx.groups || [];
    return chars.filter(c => c && c.chat).map(c => ({ file_id: String(c.chat), avatar: c.avatar, group: null, mes: '', last: Number(c.date_last_chat) || 0, items: 0 }))
        .concat(groups.filter(g => g && g.chat_id).map(g => ({ file_id: String(g.chat_id), avatar: null, group: g.id, mes: '', last: Number(g.date_last_chat) || 0, items: 0 })))
        .sort((a, b) => b.last - a.last).slice(0, 24);
}

export async function recentChats(force) {
    if (!force && Date.now() - rt.recentCache.at < 60000) return rt.recentCache.list;
    const ctx = getContext();
    const chars = ctx.characters || [], groups = ctx.groups || [];
    let list = [];
    try {
        const r = await fetch('/api/chats/recent', { method: 'POST', headers: getRequestHeaders(), body: JSON.stringify({ max: 24 }), cache: 'no-cache' });
        const d = r.ok ? await r.json() : null;
        if (Array.isArray(d)) list = d.filter(x => x && x.file_id && (x.group ? groups.some(g => g.id === x.group) : chars.some(c => c.avatar === x.avatar)))
            .map(x => ({ file_id: String(x.file_id), avatar: x.avatar || null, group: x.group || null, mes: String(x.mes || ''), last: Number(x.last_mes) || 0, items: Number(x.chat_items) || 0 }));
    } catch (e) { /* older SillyTavern */ }
    if (!list.length) list = fallbackRecentChats();
    rt.recentCache = { at: Date.now(), list };
    return list;
}

export function groupPicture(g) {
    const u = g && typeof g.avatar_url === 'string' ? g.avatar_url : '';
    if (!u || !(/^data:image\//i.test(u) || u.startsWith('user') || u.startsWith('/user'))) return '';
    return safeUrl(u);
}

export function membersOf(g) {
    const chars = getContext().characters || [];
    return (g && Array.isArray(g.members) ? g.members : []).map(m => chars.find(c => c.avatar === m || c.name === m)).filter(Boolean);
}

export function liveEntity() {
    const ctx = getContext();
    if (!ctx.chatId) return null;
    if (ctx.groupId) { const g = (ctx.groups || []).find(x => x.id === ctx.groupId); return g ? { kind: 'group', g } : null; }
    const idx = Number(ctx.characterId);
    return ctx.characterId !== undefined && ctx.characters[idx] ? { kind: 'char', ch: ctx.characters[idx], idx } : null;
}

export function sceneLive() {
    try {
        const sc = window.RPG && window.RPG.scene;
        const d = sc && sc.available && typeof sc.get === 'function' ? sc.get() : null;
        return d ? { date: d.date || '', time: d.time || '', weather: d.weather || '', location: d.location || '', day: d.day || null } : null;
    } catch (e) { return null; }
}

export function captureSnapshot() {
    try {
        if (!rt.settings || !rt.settings.enabled) return;
        const ctx = getContext();
        const id = ctx.chatId;
        if (!id) return;
        const chat = ctx.chat || [];
        let last = null;
        for (let i = chat.length - 1; i >= 0 && i >= chat.length - 40; i--) {
            const m = chat[i];
            if (m && !m.is_user && !m.is_system && m.mes) { last = m; break; }
        }
        const ent = liveEntity();
        const sc = sceneLive();
        const prev = rt.settings.snaps[id] || {};
        const snap = {
            at: Date.now(),
            group: ctx.groupId || null,
            avatar: ent && ent.kind === 'char' ? ent.ch.avatar : null,
            speaker: last ? String(last.name || '') : (prev.speaker || ''),
            speakerAvatar: last ? String(last.original_avatar || (ent && ent.kind === 'char' ? ent.ch.avatar : '') || '') : (prev.speakerAvatar || ''),
            line: last ? clip(plain(last.mes), 1500) : (prev.line || ''),
            items: chat.length,
            scene: sc || prev.scene || null,
        };
        rt.settings.snaps[id] = snap;
        const keys = Object.keys(rt.settings.snaps);
        if (keys.length > SNAP_MAX) keys.sort((a, b) => (rt.settings.snaps[a].at || 0) - (rt.settings.snaps[b].at || 0)).slice(0, keys.length - SNAP_MAX).forEach(k => delete rt.settings.snaps[k]);
        save();
    } catch (e) { console.warn('[Tavern Suite Menu] snapshot', e); }
}

export function snapSoon() {
    clearTimeout(rt.snapTimer);
    rt.snapTimer = setTimeout(captureSnapshot, 1200);
}

export async function openEntity(ent) {
    const ctx = getContext();
    if (!ent) return false;
    if (ent.kind === 'group') { await openGroupById(ent.g.id); return true; }
    const idx = (ctx.characters || []).findIndex(c => c.avatar === ent.ch.avatar);
    if (idx < 0) return false;
    await ctx.selectCharacterById(idx);
    return true;
}

export async function ensureChat(chatId, ent) {
    const ctx = getContext();
    if (chatId && ctx.chatId === chatId) return true;
    if (!ent) return false;
    try {
        await openEntity(ent);
        await waitFor(() => getContext().chatId, 5000);
        if (chatId && getContext().chatId !== chatId) {
            if (ent.kind === 'group') await getContext().openGroupChat(ent.g.id, chatId);
            else await getContext().openCharacterChat(chatId);
        }
        await waitFor(() => !chatId || getContext().chatId === chatId, 5000);
        await sleep(250);
        return !!getContext().chatId;
    } catch (e) {
        console.warn('[Tavern Suite Menu] open chat', e);
        return false;
    }
}

export function markSeen(kind) {
    if (!rt.model || !rt.model.chatId) return;
    const s = rt.settings.seen[rt.model.chatId] || (rt.settings.seen[rt.model.chatId] = {});
    if (kind === 'chronicle') s.chron = rt.model.chron.length;
    if (kind === 'heard') s.heard = rt.model.heard.length;
    pruneSeen();
    save();
}

export function heardOpened() {
    const s0 = rt.model && rt.model.chatId && rt.settings.seen[rt.model.chatId];
    return new Set(s0 && Array.isArray(s0.open) ? s0.open : []);
}

export function markHeardOpen(id) {
    if (!rt.model || !rt.model.chatId) return;
    const s0 = rt.settings.seen[rt.model.chatId] || (rt.settings.seen[rt.model.chatId] = {});
    const list = Array.isArray(s0.open) ? s0.open : [];
    if (!list.includes(id)) { list.push(id); s0.open = list.slice(-60); save(); }
}

export function faceOf(name, size) {
    const nm = String(name || '').trim();
    const ch = (getContext().characters || []).find(c => same(c.name, nm));
    const npc = !ch && rt.model && rt.model.dy ? npcOf(rt.model.dy, nm) : null;
    const u = ch ? thumbUrl(ch.avatar) : safeUrl(npc && npc.portrait || '');
    return `<span class="pn-face" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px" title="${esc(nm)}">${u ? img(u, '', nm) : esc(nm.slice(0, 1).toUpperCase() || '?')}</span>`;
}

/* split a long text into page-sized pieces, at sentence ends where possible */
export function chunkText(text, budget) {
    const out = [];
    let cur = '';
    const minCut = Math.max(1, Math.floor(budget * 0.3));
    String(text || '').split(/(?<=[.!?…»"])\s+|\n+/).filter(Boolean).forEach(part => {
        if ((cur + ' ' + part).length > budget && cur) { out.push(cur.trim()); cur = part; }
        else cur = (cur + ' ' + part).trim();
        while (cur.length > budget * 1.4) {
            const slice = cur.slice(0, budget);
            const cut = slice.replace(/\s+\S*$/, '');
            const splitAt = cut.length >= minCut ? cut.length : budget;
            out.push(cur.slice(0, splitAt).trimEnd() + '…');
            cur = '…' + cur.slice(splitAt).trimStart();
        }
    });
    if (cur) out.push(cur.trim());
    return out.length ? out : [''];
}
