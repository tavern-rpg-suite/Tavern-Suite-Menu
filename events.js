import { getContext } from '../../../extensions.js';
import { saveSettingsDebounced } from '../../../../script.js';
import { user_avatar, setUserAvatar } from '../../../personas.js';
import { tags as stTags, tag_map as stTagMap, addTagsToEntity, removeTagFromEntity } from '../../../tags.js';
import { world_names } from '../../../world-info.js';
import { CE_TEXT, DEPTH_ROLES, PERSONA_POS, TAG_COLORS } from './constants.js';
import {
    rt, view, t, save, safeUrl, safeColor, sound, soundFor, waitFor, focusFirst,
    entityKey, entityOf, entityByKey, recShown, clearScreenDrafts,
} from './state.js';
import {
    isOff, roomsOf, hasPicture, roomPicture, pickSprite, openEntity, ensureChat,
    markSeen, markHeardOpen,
} from './suite.js';
import { tagNew, tagDelete } from './tags.js';
import { setBackground, closeHub, phoneMode, refresh, render, toast, clearToast, isCalm } from './host.js';
import { patchDeckSelection, patchDeckPop, patchDeckCards } from './views/deck.js';
import { openDossier, leaveDossier, leaveGroup } from './views/dossier.js';
import { openGroupEditor, leaveParty, saveGroupEditor, deleteFromEditor } from './views/party.js';
import { CE_SLIP_FILLED, openCharEdit, leaveCharEdit, saveCharEdit, deleteCharEdit } from './views/char-edit.js';
import { personaList, personaEditFrom, ensureYEdit, yDirty, savePersona, deletePersonaHere } from './views/you.js';

export function stopWatchers() {
    if (rt.dngWatch) { rt.dngWatch.disconnect(); rt.dngWatch = null; }
    if (rt.overWatch) { rt.overWatch.disconnect(); rt.overWatch = null; }
    if (rt.phoneWatch) { rt.phoneWatch.disconnect(); rt.phoneWatch = null; }
}

/* One "opening…" at a time: the busy card is always cleared when the action settles, never left hanging. */
function beginOpen(label) {
    if (!rt.isOpen || view.opening) return false;
    view.opening = true;
    if (rt.stageEl) rt.stageEl.classList.add('is-opening');
    if (rt.screenSlot) rt.screenSlot.querySelectorAll('[data-act="continue"], [data-act="start"], [data-act="open-recent"], [data-act="phone"], [data-act="dungeons"], [data-act="diary"], [data-act="map"], [data-act="codex"]').forEach(b => b.setAttribute('aria-busy', 'true'));
    if (label) toast(label);
    return true;
}

function endOpen() {
    view.opening = false;
    if (rt.stageEl) rt.stageEl.classList.remove('is-opening');
    if (rt.screenSlot) rt.screenSlot.querySelectorAll('[aria-busy="true"]').forEach(b => b.removeAttribute('aria-busy'));
    if (rt.toastBusy) clearToast();
}

async function openFlow(label, fn) {
    if (!beginOpen(label)) return;
    try {
        await fn();
    } catch (e) {
        console.warn('[Tavern Suite Menu] open', e);
        toast(t('open_failed'));
    } finally {
        endOpen();
    }
}

function isElOpen(el) {
    if (!el) return false;
    if (el.classList.contains('visible') || el.classList.contains('open')) return true;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
}

function watchPhoneClose() {
    if (rt.phoneWatch) { rt.phoneWatch.disconnect(); rt.phoneWatch = null; }
    const targets = ['rph-layer', 'rph-roster', 'rph-diary-panel'].map(id => document.getElementById(id)).filter(Boolean);
    if (!targets.length) return;
    let checkTimer = 0;
    const check = () => {
        clearTimeout(checkTimer);
        checkTimer = setTimeout(() => {
            if (!document.body.classList.contains('rpg-hub-phone')) {
                if (rt.phoneWatch) { rt.phoneWatch.disconnect(); rt.phoneWatch = null; }
                return;
            }
            const anyOpen = targets.some(isElOpen);
            if (!anyOpen) {
                phoneMode(false);
                if (rt.phoneWatch) { rt.phoneWatch.disconnect(); rt.phoneWatch = null; }
                if (rt.isOpen) refresh(true);
            }
        }, 120);
    };
    rt.phoneWatch = new MutationObserver(check);
    targets.forEach(el => rt.phoneWatch.observe(el, { attributes: true, attributeFilter: ['class', 'style'] }));
}

export async function openPhoneHere() {
    const m = rt.model;
    if (!m || !m.chatId) return;
    if (document.body.classList.contains('rpg-hub-phone')) {
        const r = document.getElementById('rph-roster');
        if (r) r.classList.remove('visible');
        phoneMode(false);
        if (rt.phoneWatch) { rt.phoneWatch.disconnect(); rt.phoneWatch = null; }
        return;
    }
    if (view.opening) return;
    await openFlow(getContext().chatId !== m.chatId ? t('opening') : '', async () => {
        const ok = await ensureChat(m.chatId, m.ent);
        if (!ok) { toast(t('open_failed')); return; }
        const btn = await waitFor(() => { const e = document.getElementById('rph-btn'); return e && e.offsetParent !== null ? e : null; }, 2500);
        if (!btn) { toast(t('module_off', { name: 'RPG Phone' })); return; }
        phoneMode(true);
        btn.click();
        watchPhoneClose();
        sound('open');
    });
}

