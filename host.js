import { getContext } from '../../../extensions.js';
import { BASE, SCROLL_AREAS } from './constants.js';
import { BG_ART, FALLING, ico, I } from './icons.js';
import { rt, view, hooks, t, esc, same, plain, speechLines, sound, entityOf, recShown, clearScreenDrafts } from './state.js';
import {
    mapStateOf, diaryOf, roomsOf, hereRoom, hasPicture, roomPicture, chatBackground,
    chronicleOf, heardOf, npcOf, spritesOf, spriteCacheFor, preloadSprites, pickSprite,
    recentChats, fallbackRecentChats, membersOf, liveEntity, sceneLive, captureSnapshot, dungeonsPicture,
} from './suite.js';

export const closeBtns = (extra = '') => `<div class="hub-close">${extra}<button type="button" class="hub-btn hub-sq" data-act="close" aria-label="${esc(t('close'))}" title="${esc(t('close'))}">${ico(I.x, 22)}</button></div>`;

export function isMobileViewport() {
    return window.innerWidth <= 760 || (window.innerWidth <= 900 && window.innerHeight > window.innerWidth);
}

export function fit() {
    if (!rt.stageEl || !rt.isOpen) return;
    const mob = isMobileViewport();
    rt.isMobile = mob;
    if (rt.hubEl) rt.hubEl.classList.toggle('mobile', mob);
    if (mob) {
        rt.stageEl.style.transform = '';
        parallax(0, 0);
        return;
    }
    const k = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
    rt.stageEl.style.transform = `translate(-50%, -50%) scale(${k.toFixed(4)})`;
}

function scheduleFit() {
    if (!rt.isOpen || rt.fitRaf) return;
    rt.fitRaf = requestAnimationFrame(() => { rt.fitRaf = 0; fit(); });
}

export function preloadCss() {
    if (rt.cssText) return Promise.resolve(rt.cssText);
    if (rt.cssPromise) return rt.cssPromise;
    rt.cssPromise = fetch(BASE + 'hub.css', { cache: 'no-cache' })
        .then(r => (r.ok ? r.text() : ''))
        .catch(() => '')
        .then(txt => { rt.cssText = txt; rt.cssPromise = null; return txt; });
    return rt.cssPromise;
}

export async function ensureHost() {
    if (rt.host) return;
    if (rt.hostPromise) return rt.hostPromise;
    rt.hostPromise = (async () => {
        if (!rt.cssText) await preloadCss();
        rt.host = document.createElement('div');
        rt.host.id = 'rpg-hub-host';
        document.body.appendChild(rt.host);
        rt.root = rt.host.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = rt.cssText;
        rt.root.appendChild(style);
        rt.hubEl = document.createElement('div');
        rt.hubEl.className = 'hub';
        rt.hubEl.setAttribute('role', 'dialog');
        rt.hubEl.setAttribute('aria-modal', 'true');
        rt.hubEl.setAttribute('aria-label', 'Tavern Suite Menu');
        rt.hubEl.tabIndex = -1;
        rt.hubEl.innerHTML = `
            <div class="hub-backdrop"><div class="hub-bgart">${BG_ART}</div><img class="hub-bgimg" alt="" draggable="false"></div>
            <div class="hub-shade"></div>
            <div class="hub-fog"></div><div class="hub-fog2"></div>
            ${FALLING}
            <div class="hub-stage"><div class="hub-screen-slot"></div><div class="hub-panel-slot"></div></div>`;
        rt.root.appendChild(rt.hubEl);
        rt.stageEl = rt.hubEl.querySelector('.hub-stage');
        rt.screenSlot = rt.hubEl.querySelector('.hub-screen-slot');
        rt.panelSlot = rt.hubEl.querySelector('.hub-panel-slot');
        rt.backEl = rt.hubEl.querySelector('.hub-backdrop');
        rt.hubEl.addEventListener('click', e => hooks.onClick && hooks.onClick(e));
        rt.hubEl.addEventListener('input', e => hooks.onInput && hooks.onInput(e));
        rt.hubEl.addEventListener('change', e => hooks.onChange && hooks.onChange(e));
        rt.hubEl.addEventListener('keydown', e => hooks.onKeydownInHub && hooks.onKeydownInHub(e));
        rt.hubEl.addEventListener('mousemove', onMove);
        rt.hubEl.addEventListener('mouseleave', () => parallax(0, 0));
        rt.hubEl.addEventListener('scroll', () => {
            if (rt.hubEl.scrollTop || rt.hubEl.scrollLeft) { rt.hubEl.scrollTop = 0; rt.hubEl.scrollLeft = 0; }
        });
        rt.stageEl.addEventListener('scroll', () => {
            if (!rt.isMobile && (rt.stageEl.scrollTop || rt.stageEl.scrollLeft)) { rt.stageEl.scrollTop = 0; rt.stageEl.scrollLeft = 0; }
        });
        window.addEventListener('resize', scheduleFit);
    })();
    try { await rt.hostPromise; } finally { rt.hostPromise = null; }
}

