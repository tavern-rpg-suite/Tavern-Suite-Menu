import { getContext } from '../../../../extensions.js';
import { eventSource, event_types, getRequestHeaders } from '../../../../../script.js';
import { editGroup } from '../../../../group-chats.js';
import { PARTY_PER } from '../constants.js';
import { SUITS, RANKS, ico, I, suitSvg, img } from '../icons.js';
import { rt, view, t, esc, nkey, thumbUrl } from '../state.js';
import { tagButton, tagPopover } from '../tags.js';
import { render, toast, closeBtns } from '../host.js';

export function renderParty() {
    const ge = view.ge;
    if (!ge) return '';
    const ctx = getContext();
    const chars = ctx.characters || [];
    const tagMap = ctx.tagMap || {};
    const q = nkey(ge.q);
    const pool = chars.filter(c => (!ge.tag || (tagMap[c.avatar] || []).includes(ge.tag)) && (!q || nkey(c.name).includes(q)))
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const pages = Math.max(1, Math.ceil(pool.length / PARTY_PER));
    ge.page = Math.max(0, Math.min(pages - 1, ge.page || 0));
    const shown = pool.slice(ge.page * PARTY_PER, ge.page * PARTY_PER + PARTY_PER);
    const on = new Set(ge.members);
    const members = ge.members.map(a => chars.find(c => c.avatar === a)).filter(Boolean);
    const slotsN = Math.max(5, members.length + 1);
    const small = slotsN > 8;
    const slots = Array.from({ length: slotsN }, (_, i) => {
        const c = members[i];
        if (!c) return `<div class="hub-slot-e${small ? ' sm' : ''}">${suitSvg(SUITS[i % 4], 26, 'rgba(198,161,91,.45)')}</div>`;
        return `<button type="button" class="hub-btn hub-slot-f${small ? ' sm' : ''}" data-act="ge-toggle" data-av="${esc(c.avatar)}" title="${esc(c.name)}" aria-label="${esc(c.name)}">
            ${img(thumbUrl(c.avatar), '', c.name)}<span class="nm">${esc(c.name)}</span><span class="rm">${ico(I.x, 14, '#ffe2a8', 2.4)}</span></button>`;
    }).join('');
    const cards = shown.map((c, i) => {
        const idx = chars.indexOf(c);
        const suit = SUITS[idx % 4], col = suit === 'heart' || suit === 'diamond' ? '#8f1d2c' : '#1b1418';
        return `<button type="button" class="hub-btn hub-mini${on.has(c.avatar) ? ' on' : ''}" data-act="ge-toggle" data-av="${esc(c.avatar)}" aria-pressed="${on.has(c.avatar)}" title="${esc(c.name)}" style="animation-delay:${(i * 0.03).toFixed(2)}s">
            <span class="idx" style="color:${col}">${RANKS[idx % 4]}${suitSvg(suit, 12, col)}</span>
            <span class="pic">${img(thumbUrl(c.avatar), '', c.name)}</span>
            <span class="nm">${esc(c.name)}</span>
            <span class="seal">${ico('<path d="M5 12l5 5 9-10"></path>', 18, '#ffe2a8', 3)}</span></button>`;
    }).join('');
    const pager = pages > 1 ? `<div class="ge-pager">
        <button type="button" class="hub-btn hub-arrow l" data-act="ge-page" data-dir="-1" style="top:560px;left:70px" aria-label="${esc(t('prev'))}" ${ge.page > 0 ? '' : 'disabled'}>${ico(I.left, 30, '#e8c882', 2)}</button>
        <button type="button" class="hub-btn hub-arrow r" data-act="ge-page" data-dir="1" style="top:560px;right:70px" aria-label="${esc(t('next'))}" ${ge.page < pages - 1 ? '' : 'disabled'}>${ico(I.right, 30, '#e8c882', 2)}</button>
    </div>` : '';
    return `
    <button type="button" class="hub-btn hub-back" data-act="party-back">${ico(I.left, 18, '#c6a15b', 2)}${esc(view.partyFrom === 'group' ? t('back_group') : t('back_deck'))}</button>
    ${closeBtns()}
    <div class="hub-party-head">
        <div class="kicker">${esc(ge.id ? t('edit_group') : t('new_group'))}</div>
        <div class="banner hub-ribbon"><input type="text" data-act="ge-name" maxlength="80" placeholder="${esc(t('group_name_ph'))}" value="${esc(ge.name)}" aria-label="${esc(t('group_name_ph'))}"></div>
    </div>
    <div class="hub-slots-row">${slots}</div>
    <div class="hub-party-tools">
        <span class="line"></span>
        <span class="lbl">${esc(t('party_pick'))}</span>
        ${tagButton(ge.tag, 'ge-tags')}
        <input class="hub-field" type="search" data-act="ge-q" maxlength="60" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}" value="${esc(ge.q)}">
        <span class="line"></span>
    </div>
    ${tagPopover(ge.tag, 'ge-tags', 560)}
    <div class="hub-roster">${shown.length ? cards : `<div class="hub-deck-empty" style="position:static">${esc(t('nobody'))}</div>`}</div>
    ${pager}
    <div class="hub-party-foot">
        <span class="cnt" data-ge-count>${esc(t('picked_n', { n: ge.members.length }))}${pages > 1 ? ` · ${ge.page + 1} / ${pages}` : ''}</span>
        ${ge.id ? `<button type="button" class="hub-btn hub-ge-del${ge.del ? ' armed' : ''}" data-act="ge-delete">${esc(ge.del ? t('delete_sure') : t('delete_group'))}</button>` : ''}
        <button type="button" class="hub-btn hub-plain" data-act="party-back">${esc(t('cancel'))}</button>
        <button type="button" class="hub-btn hub-wax" data-act="ge-save" aria-label="${esc(ge.id ? t('save') : t('create_group'))}">
            <span class="disc">${ico(I.group, 30, '#ffe2a8', 1.8)}</span><span class="cap">${esc(ge.id ? t('save') : t('create_group'))}</span></button>
    </div>`;
}