export async function openDungeonsHere() {
    const m = rt.model;
    if (!m || !m.chatId) return;
    const br = () => window.RPG && window.RPG.dungeons;
    if (!br() || typeof br().open !== 'function') { toast(t('not_installed', { name: 'RPG Dungeons' })); return; }
    await openFlow(getContext().chatId !== m.chatId ? t('opening') : '', async () => {
        const ok = await ensureChat(m.chatId, m.ent);
        if (!ok) { toast(t('open_failed')); return; }
        if (isOff('rpg_dungeons')) { toast(t('module_off', { name: 'RPG Dungeons' })); return; }
        document.body.classList.add('rpg-hub-dng');
        try { br().open(); } catch (e) { document.body.classList.remove('rpg-hub-dng'); toast(t('open_failed')); return; }
        const modal = document.getElementById('rdg-modal');
        if (!modal || !modal.classList.contains('rdg-open')) { document.body.classList.remove('rpg-hub-dng'); toast(t('module_off', { name: 'RPG Dungeons' })); return; }
        if (rt.dngWatch) rt.dngWatch.disconnect();
        rt.dngWatch = new MutationObserver(() => {
            if (modal.classList.contains('rdg-open')) return;
            document.body.classList.remove('rpg-hub-dng');
            rt.dngWatch.disconnect(); rt.dngWatch = null;
            if (rt.isOpen) refresh(true);
        });
        rt.dngWatch.observe(modal, { attributes: true, attributeFilter: ['class'] });
    });
}

export async function openOverHub(kind) {
    const m = rt.model;
    if (!m || !m.chatId) return;
    const label = kind === 'map' ? 'RPG Map' : kind === 'codex' ? 'RPG Codex' : 'RPG Diary';
    const modalId = kind === 'map' ? 'rpg-map-modal' : kind === 'codex' ? 'codex-modal' : 'rpg-diary-modal';
    const extKey = kind === 'map' ? 'rpg_map_engine' : kind === 'codex' ? 'rpg_codex' : 'rpg_diary';
    await openFlow(getContext().chatId !== m.chatId ? t('opening') : '', async () => {
        const ok = await ensureChat(m.chatId, m.ent);
        if (!ok) { toast(t('open_failed')); return; }
        document.body.classList.add('rpg-hub-over');
        let opened = false;
        try {
            if (kind === 'diary') {
                const D = window.RPG && window.RPG.diary;
                opened = !!(D && typeof D.open === 'function' && D.open({ big: true }));
            } else if (kind === 'codex') {
                const btn = await waitFor(() => document.getElementById('codex-btn'), 2500);
                const mm = document.getElementById(modalId);
                if (btn && !(mm && mm.classList.contains('visible'))) btn.click();
                await new Promise(r => setTimeout(r, 120));
                const mm2 = document.getElementById(modalId);
                opened = !!(mm2 && mm2.classList.contains('visible'));
            } else {
                const btn = await waitFor(() => document.getElementById('rpg-map-btn'), 2500);
                if (btn) { const mm = document.getElementById(modalId); if (!(mm && mm.classList.contains('visible'))) btn.click(); }
                await new Promise(r => setTimeout(r, 120));
                const mm = document.getElementById(modalId);
                opened = !!(mm && mm.classList.contains('visible'));
            }
        } catch (e) { console.warn('[Tavern Suite Menu] open over the menu', e); opened = false; }
        const modal = document.getElementById(modalId);
        if (!opened || !modal) { document.body.classList.remove('rpg-hub-over'); toast(isOff(extKey) ? t('module_off', { name: label }) : t('not_installed', { name: label })); return; }
        if (rt.overWatch) rt.overWatch.disconnect();
        rt.overWatch = new MutationObserver(() => {
            if (modal.classList.contains('visible')) return;
            document.body.classList.remove('rpg-hub-over');
            rt.overWatch.disconnect(); rt.overWatch = null;
            if (rt.isOpen) refresh(true);
        });
        rt.overWatch.observe(modal, { attributes: true, attributeFilter: ['class'] });
    });
}

function continueChat() {
    const m = rt.model;
    if (!m?.chatId) return;
    return openFlow(getContext().chatId !== m.chatId ? t('opening') : '', async () => {
        if (!(await ensureChat(m.chatId, m.ent))) { toast(t('open_failed')); return; }
        if (!rt.isOpen) return;
        const ticket = rt.screenSlot.querySelector('.hub-ticket');
        if (ticket && !isCalm()) {
            clearToast();
            ticket.classList.add('tearing');
            await new Promise(resolve => setTimeout(resolve, 620));
        }
        await closeHub();
    });
}