export function onMove(e) {
    if (rt.isMobile || rt.settings.motion === 'calm' || view.screen !== 'main') return;
    rt.pX = e.clientX / window.innerWidth - 0.5;
    rt.pY = e.clientY / window.innerHeight - 0.5;
    if (rt.pRaf) return;
    rt.pRaf = requestAnimationFrame(() => { rt.pRaf = 0; parallax(rt.pX, rt.pY); });
}

export function parallax(x, y) {
    if (rt.backEl) rt.backEl.style.transform = `translate(${(x * -18).toFixed(1)}px, ${(y * -10).toFixed(1)}px)`;
    const a = rt.actorEl && rt.actorEl.isConnected ? rt.actorEl : null;
    if (a) a.style.transform = `translate(${(x * 14).toFixed(1)}px, ${(y * 6).toFixed(1)}px)`;
}

export function setBackground(url) {
    const im = rt.hubEl && rt.hubEl.querySelector('.hub-bgimg');
    if (!im) return;
    if (!url) { im.classList.remove('on'); im.removeAttribute('src'); return; }
    if (im.getAttribute('src') === url) { im.classList.add('on'); return; }
    im.classList.remove('on');
    im.onload = () => { if (im.getAttribute('src') === url) im.classList.add('on'); };
    im.onerror = () => { if (im.getAttribute('src') === url) im.classList.remove('on'); };
    im.src = url;
}

export async function openHub(screen) {
    if (!rt.settings.enabled) return;
    await ensureHost();
    if (rt.leaveTimer) { clearTimeout(rt.leaveTimer); rt.leaveTimer = 0; rt.hubEl.classList.remove('leaving'); }
    rt.lastFocus = document.activeElement;
    clearScreenDrafts();
    view.screen = screen || 'main';
    view.panel = null;
    rt.lastPanelName = '';
    rt.lastPnKey = '';
    rt.hubEl.classList.toggle('calm', rt.settings.motion === 'calm');
    rt.hubEl.style.setProperty('--accent', rt.settings.accent);
    rt.host.classList.add('rpg-hub-open');
    document.body.classList.add('rpg-hub-lock');
    rt.isOpen = true;
    window.addEventListener('keydown', hooks.onKey, true);
    fit();
    rt.hubEl.focus({ preventScroll: true });
    sound('open');
    await refresh(true);
}