export function openGroupEditor(id) {
    const g = id ? (getContext().groups || []).find(x => x.id === id) : null;
    const base = { page: 0, q: '', tag: '', del: false };
    view.ge = g ? Object.assign(base, { id: g.id, name: String(g.name || ''), members: (g.members || []).slice() }) : Object.assign(base, { id: null, name: '', members: [] });
    view.partyFrom = view.screen === 'group' ? 'group' : 'deck';
    view.panel = null; view.pop = null;
    view.screen = 'party';
    render();
}

export function leaveParty() {
    if (rt.qTimer) { clearTimeout(rt.qTimer); rt.qTimer = 0; }
    view.screen = view.partyFrom === 'group' && view.ge && view.ge.id ? 'group' : 'deck';
    view.ge = null; view.pop = null;
    render();
}

export async function saveGroupEditor() {
    const ge = view.ge;
    if (!ge || rt.geBusy) return;
    const ctx = getContext();
    const chars = ctx.characters || [];
    const members = ge.members.filter(a => chars.some(c => c.avatar === a));
    if (!members.length) { toast(t('need_member')); return; }
    const name = String(ge.name || '').trim().slice(0, 80) || t('group_default', { names: members.map(a => chars.find(c => c.avatar === a).name).join(', ') }).slice(0, 80);
    rt.geBusy = true;
    try {
        if (ge.id) {
            const g = (ctx.groups || []).find(x => x.id === ge.id);
            if (!g) throw new Error('group is gone');
            g.name = name;
            g.members = members;
            if (Array.isArray(g.disabled_members)) g.disabled_members = g.disabled_members.filter(a => members.includes(a));
            await editGroup(g.id, true, true);
            view.ge = null;
            view.group = g.id; view.screen = 'group';
            render();
            toast(t('group_saved'));
        } else {
            const chatName = typeof ctx.humanizedDateTime === 'function' ? ctx.humanizedDateTime() : String(Date.now());
            const r = await fetch('/api/groups/create', {
                method: 'POST', headers: getRequestHeaders(),
                body: JSON.stringify({ name, members, avatar_url: '', allow_self_responses: false, activation_strategy: 0, generation_mode: 0, disabled_members: [], fav: false, chat_id: chatName, chats: [chatName], auto_mode_delay: 5 }),
            });
            if (!r.ok) throw new Error('create ' + r.status);
            const data = await r.json();
            await getContext().getCharacters();
            view.ge = null;
            if (data && data.id) { view.group = String(data.id); view.gsel = null; view.groupFrom = 'deck'; view.screen = 'group'; }
            else view.screen = 'deck';
            render();
            toast(t('group_created', { name }));
        }
    } catch (e) {
        console.error('[Tavern Suite Menu] group save', e);
        toast(t('save_failed'));
    } finally { rt.geBusy = false; }
}

export async function deleteFromEditor() {
    const ge = view.ge;
    if (!ge || !ge.id || rt.geBusy) return;
    const ctx = getContext();
    if (ctx.groupId === ge.id) { toast(t('cant_delete_open')); return; }
    if (!ge.del) { ge.del = true; render(); return; }
    const g = (ctx.groups || []).find(x => x.id === ge.id);
    rt.geBusy = true;
    try {
        const r = await fetch('/api/groups/delete', { method: 'POST', headers: getRequestHeaders(), body: JSON.stringify({ id: ge.id }) });
        if (!r.ok) throw new Error('delete ' + r.status);
        if (g && Array.isArray(g.chats)) for (const c of g.chats) { try { await eventSource.emit(event_types.GROUP_CHAT_DELETED, c); } catch (e) { /* a listener failed */ } }
        try { if (ctx.tagMap) delete ctx.tagMap[ge.id]; } catch (e) { /* ignore */ }
        await getContext().getCharacters();
        view.ge = null; view.group = null;
        view.screen = 'deck';
        render();
        toast(t('group_deleted'));
    } catch (e) {
        console.error('[Tavern Suite Menu] group delete', e);
        toast(t('save_failed'));
    } finally { rt.geBusy = false; }
}
