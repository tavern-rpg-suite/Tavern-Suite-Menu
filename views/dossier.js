import { getContext } from '../../../../extensions.js';
import { DAY_PARTS, PIN_POS } from '../constants.js';
import { SUITS, RANKS, ico, I, suitSvg, HEART_ON, HEART_OFF, img } from '../icons.js';
import { rt, view, t, esc, clip, same, plain, speechLines, avatarUrl, thumbUrl, macros, nameFit, fmtDate } from '../state.js';
import {
    hasPhone, mapStateOf, diaryOf, roomsOf, hereRoom, whereOf, whereText,
    chronicleOf, heardOf, routineOf, slotText, npcOf, hasPicture, roomPicture,
    groupPicture, membersOf, liveEntity,
} from '../suite.js';
import { setBackground, refresh, render, closeBtns } from '../host.js';

function dossierBackLabel() {
    if (view.dossierFrom === 'main') return t('back_menu');
    if (view.dossierFrom === 'group') return t('back_group');
    return t('back_deck');
}

export function leaveDossier() {
    view.pop = null;
    if (view.dossierFrom === 'main') {
        view.screen = 'main';
        refresh(true);
        return;
    }
    if (view.dossierFrom === 'group' && view.group && (getContext().groups || []).some(x => x.id === view.group)) {
        view.screen = 'group';
        render();
        return;
    }
    view.screen = 'deck';
    render();
}

export function leaveGroup() {
    view.pop = null;
    if (view.groupFrom === 'main') {
        view.screen = 'main';
        refresh(true);
        return;
    }
    view.screen = 'deck';
    render();
}