export function openStDrawer(sel) {
    const d = document.querySelector(sel);
    if (!d) return null;
    const icon = d.querySelector('.drawer-icon');
    if (icon && icon.classList.contains('closedIcon')) { const tg = d.querySelector('.drawer-toggle'); if (tg) tg.click(); }
    return d;
}

function swapSprite(spriteBox, nextUrl) {
    const cur = spriteBox && spriteBox.querySelector('img.sp-cur');
    if (!cur || !nextUrl || cur.getAttribute('src') === nextUrl || cur.src === nextUrl) return;
    const calm = rt.settings.motion === 'calm' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (calm) { cur.src = nextUrl; return; }
    const seq = ++rt.spriteSeq;
    const loader = new Image();
    loader.src = nextUrl;
    const apply = () => {
        if (seq !== rt.spriteSeq || !cur.isConnected) return;
        cur.classList.add('sp-dim');
        setTimeout(() => {
            if (seq !== rt.spriteSeq || !cur.isConnected) return;
            cur.src = nextUrl;
            requestAnimationFrame(() => {
                if (seq === rt.spriteSeq && cur.isConnected) cur.classList.remove('sp-dim');
            });
        }, 110);
    };
    if (typeof loader.decode === 'function') loader.decode().then(apply, apply);
    else apply();
}

function clearNewGem(kind) {
    if (!rt.screenSlot) return;
    const sel = kind === 'chronicle' ? '.hub-chron' : '.hub-medal[data-act="heard"]';
    const tile = rt.screenSlot.querySelector(sel);
    if (!tile) return;
    tile.classList.remove('hot');
    const gem = tile.querySelector('.gem');
    if (gem) gem.remove();
}