export function closeHub() {
    if (!rt.host || !rt.isOpen) return Promise.resolve();
    rt.lastScreen = '';
    rt.lastPanelName = '';
    rt.lastPnKey = '';
    rt.isOpen = false;
    window.removeEventListener('keydown', hooks.onKey, true);
    if (hooks.stopWatchers) hooks.stopWatchers();
    phoneMode(false);
    document.body.classList.remove('rpg-hub-over');
    clearScreenDrafts();
    view.panel = null;
    view.ce = null;
    view.ge = null;
    view.torn = false;
    if (rt.panelSlot) rt.panelSlot.innerHTML = '';
    if (rt.tearTimer) { clearTimeout(rt.tearTimer); rt.tearTimer = 0; }
    if (rt.pRaf) { cancelAnimationFrame(rt.pRaf); rt.pRaf = 0; }
    if (rt.fitRaf) { cancelAnimationFrame(rt.fitRaf); rt.fitRaf = 0; }
    const calm = rt.settings.motion === 'calm' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    return new Promise(resolve => {
        const done = () => {
            rt.leaveTimer = 0;
            rt.hubEl.classList.remove('leaving');
            rt.host.classList.remove('rpg-hub-open');
            document.body.classList.remove('rpg-hub-lock');
            try { if (rt.lastFocus && rt.lastFocus.focus) rt.lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
            resolve();
        };
        if (calm) { done(); return; }
        rt.hubEl.classList.add('leaving');
        clearTimeout(rt.leaveTimer);
        rt.leaveTimer = setTimeout(done, 380);
    });
}

export function phoneMode(on) {
    document.body.classList.toggle('rpg-hub-phone', !!on);
    if (!on) document.body.classList.remove('rpg-hub-dng');
}

function resolveModelBase(recList) {
    const ctx = getContext();
    let chatId = ctx.chatId || null;
    let ent = liveEntity();
    const live = !!(chatId && ent);
    let recMes = '', recItems = 0;
    if (!live) {
        const r = recList.find(recShown);
        if (r) { chatId = r.file_id; ent = entityOf(r); recMes = r.mes; recItems = r.items; }
        else { chatId = null; ent = null; }
    }
    const snap = chatId ? rt.settings.snaps[chatId] || null : null;
    const ms = mapStateOf(chatId), dy = diaryOf(chatId);
    let focus = ent && ent.kind === 'char' ? ent.ch : null;
    if (ent && ent.kind === 'group') {
        const mem = membersOf(ent.g);
        focus = mem.find(c => snap && (c.avatar === snap.speakerAvatar || same(c.name, snap.speaker))) || mem[0] || null;
    }
    const scene = (live ? sceneLive() : null) || (snap && snap.scene) || null;
    const here = hereRoom(ms);
    const line = (snap && snap.line) || plain(recMes);
    const lines = speechLines(line);
    const speaker = (snap && snap.speaker) || (focus && focus.name) || '';
    const npc = focus ? npcOf(dy, focus.name) : null;
    const chron = chronicleOf(ms);
    const heard = heardOf(ms);
    return {
        ctx, chatId, ent, live, snap, ms, dy, focus, scene, here, lines, speaker, npc, chron, heard,
        items: (live ? (ctx.chat || []).length : 0) || (snap && snap.items) || recItems || 0,
        rec: recList,
    };
}

function pickRoomBg(ms, here) {
    if (view.bgOverride || rt.settings.bg === 'st') return null;
    const pics = roomsOf(ms).filter(r => hasPicture(r.sub));
    let pick = rt.settings.bg === 'scene' && here && hasPicture(here.sub) ? here : null;
    if (!pick && pics.length) pick = pics[Math.floor(Math.random() * pics.length)];
    return pick;
}

function syncRoomBgUrl(sub) {
    if (!sub) return '';
    if (typeof sub.image === 'string' && sub.image) {
        if (sub.image.startsWith('idb:')) return rt.idbCache.get(sub.image.slice(4)) || '';
        return sub.image;
    }
    if (typeof sub.bgFile === 'string' && sub.bgFile) return 'backgrounds/' + encodeURIComponent(sub.bgFile);
    return '';
}

function buildModelSync() {
    const rec = rt.recentCache.list.length ? rt.recentCache.list : fallbackRecentChats();
    const base = resolveModelBase(rec);
    if (base.live) captureSnapshot();
    const cachedSprites = base.focus ? spriteCacheFor(base.focus) : [];
    const sprites = cachedSprites || [];
    const sprite = pickSprite(sprites);
    const bgPick = pickRoomBg(base.ms, base.here);
    let bg = null;
    if (view.bgOverride) bg = view.bgOverride;
    else if (bgPick) {
        const direct = syncRoomBgUrl(bgPick.sub);
        if (direct) bg = { url: direct, name: bgPick.room };
    }
    if (!bg) { const u = chatBackground(); if (u) bg = { url: u, name: '' }; }
    const model = {
        chatId: base.chatId, ent: base.ent, live: base.live, snap: base.snap,
        ms: base.ms, dy: base.dy, focus: base.focus, scene: base.scene, here: base.here,
        lines: base.lines, speaker: base.speaker, sprite, sprites, bg, npc: base.npc,
        chron: base.chron, heard: base.heard, items: base.items, rec: base.rec,
    };
    return { model, bgPick, needSprites: !!(base.focus && cachedSprites === null) };
}

function updateBgNoteInPlace(name) {
    if (!rt.screenSlot || view.screen !== 'main') return;
    let note = rt.screenSlot.querySelector('.hub-bgnote');
    if (!name) { if (note) note.remove(); return; }
    const txt = t('bg_from', { name });
    if (note) { note.textContent = txt; return; }
    const screenEl = rt.screenSlot.querySelector('.hub-screen');
    if (screenEl) {
        note = document.createElement('div');
        note.className = 'hub-bgnote hub-ell';
        note.textContent = txt;
        screenEl.appendChild(note);
    }
}

async function hydrateModel(my, m, bgPick, needSprites) {
    const needRecent = !m.live || Date.now() - rt.recentCache.at >= 60000;
    const needBg = !view.bgOverride && rt.settings.bg !== 'st' && !!bgPick && !syncRoomBgUrl(bgPick.sub);
    const [recRes, spRes, bgRes] = await Promise.allSettled([
        needRecent ? recentChats(!m.live) : Promise.resolve(null),
        needSprites ? spritesOf(m.focus) : Promise.resolve(null),
        needBg ? roomPicture(bgPick.sub) : Promise.resolve(null),
    ]);
    if (my !== rt.building || !rt.isOpen || rt.model !== m) return;

    const newRec = recRes.status === 'fulfilled' && Array.isArray(recRes.value) ? recRes.value : null;
    if (newRec) {
        m.rec = newRec;
        if (!m.live) {
            const top = newRec.find(recShown);
            const nextChat = top ? top.file_id : null;
            if (nextChat !== m.chatId) {
                const nextModel = await buildModel();
                if (my !== rt.building || !rt.isOpen) return;
                rt.model = nextModel;
                if (nextModel.sprites && nextModel.sprites.length) preloadSprites(nextModel.sprites);
                if (view.screen === 'main' && !view.panel) render();
                else if (view.panel === 'recent') render({ panelOnly: true });
                return;
            }
        } else if (view.panel === 'recent') {
            render({ panelOnly: true });
        }
    }

    if (spRes.status === 'fulfilled' && Array.isArray(spRes.value)) {
        m.sprites = spRes.value;
        if (spRes.value.length) {
            preloadSprites(spRes.value);
            if (!m.sprite) {
                m.sprite = pickSprite(spRes.value);
                if (view.screen === 'main' && !view.panel) render();
            }
        }
    } else if (m.sprites && m.sprites.length) {
        preloadSprites(m.sprites);
    }

    if (bgRes.status === 'fulfilled' && bgRes.value) {
        m.bg = { url: bgRes.value, name: bgPick.room };
        if (view.screen !== 'dossier') {
            setBackground(bgRes.value);
            updateBgNoteInPlace(bgPick.room);
        }
    }
}

export async function refresh(rebuild) {
    if (!rt.isOpen) return;
    if (rebuild || !rt.model) {
        const my = ++rt.building;
        const { model, bgPick, needSprites } = buildModelSync();
        rt.model = model;
        render();
        hydrateModel(my, model, bgPick, needSprites);
        return;
    }
    render();
}

export async function buildModel() {
    const rec = await recentChats(true);
    const base = resolveModelBase(rec);
    if (base.live) captureSnapshot();
    const sprites = base.focus ? await spritesOf(base.focus) : [];
    const sprite = pickSprite(sprites);
    let bg = null;
    if (view.bgOverride) bg = view.bgOverride;
    else {
        const bgPick = pickRoomBg(base.ms, base.here);
        if (bgPick) { const u = await roomPicture(bgPick.sub); if (u) bg = { url: u, name: bgPick.room }; }
    }
    if (!bg) { const u = chatBackground(); if (u) bg = { url: u, name: '' }; }
    return {
        chatId: base.chatId, ent: base.ent, live: base.live, snap: base.snap,
        ms: base.ms, dy: base.dy, focus: base.focus, scene: base.scene, here: base.here,
        lines: base.lines, speaker: base.speaker, sprite, sprites, bg, npc: base.npc,
        chron: base.chron, heard: base.heard, items: base.items, rec: base.rec,
    };
}

function grabScroll() {
    const out = [];
    try {
        if (rt.isMobile && rt.stageEl.scrollTop > 0) out.push({ stage: true, top: rt.stageEl.scrollTop });
        SCROLL_AREAS.forEach(sel => rt.stageEl.querySelectorAll(sel).forEach((el, i) => { if (el.scrollTop > 0) out.push({ sel, i, top: el.scrollTop }); }));
    } catch (e) { /* never break a redraw */ }
    return out;
}

function restoreScroll(saved) {
    if (!saved.length) return;
    try {
        saved.forEach(x => {
            if (x.stage) { rt.stageEl.scrollTop = x.top; return; }
            const el = rt.stageEl.querySelectorAll(x.sel)[x.i];
            if (el) el.scrollTop = x.top;
        });
    } catch (e) { /* ignore */ }
}

const overlayKey = () => [view.pop || '', view.hopen || '', view.pzoom ?? '', (view.ce && view.ce.open) || '', (view.yedit && view.yedit.open) || ''].join('|');

export function render(opts) {
    if (!rt.stageEl || !rt.screenSlot || !rt.panelSlot) return;
    const panelOnly = !!(opts && opts.panelOnly && rt.screenSlot.firstElementChild);
    if (panelOnly) {
        if (!view.panel) {
            rt.panelSlot.innerHTML = '';
            rt.lastPanelName = '';
            rt.lastPnKey = '';
            rt.lastOverlay = overlayKey();
            return;
        }
        rt.lastOverlay = overlayKey();
        if (view.panel === rt.lastPanelName && hooks.patchPanel) {
            const patched = hooks.patchPanel(rt.panelSlot);
            if (patched) {
                if (patched.pageChanged && view.panel === 'rooms' && hooks.hydrateRooms) hooks.hydrateRooms();
                if (view.panel === 'heard' && view.hopen && hooks.fitReader) hooks.fitReader();
                return;
            }
        }
        rt.panelSlot.innerHTML = hooks.renderPanel ? hooks.renderPanel() : '';
        if (view.panel === 'rooms' && hooks.hydrateRooms) hooks.hydrateRooms();
        if (view.panel === 'heard' && view.hopen && hooks.fitReader) hooks.fitReader();
        return;
    }

    rt.hubEl.style.setProperty('--accent', rt.settings.accent);
    const html = hooks.renderScreen ? hooks.renderScreen(view.screen) : '';
    const enter = view.screen !== rt.lastScreen;
    rt.lastScreen = view.screen;
    const ov = overlayKey();
    const sameOv = ov === rt.lastOverlay;
    rt.lastOverlay = ov;
    const scroll = enter || !sameOv ? [] : grabScroll();
    rt.stageEl.classList.toggle('quiet', !enter);
    rt.stageEl.classList.toggle('quiet-ov', sameOv);
    rt.screenSlot.innerHTML = `<div class="hub-screen${enter ? ' enter' : ''}">${html}</div>`;
    if (!view.panel) {
        if (rt.panelSlot.firstChild) rt.panelSlot.innerHTML = '';
        rt.lastPanelName = '';
        rt.lastPnKey = '';
    } else if (view.panel === rt.lastPanelName && hooks.patchPanel && hooks.patchPanel(rt.panelSlot)) {
        if (view.panel === 'rooms' && hooks.hydrateRooms) hooks.hydrateRooms();
        if (view.panel === 'heard' && view.hopen && hooks.fitReader) hooks.fitReader();
    } else {
        rt.panelSlot.innerHTML = hooks.renderPanel ? hooks.renderPanel() : '';
        if (view.panel === 'rooms' && hooks.hydrateRooms) hooks.hydrateRooms();
        if (view.panel === 'heard' && view.hopen && hooks.fitReader) hooks.fitReader();
    }
    if (view.screen !== 'dossier' && rt.model) setBackground(rt.model.bg ? rt.model.bg.url : '');
    if (view.screen === 'map' && hooks.hydrateMapRoom) hooks.hydrateMapRoom();
    const art = view.screen === 'main' && rt.screenSlot.querySelector('img[data-dng-art]');
    if (art) dungeonsPicture(art.getAttribute('data-dng-art')).then(u => { if (u && art.isConnected) { art.src = u; art.classList.add('on'); } });
    rt.hubEl.scrollTop = 0; rt.hubEl.scrollLeft = 0;
    if (enter || !rt.isMobile) { rt.stageEl.scrollTop = 0; rt.stageEl.scrollLeft = 0; }
    restoreScroll(scroll);
    rt.actorEl = view.screen === 'main' ? rt.screenSlot.querySelector('.hub-actor') : null;
    if (rt.actorEl && (rt.pX || rt.pY) && !rt.isMobile && rt.settings.motion !== 'calm') {
        rt.actorEl.style.transform = `translate(${(rt.pX * 14).toFixed(1)}px, ${(rt.pY * 6).toFixed(1)}px)`;
    }
    if (!rt.root.activeElement) rt.hubEl.focus({ preventScroll: true });
}

export function toast(text) {
    if (!rt.stageEl) return;
    const old = rt.stageEl.querySelector('.hub-toast');
    if (old) old.remove();
    const d = document.createElement('div');
    d.className = 'hub-toast';
    d.setAttribute('role', 'status');
    d.textContent = text;
    rt.stageEl.appendChild(d);
    setTimeout(() => d.remove(), 2600);
}