export function renderDossier() {
    const ctx = getContext();
    const idx = (ctx.characters || []).findIndex(c => c.avatar === view.dossier);
    const ch = ctx.characters[idx];
    if (!ch) return `<button type="button" class="hub-btn hub-back" data-act="dossier-back">${ico(I.left, 18, '#c6a15b', 2)}${esc(dossierBackLabel())}</button>${closeBtns()}`;
    const live = liveEntity();
    const chatId = live && live.kind === 'char' && live.ch.avatar === ch.avatar ? ctx.chatId : (ch.chat || null);
    const ms = mapStateOf(chatId), dy = diaryOf(chatId);
    const npc = npcOf(dy, ch.name);
    const snap = chatId ? rt.settings.snaps[chatId] : null;
    const suit = SUITS[idx % 4], rank = RANKS[idx % 4];
    const red = suit === 'heart' || suit === 'diamond';
    const trust = npc && typeof npc.trust === 'number' ? Math.max(0, Math.min(100, Math.round(npc.trust))) : null;
    const w = whereOf(ms, ch.name);
    const fields = [];
    if (npc && npc.role) fields.push([t('f_role'), npc.role]);
    if (npc && npc.met) fields.push([t('f_met'), npc.met]);
    if (npc && npc.look) fields.push([t('f_look'), npc.look]);
    if (npc && npc.note) fields.push([t('f_note'), npc.note]);
    if (w) fields.push([t('f_where'), whereText(w) + (w.doing ? ` — ${w.doing}` : '')]);
    if (!npc) { const card = macros(plain(ch.personality || ch.description || ''), ch.name); if (card) fields.push([t('f_card'), clip(card, 320)]); }
    if (ch.date_last_chat) fields.push([t('f_last'), fmtDate(ch.date_last_chat)]);
    const quote = snap && snap.line && (!snap.group) && (same(snap.speaker, ch.name) || !snap.speaker) ? speechLines(snap.line)[0] || clip(snap.line, 260) : '';
    const pins = chronicleOf(ms, ch.name).slice(0, 3);
    const r = routineOf(ms, ch.name);
    const hasWeekend = !!(r && r.weekend && DAY_PARTS.some(p => r.weekend[p] && r.weekend[p].kind));
    const src = view.week && hasWeekend ? r.weekend : r;
    const part = ms && DAY_PARTS.includes(ms.lastPart) ? ms.lastPart : null;
    const partIdx = part ? DAY_PARTS.indexOf(part) : -1;
    const slots = r ? DAY_PARTS.map(p => [p, slotText(src && src[p])]).filter(x => x[1]) : [];
    const sector = (i, col) => { const a0 = (i * 90 - 90) * Math.PI / 180, a1 = ((i + 1) * 90 - 90) * Math.PI / 180, R = 130; return `<path d="M150 150 L${(150 + R * Math.cos(a0)).toFixed(1)} ${(150 + R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 1 ${(150 + R * Math.cos(a1)).toFixed(1)} ${(150 + R * Math.sin(a1)).toFixed(1)} Z" fill="${col}"></path>`; };
    const sectorCols = ['rgba(232,200,130,.16)', 'rgba(232,200,130,.08)', 'rgba(143,29,44,.18)', 'rgba(20,12,30,.5)'];
    return `
    <button type="button" class="hub-btn hub-back" data-act="dossier-back">${ico(I.left, 18, '#c6a15b', 2)}${esc(dossierBackLabel())}</button>
    ${closeBtns()}
    <div class="hub-ds-card">
        <div class="face">
            <div class="idx" style="left:14px;top:10px;color:${red ? '#8f1d2c' : '#1b1418'}">${rank}${suitSvg(suit, 18, red ? '#8f1d2c' : '#1b1418')}</div>
            <div class="idx" style="right:14px;bottom:10px;transform:rotate(180deg);color:${red ? '#8f1d2c' : '#1b1418'}">${rank}${suitSvg(suit, 18, red ? '#8f1d2c' : '#1b1418')}</div>
            <div class="pic">${img(avatarUrl(ch.avatar), '', ch.name)}</div>
        </div>
    </div>
    <div class="hub-ds-name">
        <h1 style="${nameFit(ch.name)}" title="${esc(ch.name)}">${esc(ch.name)}</h1>
        ${npc && npc.role ? `<div style="font-size:19px;font-style:italic;color:#cbbca4">${esc(clip(npc.role, 80))}</div>` : ''}
        ${trust !== null ? `<div class="hub-hearts" title="${esc(t('trust', { n: trust }))}">${Array.from({ length: 5 }, (_, i) => i < Math.round(trust / 20) ? HEART_ON : HEART_OFF).join('')}<span style="font-size:15px;color:#cbbca4;margin-left:6px">${esc(t('trust', { n: trust }))}</span></div>` : ''}
    </div>
    <div class="hub-file hub-paper">
        <div class="hd">
            <div><div class="no">${esc(t('case_no', { n: idx + 1 }))}</div><div class="tt">${esc(clip(ch.name, 30))}</div></div>
            <span class="hub-stamp" style="font-family:var(--f-body)">${esc(t('secret'))}</span>
        </div>
        ${fields.map(([k, v]) => `<div class="fld"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join('')}
        ${quote ? `<div class="hub-quote"><div class="t">${esc(quote)}</div><small>${esc(t('testimony'))}</small></div>` : ''}
        ${pins.length ? `<div class="hub-pins">${pins.map(p => `<div class="hub-pin">${p.when ? `<div class="w">${esc(p.when)}</div>` : ''}<div class="tx">${esc(p.text)}</div></div>`).join('')}</div>` : ''}
    </div>
    <div class="hub-day">
        <div style="font-family:var(--f-title);font-size:28px;color:#f2e5cb;text-align:center">${esc(t('one_day'))}</div>
        <div class="hub-watch">
            <svg width="300" height="300" viewBox="0 0 300 300" aria-hidden="true">
                <circle cx="150" cy="150" r="146" fill="#140c12" stroke="#c6a15b" stroke-width="3"></circle>
                <circle cx="150" cy="150" r="136" fill="none" stroke="#c6a15b" stroke-opacity=".4" stroke-dasharray="2 5"></circle>
                ${DAY_PARTS.map((p, i) => sector(i, i === partIdx ? 'rgba(192,58,75,.45)' : sectorCols[i])).join('')}
                ${DAY_PARTS.map((p, i) => { const a = (i * 90 - 45) * Math.PI / 180; return `<text x="${(150 + 92 * Math.cos(a)).toFixed(1)}" y="${(150 + 92 * Math.sin(a) + 5).toFixed(1)}" text-anchor="middle" font-family="RPGHub Playfair, serif" font-size="15" fill="${i === partIdx ? '#fff3da' : '#cbbca4'}">${esc(t('part_' + p))}</text>`; }).join('')}
                <circle cx="150" cy="150" r="10" fill="#c6a15b"></circle>
            </svg>
            ${partIdx >= 0 ? `<div class="hand" style="transform:rotate(${partIdx * 90 + 45}deg)"></div>` : ''}
            <div class="hub-tick"></div>
        </div>
        ${hasWeekend ? `<div class="hub-week"><button type="button" class="hub-btn hub-tab${view.week ? '' : ' on'}" data-act="week" data-w="0">${esc(t('weekdays'))}</button><button type="button" class="hub-btn hub-tab${view.week ? ' on' : ''}" data-act="week" data-w="1">${esc(t('weekend'))}</button></div>` : ''}
        <div class="hub-slots">${slots.length ? slots.map(([p, v]) => `<div class="hub-slot${p === part ? ' now' : ''}"><span class="p">${esc(t('part_' + p))}</span><span class="v">${esc(v)}</span></div>`).join('') : `<div class="hub-slot"><span class="v hub-dim" style="font-style:italic">${esc(t('no_routine'))}</span></div>`}</div>
        <div class="hub-nowbox"><div class="k">${esc(t('now'))}</div><div class="v">${esc(whereText(w) || t('unknown'))}</div></div>
    </div>
    <div class="hub-ds-actions"><button type="button" class="hub-btn hub-red" data-act="start" data-key="${esc('c:' + ch.avatar)}">${esc(t('start_chat'))}</button>
        <button type="button" class="hub-btn hub-sq" data-act="ce-edit" title="${esc(t('ce_edit'))}" aria-label="${esc(t('ce_edit'))}" style="width:44px;height:44px">${ico(I.edit, 20)}</button>
        ${view.dpics && view.dpics.length > 1 ? `<button type="button" class="hub-btn hub-sq" data-act="ds-bg" title="${esc(t('other_bg'))}" aria-label="${esc(t('other_bg'))}" style="width:44px;height:44px">${ico(I.dice, 22)}</button>` : ''}</div>`;
}

export async function openDossier(avatar, from) {
    if (from) view.dossierFrom = from;
    view.dossier = avatar; view.week = false; view.dpics = [];
    view.screen = 'dossier';
    render();
    const ctx = getContext();
    const ch = (ctx.characters || []).find(c => c.avatar === avatar);
    if (!ch) return;
    const live = liveEntity();
    const chatId = live && live.kind === 'char' && live.ch.avatar === ch.avatar ? ctx.chatId : (ch.chat || null);
    const ms = mapStateOf(chatId);
    view.dpics = roomsOf(ms).filter(r => hasPicture(r.sub));
    const here = hereRoom(ms);
    const pick = rt.settings.bg === 'scene' && here && hasPicture(here.sub) ? here : view.dpics[Math.floor(Math.random() * view.dpics.length)];
    if (pick && rt.settings.bg !== 'st') {
        const u = await roomPicture(pick.sub);
        if (u && rt.isOpen && view.dossier === avatar && view.screen === 'dossier') setBackground(u);
    }
    if (rt.isOpen && view.dossier === avatar && view.screen === 'dossier') render();
}

export function renderGroup() {
    const ctx = getContext();
    const g = (ctx.groups || []).find(x => x.id === view.group);
    const backLbl = view.groupFrom === 'main' ? t('back_menu') : t('back_deck');
    if (!g) return `<button type="button" class="hub-btn hub-back" data-act="group-back">${ico(I.left, 18, '#c6a15b', 2)}${esc(backLbl)}</button>${closeBtns()}`;
    const live = liveEntity();
    const chatId = live && live.kind === 'group' && live.g.id === g.id ? ctx.chatId : (g.chat_id || null);
    const ms = mapStateOf(chatId), dy = diaryOf(chatId);
    const mem = membersOf(g);
    const shownMem = mem.slice(0, 5);
    if (!shownMem.some(c => c.avatar === view.gsel)) view.gsel = shownMem[0] ? shownMem[0].avatar : null;
    const chosen = shownMem.find(c => c.avatar === view.gsel) || null;
    const chron = chronicleOf(ms);
    const shared = chron.filter(c => c.names.filter(n => mem.some(x => same(x.name, n))).length >= 2);
    const pos = PIN_POS[Math.max(1, shownMem.length)] || PIN_POS[5];
    const centre = i => [pos[i][0] + 65, pos[i][1] + 80];
    const links = [];
    for (let a = 0; a < shownMem.length; a++) for (let b = a + 1; b < shownMem.length; b++) {
        const both = shared.find(c => c.names.some(n => same(n, shownMem[a].name)) && c.names.some(n => same(n, shownMem[b].name)));
        if (both) links.push({ a, b, text: both.text });
    }
    const secret = heardOf(ms).filter(o => Array.isArray(o.names) && o.names.some(n => mem.some(x => same(x.name, n)))).pop();
    const secretText = secret ? (secret.kind === 'letter' ? (secret.title || (secret.paragraphs || [])[0] || '') : ((secret.lines || []).find(l => l && l.say) || {}).say || '') : '';
    const gp = groupPicture(g);
    const fan = gp ? [{ pic: gp, name: g.name }].concat(mem.slice(0, 2)) : mem.slice(0, 3);
    const fanPos = [[80, 10, 0], [20, 40, -14], [140, 40, 14]];
    const npc = chosen ? npcOf(dy, chosen.name) : null;
    return `
    <button type="button" class="hub-btn hub-back" data-act="group-back">${ico(I.left, 18, '#c6a15b', 2)}${esc(backLbl)}</button>
    ${closeBtns()}
    <div class="gd-fan">
        ${fan.map((c, i) => ({ c, i })).reverse().map(({ c, i }) => `<div class="gd-c" style="left:${fanPos[i][0]}px;top:${fanPos[i][1]}px;transform:rotate(${fanPos[i][2]}deg);z-index:${i === 0 ? 3 : 1}"><div class="pic">${img(c.pic || avatarUrl(c.avatar), '', c.name)}<span>${esc(c.name)}</span></div><span class="idx">${RANKS[i]}</span></div>`).join('')}
        <svg class="gd-chain-svg" width="420" height="420" viewBox="0 0 420 420" fill="none" aria-hidden="true" style="position:absolute;left:-30px;top:-10px;pointer-events:none;z-index:4">
            <defs><pattern id="gdChain" width="24" height="14" patternUnits="userSpaceOnUse"><ellipse cx="12" cy="7" rx="10" ry="5" stroke="#b8954f" stroke-width="3"></ellipse></pattern></defs>
            <rect x="-20" y="203" width="460" height="14" fill="url(#gdChain)" transform="rotate(-8 210 210)"></rect>
        </svg>
        <div class="hub-lock" style="top:168px;z-index:5"><svg width="60" height="74" viewBox="0 0 64 78" aria-hidden="true"><path d="M16 34V22a16 16 0 0 1 32 0v12" stroke="#c6a15b" stroke-width="6" fill="none"></path><rect x="6" y="32" width="52" height="42" rx="6" fill="#2a1a1f" stroke="#c6a15b" stroke-width="3"></rect><circle cx="32" cy="50" r="6" fill="#c6a15b"></circle><path d="M32 54v10" stroke="#c6a15b" stroke-width="4"></path></svg></div>
    </div>
    <div class="gd-info">
        <div style="font-size:14px;letter-spacing:0.24em;color:var(--accent)">${esc(t('group_chat').toUpperCase())}</div>
        <h1 style="${nameFit(g.name)}" title="${esc(g.name)}">${esc(g.name)}</h1>
        <div style="font-size:18px;font-style:italic;color:#cbbca4">${esc(t('group_sub', { n: mem.length }))}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="hub-btn hub-red" data-act="start" data-key="${esc('g:' + g.id)}">${esc(t('open_chat'))}</button>
            ${hasPhone() ? `<button type="button" class="hub-btn hub-plain" data-act="group-phone">${esc(t('phone_shared'))}</button>` : ''}
            <button type="button" class="hub-btn hub-sq" data-act="edit-group" title="${esc(t('edit_group'))}" aria-label="${esc(t('edit_group'))}" style="width:44px;height:44px">${ico(I.edit, 20)}</button>
        </div>
    </div>
    <div class="gd-board">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
            <div style="font-family:var(--f-title);font-size:28px;color:#f2e5cb">${esc(t('who_linked'))}</div>
            <div style="font-size:14px;color:#b9ab98">${esc(t('from_chron'))}</div>
        </div>
        <div class="area">
            <svg class="gd-lines-svg" width="504" height="640" viewBox="0 0 504 640" fill="none" aria-hidden="true" style="position:absolute;inset:0">
                ${links.map((l, i) => { const [x1, y1] = centre(l.a), [x2, y2] = centre(l.b); return `<path class="gd-thread" d="M${x1} ${y1} L${x2} ${y2}" stroke="#b01f30" stroke-width="2.5" style="animation-delay:${(i * 0.3).toFixed(1)}s"></path>`; }).join('')}
            </svg>
            ${shownMem.map((c, i) => `<button type="button" class="hub-btn gd-pinp${c.avatar === view.gsel ? ' on' : ''}" data-act="gsel" data-av="${esc(c.avatar)}" aria-label="${esc(c.name)}" style="left:${pos[i][0]}px;top:${pos[i][1]}px;transform:rotate(${[-3, 4, -5, 3, -2][i]}deg)">${img(thumbUrl(c.avatar), 'ph', c.name) || '<div class="ph"></div>'}<div class="nm">${esc(c.name)}</div></button>`).join('')}
            ${links.map(l => { const [x1, y1] = centre(l.a), [x2, y2] = centre(l.b); return `<div class="gd-label" style="left:${(x1 + x2) / 2}px;top:${(y1 + y2) / 2}px">${esc(clip(l.text, 70))}</div>`; }).join('')}
            ${!links.length ? `<div class="gd-label" style="left:252px;top:${shownMem.length >= 3 ? 250 : 380}px;transform:translate(-50%,-50%) rotate(-1deg)">${esc(t('no_links'))}</div>` : ''}
            ${secretText ? `<div class="gd-secret"><div class="k">${esc(t('shared_secret'))}</div><div class="v">${esc(clip(secretText, 120))}</div></div>` : ''}
        </div>
    </div>
    <div class="gd-side">
        <div class="gd-where">
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px"><span style="font-size:13px;letter-spacing:0.18em;color:#6b4a2c">${esc(t('where_now'))}</span><span style="font-size:12px;color:#6b5d4c">RPG Map</span></div>
            ${mem.slice(0, 8).map(c => `<div class="r"><span style="font-weight:700">${esc(c.name)}</span><span>${esc(whereText(whereOf(ms, c.name)) || '—')}</span></div>`).join('')}
        </div>
        ${chosen ? `<div class="gd-chosen">
            <div style="font-size:13px;letter-spacing:0.2em;color:var(--accent)">${esc(t('chosen', { name: chosen.name.toUpperCase() }))}</div>
            ${npc && (npc.note || npc.role) ? `<div class="note">${esc(clip(npc.note || npc.role, 260))}</div>` : ''}
            <button type="button" class="hub-btn" data-act="open-dossier" data-key="${esc('c:' + chosen.avatar)}" style="display:inline-flex;align-items:center;gap:8px;height:44px;margin-top:8px;font-size:17px;color:#e8c882">${esc(t('own_dossier'))}${ico(I.right, 16, '#e8c882', 2)}</button>
        </div>` : ''}
        <div class="gd-together">
            <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-family:var(--f-title);font-size:20px;color:#5a1626">${esc(t('together'))}</span><span style="font-size:12px;color:#6b5d4c">${esc(t('chronicle').toLowerCase())}</span></div>
            ${shared.length ? shared.slice(0, 4).map(c => `<div class="r"><span class="w">${esc(c.when || '')}</span><span class="tx">${esc(c.names.join(', '))}: ${esc(c.text)}</span></div>`).join('') : `<div class="r"><span class="tx" style="font-style:italic">${esc(t('no_links'))}</span></div>`}
        </div>
    </div>`;
}