export function onClick(e) {
    const el = e.target.closest('[data-act]');
    const inPop = !!e.target.closest('.hub-pop');
    if (!el || !rt.hubEl.contains(el)) {
        if (view.pop && !inPop) {
            view.pop = null; view.tagEdit = null;
            if (view.screen !== 'deck' || !patchDeckPop()) render();
        }
        return;
    }
    const act = el.getAttribute('data-act');
    if (act === 'panel-close' && e.target.closest('[data-stop]') && !e.target.closest('.x')) return;
    if ((act === 'h-close' || act === 'p-zoom' || act === 'ce-close' || act === 'y-close') && e.target.closest('[data-stop2]') && !e.target.closest('.x, .fs-done')) return;
    if (el.disabled || view.opening) return;
    const snd = soundFor(act);
    if (snd) sound(snd);
    let closedPop = false;
    if (view.pop && act !== 'pop' && act !== 'tag-pick' && act !== 'showcase' && !inPop) {
        view.pop = null; view.tagEdit = null; closedPop = true;
    }
    switch (act) {
        case 'close': closeHub(); break;
        case 'home':
            clearScreenDrafts(); view.ce = null; view.ge = null;
            view.screen = 'main'; view.panel = null;
            refresh(true);
            break;
        case 'talk': {
            const m = rt.model;
            if (!m) break;
            if (m.lines.length > 1) view.line = (view.line + 1) % m.lines.length;
            if (m.sprites && m.sprites.length > 1) m.sprite = pickSprite(m.sprites, m.sprite);
            const say = rt.stageEl.querySelector('.hub-bubble .say'), more = rt.stageEl.querySelector('.hub-bubble .more');
            const spriteBox = rt.stageEl.querySelector('.hub-sprite');
            if (say && m.lines.length) {
                say.textContent = m.lines[view.line % m.lines.length];
                if (more) more.textContent = `${(view.line % m.lines.length) + 1} / ${m.lines.length}`;
                const b = say.closest('.hub-bubble');
                b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
            }
            if (spriteBox && m.sprite) swapSprite(spriteBox, m.sprite);
            if ((!say && !spriteBox) || closedPop) render();
            break;
        }
        case 'continue': {
            if (!rt.model?.chatId || view.opening) break;
            continueChat();
            break;
        }
        case 'diary': {
            const D = window.RPG && window.RPG.diary;
            if (D && typeof D.open === 'function' && rt.model && rt.model.chatId) { openOverHub('diary'); break; }
            view.dtab = 'entries'; view.dpage = 0; view.screen = 'diary'; render(); break;
        }
        case 'map': view.mmap = null; view.mroom = null; view.screen = 'map'; render(); break;
        case 'diary-ext': openOverHub('diary'); break;
        case 'map-ext': openOverHub('map'); break;
        case 'd-tab': view.dtab = el.getAttribute('data-tab'); view.dpage = 0; render(); break;
        case 'd-page': { const d = Number(el.getAttribute('data-dir')) || 0; view.dpage += d; view.dturn = d; render(); break; }
        case 'm-map': view.mmap = Number(el.getAttribute('data-i')) || 0; view.mroom = null; render(); break;
        case 'm-room': view.mroom = Number(el.getAttribute('data-i')) || 0; render(); break;
        case 'y-page': view.ypage += Number(el.getAttribute('data-dir')) || 0; render(); break;
        case 'y-pick': { const f = el.getAttribute('data-file'); if (yDirty(view.yedit) && f !== (view.yedit && view.yedit.id)) { toast(t('fs_unsaved')); break; } view.yview = f; view.yedit = null; render(); break; }
        case 'persona-st': closeHub().then(() => openStDrawer('#persona-management-button')); break;
        case 'y-open': { const ed = ensureYEdit(); ed.open = el.getAttribute('data-slip'); ed.wasFilled = ed.open === 'about' ? !!ed.desc.trim() : ed.open === 'lore' ? !!ed.lore : true; render(); focusFirst('.fs-open textarea'); break; }
        case 'y-close': if (view.yedit) { const ed = view.yedit; const k = ed.open; ed.open = null; ed.just = k && !ed.wasFilled && ((k === 'about' && ed.desc.trim()) || (k === 'lore' && ed.lore)) ? k : null; render(); if (ed.just) { sound('seal'); setTimeout(() => { ed.just = null; }, 900); } } break;
        case 'y-new': if (yDirty(view.yedit)) { toast(t('fs_unsaved')); break; } view.yedit = personaEditFrom(null, '', {}); render(); focusFirst('input[data-act="y-name"]'); break;
        case 'y-def': { const ed = ensureYEdit(); ed.def = !ed.def; render(); break; }
        case 'y-pos': if (view.yedit) { const v = Number(el.getAttribute('data-v')); if (PERSONA_POS.some(x => x[0] === v)) { view.yedit.pos = v; render(); } } break;
        case 'y-role': if (view.yedit) { const v = Number(el.getAttribute('data-v')); if ([0, 1, 2].includes(v)) { view.yedit.role = v; render(); } } break;
        case 'y-depth': if (view.yedit) { view.yedit.depth = Math.max(0, Math.min(999, view.yedit.depth + (Number(el.getAttribute('data-d')) || 0))); const b = rt.stageEl.querySelector('[data-n="ydepth"]'); if (b) b.textContent = view.yedit.depth; } break;
        case 'y-lore-set': if (view.yedit) { const v = el.getAttribute('data-v') || ''; if (!v || (world_names || []).includes(v)) view.yedit.lore = v; render(); } break;
        case 'y-cancel': view.yedit = null; render(); break;
        case 'y-save': savePersona(); break;
        case 'y-del': ensureYEdit(); deletePersonaHere(); break;
        case 'y-pic': { const f = rt.stageEl.querySelector('input[data-act="y-file"]'); if (f) f.click(); break; }
        case 'y-become': {
            const f = view.yview;
            if (!f || f === user_avatar) break;
            setUserAvatar(f, { toastPersonaNameChange: false }).then(() => { render(); toast(t('you_switched', { name: (personaList().find(x => x.file === f) || {}).name || f })); }).catch(err => { console.error('[Tavern Suite Menu] persona', err); toast(t('save_failed')); });
            break;
        }
        case 'hide': {
            const k = el.getAttribute('data-key');
            if (!k) break;
            const i = rt.settings.hidden.indexOf(k);
            if (i >= 0) { rt.settings.hidden.splice(i, 1); toast(t('unhidden')); }
            else { rt.settings.hidden.push(k); toast(t('hidden_now')); }
            save(); view.pop = null;
            if (view.deck.tab === 'hidden' && !rt.settings.hidden.length) view.deck.tab = 'all';
            if (view.screen !== 'deck' || !patchDeckCards()) render();
            break;
        }
        case 'showcase': {
            const id = el.getAttribute('data-tag');
            const i = rt.settings.showcase.indexOf(id);
            if (i >= 0) rt.settings.showcase.splice(i, 1); else rt.settings.showcase.push(id);
            save(); view.deck.page = 0;
            if (view.screen !== 'deck' || !patchDeckCards()) render();
            break;
        }
        case 'showcase-clear': rt.settings.showcase = []; save(); view.deck.page = 0; if (view.screen !== 'deck' || !patchDeckCards()) render(); break;
        case 'tag-assign': {
            const ent = view.deckEnt, id = el.getAttribute('data-tag');
            const tg = stTags.find(x => x.id === id);
            if (!ent || !tg) break;
            const key = entityKey(ent);
            if ((stTagMap[key] || []).includes(id)) removeTagFromEntity(tg, key); else addTagsToEntity(tg, key);
            if (view.screen !== 'deck' || !patchDeckPop()) render();
            break;
        }
        case 'tag-new': {
            const inp = rt.stageEl.querySelector('input[data-act="tag-new-name"]');
            const tg = tagNew(inp ? inp.value : '');
            if (!tg) { toast(t('tag_need_name')); break; }
            if (!el.getAttribute('data-only') && view.deckEnt) addTagsToEntity(tg, entityKey(view.deckEnt));
            if (view.screen !== 'deck' || !patchDeckPop()) render();
            break;
        }
        case 'tag-edit': { const tg = stTags.find(x => x.id === el.getAttribute('data-tag')); if (tg) { view.tagEdit = { id: tg.id, name: String(tg.name || ''), color: safeColor(tg.color), del: false }; if (view.screen !== 'deck' || !patchDeckPop()) render(); } break; }
        case 'tag-edit-cancel': view.tagEdit = null; if (view.screen !== 'deck' || !patchDeckPop()) render(); break;
        case 'tag-color': if (view.tagEdit) { const c = el.getAttribute('data-c'); view.tagEdit.color = TAG_COLORS.includes(c) ? c : ''; if (view.screen !== 'deck' || !patchDeckPop()) render(); } break;
        case 'tag-save': {
            const te = view.tagEdit, tg = te && stTags.find(x => x.id === te.id);
            if (!tg) break;
            const nm = String(te.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
            if (!nm) { toast(t('tag_need_name')); break; }
            tg.name = nm; tg.color = te.color || '';
            saveSettingsDebounced();
            view.tagEdit = null; render();
            break;
        }
        case 'tag-del': {
            const te = view.tagEdit;
            if (!te) break;
            if (!te.del) { te.del = true; render(); break; }
            tagDelete(te.id);
            rt.settings.showcase = rt.settings.showcase.filter(x => x !== te.id); save();
            if (view.deck.tag === te.id) view.deck.tag = '';
            view.tagEdit = null; render();
            break;
        }
        case 'ds-bg': {
            const pics = view.dpics || [];
            if (!pics.length) break;
            const r = pics[Math.floor(Math.random() * pics.length)];
            roomPicture(r.sub).then(u => { if (u && rt.isOpen && view.screen === 'dossier') setBackground(u); });
            if (closedPop) render();
            break;
        }
        case 'phone': openPhoneHere(); break;
        case 'codex': {
            if (document.getElementById('codex-modal') && rt.model && rt.model.chatId) { openOverHub('codex'); break; }
            closeHub().then(() => { const m = document.getElementById('codex-modal'); if (m && !m.classList.contains('visible')) document.getElementById('codex-btn')?.click(); });
            break;
        }
        case 'dungeons': openDungeonsHere(); break;
        case 'settings': closeHub().then(() => {
            const d = openStDrawer('#extensions-settings-button');
            const box = document.getElementById('rpg-hub-settings');
            if (d && box) setTimeout(() => {
                const c = box.querySelector('.inline-drawer-content');
                if (c && getComputedStyle(c).display === 'none') { const tg = box.querySelector('.inline-drawer-toggle'); if (tg) tg.click(); }
                box.scrollIntoView({ block: 'start', behavior: 'smooth' });
            }, 250);
        }); break;
        case 'persona': clearScreenDrafts(); view.ypage = 0; view.screen = 'you'; render(); break;
        case 'deck': clearScreenDrafts(); view.ce = null; view.ge = null; view.screen = 'deck'; view.panel = null; render(); break;
        case 'dossier': if (rt.model && rt.model.focus) openDossier(rt.model.focus.avatar, 'main'); break;
        case 'dossier-back': leaveDossier(); break;
        case 'chronicle': case 'heard': view.panel = act; view.pp = 0; view.pzoom = null; view.hopen = null; view.htab = 'all'; markSeen(act); clearNewGem(act); render({ panelOnly: true }); break;
        case 'calendar': case 'gifts': case 'recent': case 'rooms': view.panel = act; view.pp = 0; view.pzoom = null; render({ panelOnly: true }); break;
        case 'pp': view.pp = (view.pp || 0) + (Number(el.getAttribute('data-dir')) || 0); view.pzoom = null; render({ panelOnly: true }); break;
        case 'pp-go': { const n = Number(el.getAttribute('data-n')) || 0; if (n === view.pp) break; view.pp = n; view.pzoom = null; render({ panelOnly: true }); break; }
        case 'p-zoom': { const i = Number(el.getAttribute('data-i')); view.pzoom = view.pzoom === i ? null : i; render({ panelOnly: true }); break; }
        case 'h-tab': { const nt = el.getAttribute('data-tab'); if (!nt || nt === view.htab) break; view.htab = nt; view.pp = 0; view.hopen = null; render({ panelOnly: true }); break; }
        case 'h-open': { const id = el.getAttribute('data-id'); if (id) { view.hopen = id; markHeardOpen(id); render({ panelOnly: true }); } break; }
        case 'h-close': view.hopen = null; render({ panelOnly: true }); break;
        case 'panel-close': view.panel = null; view.pzoom = null; view.hopen = null; render({ panelOnly: true }); break;
        case 'open-recent': {
            const r = ((rt.model && rt.model.rec) || []).filter(recShown).map(x => ({ r: x, e: entityOf(x) })).filter(x => x.e)[Number(el.getAttribute('data-i'))];
            if (!r) break;
            openFlow(t('opening'), async () => {
                const ok = await ensureChat(r.r.file_id, r.e);
                if (ok) closeHub(); else toast(t('open_failed'));
            });
            break;
        }
        case 'pick-room': {
            const r = roomsOf(rt.model && rt.model.ms).filter(x => hasPicture(x.sub))[Number(el.getAttribute('data-i'))];
            if (!r) break;
            roomPicture(r.sub).then(u => {
                if (!u || !rt.isOpen) return;
                view.bgOverride = { url: u, name: r.room };
                if (rt.model) rt.model.bg = view.bgOverride;
                view.panel = null; render(); toast(t('bg_set', { name: r.room }));
            });
            break;
        }
        case 'tab': {
            const nt = el.getAttribute('data-tab');
            if (!nt || nt === view.deck.tab) break;
            view.deck.tab = nt; view.deck.page = 0;
            if (!patchDeckCards()) render();
            break;
        }
        case 'page': view.deck.page += Number(el.getAttribute('data-dir')) || 0; if (!patchDeckCards()) render(); break;
        case 'goto': {
            const n = Number(el.getAttribute('data-n')) || 0;
            if (n === view.deck.page) break;
            view.deck.page = n;
            if (!patchDeckCards()) render();
            break;
        }
        case 'sel': {
            const k = el.getAttribute('data-key');
            if (!k || k === view.deck.sel) break;
            view.deck.sel = k;
            if (!patchDeckSelection()) render();
            break;
        }
        case 'start': {
            const ent = entityByKey(el.getAttribute('data-key'));
            if (!ent) break;
            openFlow(t('opening'), async () => {
                const ok = await openEntity(ent);
                if (ok) closeHub(); else toast(t('open_failed'));
            });
            break;
        }
        case 'open-dossier': {
            const k = String(el.getAttribute('data-key') || '');
            if (k.startsWith('c:')) openDossier(k.slice(2), view.screen === 'group' ? 'group' : 'deck');
            break;
        }
        case 'open-group': {
            const k = String(el.getAttribute('data-key') || '');
            if (k.startsWith('g:')) {
                view.group = k.slice(2);
                view.gsel = null;
                view.groupFrom = view.screen === 'main' ? 'main' : 'deck';
                view.screen = 'group';
                render();
            }
            break;
        }
        case 'group-back': leaveGroup(); break;
        case 'gsel': view.gsel = el.getAttribute('data-av'); render(); break;
        case 'new-group': openGroupEditor(null); break;
        case 'edit-group': openGroupEditor(view.group); break;
        case 'ge-toggle': {
            if (!view.ge) break;
            const av = el.getAttribute('data-av');
            const i = view.ge.members.indexOf(av);
            if (i >= 0) view.ge.members.splice(i, 1); else view.ge.members.push(av);
            view.ge.del = false;
            render();
            break;
        }
        case 'ge-page': if (view.ge) { view.ge.page += Number(el.getAttribute('data-dir')) || 0; render(); } break;
        case 'party-back': leaveParty(); break;
        case 'pop': {
            const k = el.getAttribute('data-pop');
            view.pop = view.pop === k ? null : k; view.tagEdit = null;
            if (view.screen !== 'deck' || !patchDeckPop()) render();
            break;
        }
        case 'tag-pick': {
            const k = el.getAttribute('data-pop'), tg = String(el.getAttribute('data-tag') || '');
            if (k === 'ge-tags' && view.ge) { view.ge.tag = tg; view.ge.page = 0; view.pop = null; render(); break; }
            if (k === 'tags') { view.deck.tag = tg; view.deck.page = 0; view.pop = null; if (!patchDeckCards()) render(); break; }
            view.pop = null; render();
            break;
        }
        case 'sort-toggle': view.deck.sort = view.deck.sort === 'name' ? 'recent' : 'name'; view.deck.page = 0; if (!patchDeckCards()) render(); break;
        case 'ge-save': saveGroupEditor(); break;
        case 'ge-delete': deleteFromEditor(); break;
        case 'week': view.week = el.getAttribute('data-w') === '1'; render(); break;
        case 'group-phone': {
            const g = (getContext().groups || []).find(x => x.id === view.group);
            if (!g) break;
            openFlow(t('opening'), async () => {
                const ok = await ensureChat(g.chat_id || null, { kind: 'group', g });
                if (!ok) { toast(t('open_failed')); return; }
                const btn = await waitFor(() => { const el0 = document.getElementById('rph-btn'); return el0 && el0.offsetParent !== null ? el0 : null; }, 2500);
                if (!btn) { toast(t('module_off', { name: 'RPG Phone' })); return; }
                phoneMode(true);
                btn.click();
                watchPhoneClose();
                sound('open');
            });
            break;
        }
        case 'import': {
            closeHub();
            const b = document.getElementById('character_import_button');
            if (b) b.click();
            break;
        }
        case 'create': openCharEdit(null); break;
        case 'ce-edit': openCharEdit(view.dossier); break;
        case 'ce-back': leaveCharEdit(); break;
        case 'ce-save': saveCharEdit(); break;
        case 'ce-del': deleteCharEdit(); break;
        case 'ce-fav': if (view.ce) { view.ce.fav = !view.ce.fav; render(); } break;
        case 'ce-open': if (view.ce) { view.ce.open = el.getAttribute('data-slip'); view.ce.wasFilled = !!(CE_SLIP_FILLED[view.ce.open] && CE_SLIP_FILLED[view.ce.open](view.ce)); render(); focusFirst('.fs-open textarea, .fs-open input'); } break;
        case 'ce-close': if (view.ce) { const k = view.ce.open; view.ce.open = null; view.ce.just = k && !view.ce.wasFilled && CE_SLIP_FILLED[k] && CE_SLIP_FILLED[k](view.ce) ? k : null; render(); if (view.ce.just) { sound('seal'); setTimeout(() => { if (view.ce) view.ce.just = null; }, 900); } } break;
        case 'ce-g-add': if (view.ce && view.ce.greetings.length < 50) { view.ce.greetings.push(''); render(); const ta = rt.stageEl.querySelectorAll('textarea[data-act="ce-g"]'); if (ta.length) ta[ta.length - 1].focus({ preventScroll: true }); } break;
        case 'ce-g-del': if (view.ce) { view.ce.greetings.splice(Number(el.getAttribute('data-i')), 1); render(); } break;
        case 'ce-depth': if (view.ce) { view.ce.depth = Math.max(0, Math.min(999, view.ce.depth + (Number(el.getAttribute('data-d')) || 0))); const b = rt.stageEl.querySelector('[data-n="depth"]'); if (b) b.textContent = view.ce.depth; } break;
        case 'ce-role': if (view.ce && DEPTH_ROLES.includes(el.getAttribute('data-r'))) { view.ce.role = el.getAttribute('data-r'); render(); } break;
        case 'ce-pic': { const f = rt.stageEl.querySelector('input[data-act="ce-file"]'); if (f) f.click(); break; }
        default: if (closedPop) render(); break;
    }
}

export function onInput(e) {
    const el = e.target;
    const act = el && el.getAttribute && el.getAttribute('data-act');
    if (act === 'ge-name' && view.ge) { view.ge.name = String(el.value || '').slice(0, 80); return; }
    if (act === 'y-name' || act === 'y-title') {
        const ed = view.yedit;
        const was = yDirty(ed);
        const e2 = ensureYEdit();
        e2[act === 'y-name' ? 'name' : 'title'] = String(el.value || '').slice(0, 100);
        if (was !== yDirty(e2)) { const pos = el.selectionStart; render(); const f = rt.stageEl.querySelector(`input[data-act="${act}"]`); if (f) { f.focus({ preventScroll: true }); try { f.setSelectionRange(pos, pos); } catch (err) { /* ignore */ } } }
        return;
    }
    if (act === 'y-desc' && view.yedit) { view.yedit.desc = String(el.value || '').slice(0, 20000); const n = rt.stageEl.querySelector('.ce-n[data-n="ydesc"]'); if (n) n.textContent = view.yedit.desc.length || ''; return; }
    if (view.ce && act && act.startsWith('ce-')) {
        const ce = view.ce;
        if (act === 'ce-name') { ce.name = String(el.value || '').slice(0, 100); return; }
        if (act === 'ce-f') {
            const f = el.getAttribute('data-f');
            if (CE_TEXT.includes(f)) {
                ce.f[f] = String(el.value || '').slice(0, 60000);
                const n = rt.stageEl.querySelector(`.ce-n[data-n="${f}"]`);
                if (n) n.textContent = ce.f[f].length || '';
            }
            return;
        }
        if (act === 'ce-g') { const i = Number(el.getAttribute('data-i')); if (i >= 0 && i < ce.greetings.length) ce.greetings[i] = String(el.value || '').slice(0, 60000); return; }
        if (act === 'ce-talk') { ce.talk = Math.max(0, Math.min(1, Number(el.value) || 0)); const b = rt.stageEl.querySelector('[data-n="talk"]'); if (b) b.textContent = Math.round(ce.talk * 100) + '%'; return; }
    }
    if (act === 'tag-name' && view.tagEdit) { view.tagEdit.name = String(el.value || '').slice(0, 60); return; }
    if (act === 'ge-q' && view.ge) {
        clearTimeout(rt.qTimer);
        const val = String(el.value || '').slice(0, 60);
        rt.qTimer = setTimeout(() => {
            rt.qTimer = 0;
            if (!rt.isOpen || view.screen !== 'party' || !view.ge) return;
            view.ge.q = val; view.ge.page = 0;
            render();
            const f = rt.stageEl.querySelector('input[data-act="ge-q"]');
            if (f) { f.focus({ preventScroll: true }); const n = f.value.length; try { f.setSelectionRange(n, n); } catch (x) { /* ignore */ } }
        }, 180);
        return;
    }
    if (act !== 'q') return;
    clearTimeout(rt.qTimer);
    const val = String(el.value || '').slice(0, 60);
    rt.qTimer = setTimeout(() => {
        rt.qTimer = 0;
        if (!rt.isOpen || view.screen !== 'deck') return;
        view.deck.q = val;
        view.deck.page = 0;
        if (!patchDeckCards()) {
            render();
            const q = rt.stageEl.querySelector('input[data-act="q"]');
            if (q) { q.focus({ preventScroll: true }); const n = q.value.length; try { q.setSelectionRange(n, n); } catch (x) { /* ignore */ } }
        }
    }, 180);
}

export function onChange(e) {
    const el = e.target;
    const which = el && el.getAttribute('data-act');
    const target = which === 'y-file' ? ensureYEdit() : which === 'ce-file' ? view.ce : null;
    if (!target) return;
    const f = el.files && el.files[0];
    el.value = '';
    if (!f) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type) || f.size > 10 * 1024 * 1024) { toast(t('you_bad_pic')); return; }
    const rd = new FileReader();
    rd.onload = () => { if (target !== view.yedit && target !== view.ce) return; target.file = f; target.preview = safeUrl(String(rd.result || '')); render(); };
    rd.onerror = () => toast(t('you_bad_pic'));
    rd.readAsDataURL(f);
}

export function onKeydownInHub(e) {
    if (e.key !== 'Enter') return;
    const act = e.target && e.target.getAttribute && e.target.getAttribute('data-act');
    const go = { 'tag-new-name': 'tag-new', 'tag-name': 'tag-save' }[act];
    if (!go) return;
    e.preventDefault();
    const b = e.target.closest('.hub-pop') && e.target.closest('.hub-pop').querySelector(`[data-act="${go}"]`);
    if (b) b.click();
}

export function onKey(e) {
    if (!rt.isOpen) return;
    if (document.body.classList.contains('rpg-hub-dng') || document.body.classList.contains('rpg-hub-over') || document.body.classList.contains('rpg-hub-phone')) return;
    const t0 = e.target;
    if (t0 && t0 !== rt.host && t0 !== document.body && t0 !== document.documentElement && !(rt.host && rt.host.contains(t0))) return;
    e.stopPropagation();
    if (view.opening && ['Escape', 'ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); return; }
    const inField = rt.root.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(rt.root.activeElement.tagName);
    if (e.key === 'Escape') {
        e.preventDefault();
        if (view.pop) { view.pop = null; view.tagEdit = null; if (view.screen !== 'deck' || !patchDeckPop()) render(); return; }
        if (view.screen === 'you' && view.yedit && view.yedit.open) { view.yedit.open = null; render(); return; }
        if (view.screen === 'you' && view.yedit) { view.yedit = null; render(); return; }
        if (view.screen === 'char' && view.ce && view.ce.open) { view.ce.open = null; render(); return; }
        if (view.screen === 'char') { leaveCharEdit(); return; }
        if (view.panel && view.hopen) { view.hopen = null; render({ panelOnly: true }); return; }
        if (view.panel === 'calendar' && view.pzoom != null) { view.pzoom = null; render({ panelOnly: true }); return; }
        if (view.panel) { view.panel = null; render({ panelOnly: true }); return; }
        if (view.screen === 'party') { leaveParty(); return; }
        if (view.screen === 'dossier') { leaveDossier(); return; }
        if (view.screen === 'group') { leaveGroup(); return; }
        if (view.screen === 'you' || view.screen === 'diary' || view.screen === 'map' || view.screen === 'deck') {
            clearScreenDrafts(); view.screen = 'main'; refresh(true); return;
        }
        closeHub();
        return;
    }
    if (view.panel && !inField && !view.hopen && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const b = rt.stageEl.querySelector(`.pn-wrap [data-act="pp"][data-dir="${e.key === 'ArrowRight' ? 1 : -1}"]`);
        if (b && !b.disabled) b.click();
        return;
    }
    if (view.screen === 'diary' && !view.panel && !inField && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const b = rt.stageEl.querySelector(`[data-act="d-page"][data-dir="${e.key === 'ArrowRight' ? 1 : -1}"]`);
        if (b && !b.disabled) b.click();
        return;
    }
    if (view.screen === 'deck' && !view.panel && !inField && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const b = rt.stageEl.querySelector(`[data-act="page"][data-dir="${e.key === 'ArrowRight' ? 1 : -1}"]`);
        if (b && !b.disabled) b.click();
        return;
    }
    if (view.screen === 'party' && !view.panel && !inField && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const b = rt.stageEl.querySelector(`[data-act="ge-page"][data-dir="${e.key === 'ArrowRight' ? 1 : -1}"]`);
        if (b && !b.disabled) b.click();
        return;
    }
    if (view.screen === 'you' && !view.panel && !inField && !(view.yedit && view.yedit.open) && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const b = rt.stageEl.querySelector(`.fs-pg[data-act="y-page"][data-dir="${e.key === 'ArrowRight' ? 1 : -1}"]`);
        if (b && !b.disabled) b.click();
    }
}
