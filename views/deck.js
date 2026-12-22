import { getContext } from '../../../../extensions.js';
import { PER_PAGE } from '../constants.js';
import { SUITS, ico, I, suitSvg, SILHOUETTE, img } from '../icons.js';
import { rt, view, t, esc, nkey, avatarUrl, thumbUrl, isShown } from '../state.js';
import { mapStateOf, diaryOf, whereOf, whereText, npcOf, groupPicture, membersOf } from '../suite.js';
import { tagList, tagButton, tagPopover, tagAssignPopover } from '../tags.js';
import { closeBtns } from '../host.js';

const SEL_SVG = '<svg class="sel" width="206" height="496" viewBox="0 0 206 496" fill="none" aria-hidden="true"><path d="M6 6 H200 V442 L103 490 L6 442 Z" stroke="#ffe2a8" stroke-width="2"></path><path d="M6 6 H200 V442 L103 490 L6 442 Z" stroke="#c03a4b" stroke-opacity="0.6" stroke-width="10" style="filter:blur(6px)"></path></svg>';
const SORT_NAME_ICON = '<path d="M4 6h10M4 12h7M4 18h4M17 5v14M14 16l3 3 3-3"></path>';

export function deckEntities() {
    const ctx = getContext();
    const tagMap = ctx.tagMap || {};
    const chars = (ctx.characters || []).map((c, i) => ({ kind: 'char', key: 'c:' + c.avatar, name: String(c.name || ''), ch: c, idx: i, fav: c.fav === true || c.fav === 'true', last: Number(c.date_last_chat) || 0, chat: c.chat ? String(c.chat) : null, tags: tagMap[c.avatar] || [] }));
    const groups = (ctx.groups || []).map(g => ({ kind: 'group', key: 'g:' + g.id, name: String(g.name || ''), g, fav: g.fav === true || g.fav === 'true', last: Number(g.date_last_chat) || 0, chat: g.chat_id ? String(g.chat_id) : null, tags: tagMap[g.id] || [] }));
    return chars.concat(groups);
}

export function deckList() {
    const d = view.deck;
    let list = deckEntities();
    if (d.tab === 'hidden') list = list.filter(e => rt.settings.hidden.includes(e.key));
    else list = list.filter(e => isShown(e.key));
    if (d.tab === 'fav') list = list.filter(e => e.fav);
    if (d.tab === 'groups') list = list.filter(e => e.kind === 'group');
    if (d.tag) list = list.filter(e => e.tags.includes(d.tag));
    const q = nkey(d.q);
    if (q) list = list.filter(e => nkey(e.name).includes(q));
    if (d.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => (b.last - a.last) || a.name.localeCompare(b.name));
    return list;
}

export function entityInfo(e) {
    const ms = mapStateOf(e.chat), dy = diaryOf(e.chat);
    if (e.kind === 'group') {
        const mem = membersOf(e.g);
        return { role: t('group_n', { n: mem.length }), where: '', members: mem };
    }
    const npc = npcOf(dy, e.name);
    return { role: (npc && npc.role) || '', where: whereText(whereOf(ms, e.name)) };
}

function buildDeckData() {
    const d = view.deck;
    const list = deckList();
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    if (d.page > pages - 1) d.page = pages - 1;
    if (d.page < 0) d.page = 0;
    const shown = list.slice(d.page * PER_PAGE, d.page * PER_PAGE + PER_PAGE);
    if (!shown.some(e => e.key === d.sel)) d.sel = shown[0] ? shown[0].key : null;
    const chosen = list.find(e => e.key === d.sel) || null;
    view.deckEnt = chosen ? (chosen.kind === 'group' ? { kind: 'group', g: chosen.g } : { kind: 'char', ch: chosen.ch, idx: chosen.idx }) : null;
    return { d, list, pages, shown, chosen };
}

function renderDeckCardsHtml(shown, d) {
    if (!shown.length) return `<div class="hub-deck-empty">${esc(t('nobody'))}</div>`;
    const offsets = [30, 0, 50, 14];
    const chains = [26, 12, 32, 18];
    const cards = shown.map((e, i) => {
        const inf = entityInfo(e);
        const suit = SUITS[(e.kind === 'char' ? e.idx : i) % 4];
        const sel = e.key === d.sel;
        let art;
        if (e.kind === 'group' && groupPicture(e.g)) art = img(groupPicture(e.g), '', e.name);
        else if (e.kind === 'group') {
            const mem = inf.members.slice(0, 4);
            art = mem.length ? mem.map((c, k) => `<div class="slice" style="left:${(k * 100 / mem.length).toFixed(3)}%;width:${(100 / mem.length).toFixed(3)}%;${k ? 'border-left:2px solid #c6a15b' : ''}">${img(thumbUrl(c.avatar), '', c.name)}</div>`).join('') : SILHOUETTE;
        } else art = img(avatarUrl(e.ch.avatar), '', e.name) || SILHOUETTE;
        return `<button type="button" class="hub-btn hub-card" data-act="sel" data-key="${esc(e.key)}" aria-pressed="${sel}" aria-label="${esc(e.name)}" style="margin-top:${offsets[i % 4]}px;animation-delay:${(-1.2 * i).toFixed(1)}s">
            <svg width="20" height="${chains[i % 4]}" viewBox="0 0 20 140" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;left:50%;margin-left:-10px;bottom:100%"><defs><pattern id="hubLink${i}" width="20" height="18" patternUnits="userSpaceOnUse"><ellipse cx="10" cy="9" rx="4.5" ry="8" stroke="#c6a15b" stroke-opacity="0.7" stroke-width="2" fill="none"></ellipse></pattern></defs><rect width="20" height="140" fill="url(#hubLink${i})"></rect></svg>
            <svg width="190" height="40" viewBox="0 0 190 40" aria-hidden="true" style="position:absolute;left:0;top:-24px;z-index:1"><path d="M95 2 C82 2 76 14 70 20 C78 18 86 22 95 34 C104 22 112 18 120 20 C114 14 108 2 95 2 Z" fill="#c6a15b"></path><path d="M60 26 C70 22 78 26 95 36 C112 26 120 22 130 26" stroke="#c6a15b" stroke-width="2" fill="none"></path><circle cx="95" cy="16" r="3" fill="#8f1d2c"></circle></svg>
            <div class="art">${art}
            <div class="info">
                ${suitSvg(e.kind === 'group' ? 'club' : suit, 22, e.kind === 'group' ? '#e8c882' : '#e9dfcc')}
                <div class="nm">${esc(e.name)}</div>
                ${inf.role ? `<div class="role">${esc(inf.role)}</div>` : ''}
                ${inf.where ? `<div class="wh">${esc(inf.where)}</div>` : ''}
            </div></div>
            <svg class="hub-card-frame" width="190" height="480" viewBox="0 0 190 480" fill="none" aria-hidden="true" style="position:absolute;inset:0"><path d="M5 5 H185 V434 L95 474 L5 434 Z" stroke="#e8c882" stroke-width="3.2" stroke-dasharray="0 9" stroke-linecap="round"></path><path d="M13 13 H177 V429 L95 465 L13 429 Z" stroke="#c6a15b" stroke-opacity="0.35" stroke-width="1"></path><path d="M2 30 C2 12 12 2 30 2 M14 22 C14 16 18 12 24 12" stroke="#c6a15b" stroke-width="2"></path><path d="M188 30 C188 12 178 2 160 2 M176 22 C176 16 172 12 166 12" stroke="#c6a15b" stroke-width="2"></path><circle cx="95" cy="474" r="4" fill="#e8c882"></circle></svg>
            ${e.fav ? `<span class="fav">${suitSvg('heart', 20, '#c03a4b')}</span>` : ''}
            <div class="shine"></div>
            ${sel ? SEL_SVG : ''}
        </button>`;
    }).join('');
    return `<div class="hub-row-cards">${cards}</div>`;
}

function renderDeckPlaqueHtml(chosen) {
    if (!chosen) return '';
    const inf = entityInfo(chosen);
    const info = chosen.kind === 'group' ? inf.members.map(c => c.name).join(' · ') : [inf.role, inf.where].filter(Boolean).join(' · ');
    const hidden = rt.settings.hidden.includes(chosen.key);
    return `<div class="hub-plaque">
        ${suitSvg(chosen.kind === 'group' ? 'club' : SUITS[chosen.idx % 4], 22, chosen.kind === 'group' ? '#e8c882' : '#e9dfcc')}
        <span class="nm">${esc(chosen.name)}</span>
        <span class="inf">${esc(info)}</span>
        <button type="button" class="hub-btn hub-sq${hidden ? ' on' : ''}" data-act="hide" data-key="${esc(chosen.key)}" title="${esc(hidden ? t('unhide') : t('hide'))}" aria-label="${esc(hidden ? t('unhide') : t('hide'))}" style="width:44px;height:44px">${ico(hidden ? I.eye : I.eyeOff, 20)}</button>
        <button type="button" class="hub-btn hub-sq" data-act="pop" data-pop="assign" title="${esc(t('tags'))}" aria-label="${esc(t('tags'))}" style="width:44px;height:44px">${ico(I.tag, 20)}</button>
        <button type="button" class="hub-btn hub-plain" data-act="start" data-key="${esc(chosen.key)}">${esc(chosen.kind === 'group' ? t('group_chat') : t('start_chat'))}</button>
        <button type="button" class="hub-btn hub-red" data-act="${chosen.kind === 'group' ? 'open-group' : 'open-dossier'}" data-key="${esc(chosen.key)}">${esc(t('open_dossier'))}</button>
    </div>`;
}

function renderDeckPagerHtml(pages, listLen, d) {
    return `<div class="hub-deck-pager">
        ${pages > 1 ? `<button type="button" class="hub-btn hub-arrow l" data-act="page" data-dir="-1" aria-label="${esc(t('prev'))}" ${d.page > 0 ? '' : 'disabled'}>${ico(I.left, 30, '#e8c882', 2)}</button>` : ''}
        <div class="hub-dots">${pages > 1 && pages <= 24 ? Array.from({ length: pages }, (_, n) => `<button type="button" class="hub-btn hub-dot${n === d.page ? ' on' : ''}" data-act="goto" data-n="${n}" aria-label="${esc(t('page', { n: n + 1 }))}"></button>`).join('') : ''}
            <span style="font-size:14px;letter-spacing:0.14em;color:#b9ab98;margin-left:6px">${esc(t('page_of', { p: d.page + 1, n: pages, c: listLen }))}</span></div>
        ${pages > 1 ? `<button type="button" class="hub-btn hub-arrow r" data-act="page" data-dir="1" aria-label="${esc(t('next'))}" ${d.page < pages - 1 ? '' : 'disabled'}>${ico(I.right, 30, '#e8c882', 2)}</button>` : ''}
    </div>`;
}

function renderDeckPopsHtml(d) {
    return `${tagAssignPopover(view.deckEnt)}${tagPopover(d.tag, 'tags', 560)}`;
}

export function patchDeckPop() {
    if (view.screen !== 'deck' || !rt.screenSlot) return false;
    const popSlot = rt.screenSlot.querySelector('.hub-deck-pop-slot');
    if (!popSlot) return false;
    popSlot.innerHTML = renderDeckPopsHtml(view.deck);
    const tagBtn = rt.screenSlot.querySelector('.hub-tagbtn[data-pop="tags"]');
    if (tagBtn) tagBtn.setAttribute('aria-expanded', String(view.pop === 'tags'));
    return true;
}

export function patchDeckSelection() {
    if (view.screen !== 'deck' || !rt.screenSlot) return false;
    const plaqueSlot = rt.screenSlot.querySelector('.hub-deck-plaque-slot');
    if (!plaqueSlot) return false;
    const chosen = deckEntities().find(e => e.key === view.deck.sel) || null;
    view.deckEnt = chosen ? (chosen.kind === 'group' ? { kind: 'group', g: chosen.g } : { kind: 'char', ch: chosen.ch, idx: chosen.idx }) : null;
    rt.screenSlot.querySelectorAll('.hub-card[data-key]').forEach(card => {
        const isSel = card.getAttribute('data-key') === view.deck.sel;
        card.setAttribute('aria-pressed', String(isSel));
        const existingSel = card.querySelector('svg.sel');
        if (isSel && !existingSel) card.insertAdjacentHTML('beforeend', SEL_SVG);
        else if (!isSel && existingSel) existingSel.remove();
    });
    plaqueSlot.innerHTML = renderDeckPlaqueHtml(chosen);
    if (view.pop === 'assign') patchDeckPop();
    return true;
}

export function patchDeckCards() {
    if (view.screen !== 'deck' || !rt.screenSlot) return false;
    const cardsSlot = rt.screenSlot.querySelector('.hub-deck-cards-slot');
    const pagerSlot = rt.screenSlot.querySelector('.hub-deck-pager-slot');
    const plaqueSlot = rt.screenSlot.querySelector('.hub-deck-plaque-slot');
    const popSlot = rt.screenSlot.querySelector('.hub-deck-pop-slot');
    const toolbar = rt.screenSlot.querySelector('.hub-toolbar');
    if (!cardsSlot || !pagerSlot || !plaqueSlot || !popSlot || !toolbar) return false;

    const { d, list, pages, shown, chosen } = buildDeckData();
    const hasHiddenTab = !!toolbar.querySelector('[data-act="tab"][data-tab="hidden"]');
    const wantHiddenTab = !!(rt.settings.hidden.length || d.tab === 'hidden');
    const hasShowcase = !!toolbar.querySelector('.hub-showcase');
    const wantShowcase = !!rt.settings.showcase.length;
    if (hasHiddenTab !== wantHiddenTab || hasShowcase !== wantShowcase) return false;

    toolbar.querySelectorAll('[data-act="tab"]').forEach(btn => {
        const id = btn.getAttribute('data-tab');
        const on = id === d.tab;
        btn.classList.toggle('on', on);
        const path = btn.querySelector('svg path');
        if (path) path.setAttribute(id === 'hidden' ? 'stroke' : 'fill', on ? '#e8c882' : '#c6a15b');
        if (id === 'hidden') {
            btn.title = t('hidden_tab', { n: rt.settings.hidden.length });
            btn.setAttribute('aria-label', btn.title);
            const svg = btn.querySelector('svg');
            if (svg && svg.nextSibling) svg.nextSibling.textContent = String(rt.settings.hidden.length);
        }
    });
    const sortBtn = toolbar.querySelector('[data-act="sort-toggle"]');
    if (sortBtn) {
        sortBtn.innerHTML = `${ico(d.sort === 'name' ? SORT_NAME_ICON : I.clock, 16, '#c6a15b', 1.8)}${esc(d.sort === 'name' ? t('sort_name') : t('sort_recent'))}`;
    }
    const oldTagBtn = toolbar.querySelector('.hub-tagbtn[data-pop="tags"]');
    if (oldTagBtn) oldTagBtn.outerHTML = tagButton(d.tag, 'tags');
    const scBtn = toolbar.querySelector('.hub-showcase .hub-ell');
    if (scBtn && wantShowcase) {
        scBtn.textContent = t('showcase_only', { names: tagList().filter(x => rt.settings.showcase.includes(x.id)).map(x => x.name).join(', ') || '—' });
    }

    cardsSlot.innerHTML = renderDeckCardsHtml(shown, d);
    pagerSlot.innerHTML = renderDeckPagerHtml(pages, list.length, d);
    plaqueSlot.innerHTML = renderDeckPlaqueHtml(chosen);
    popSlot.innerHTML = renderDeckPopsHtml(d);
    return true;
}

export function renderDeck() {
    const { d, list, pages, shown, chosen } = buildDeckData();
    const tab = (id, label, icon) => `<button type="button" class="hub-btn hub-tab${d.tab === id ? ' on' : ''}" data-act="tab" data-tab="${id}">${suitSvg(icon, 16, d.tab === id ? '#e8c882' : '#c6a15b')}${esc(label)}</button>`;
    return `
    <button type="button" class="hub-btn hub-back" data-act="home">${ico(I.left, 18, '#c6a15b', 2)}${esc(t('back_menu'))}</button>
    <div class="hub-toolbar">
        ${tab('all', t('all'), 'diamond')}${tab('fav', t('fav'), 'heart')}${tab('groups', t('groups'), 'club')}${rt.settings.hidden.length || d.tab === 'hidden' ? `<button type="button" class="hub-btn hub-tab${d.tab === 'hidden' ? ' on' : ''}" data-act="tab" data-tab="hidden" title="${esc(t('hidden_tab', { n: rt.settings.hidden.length }))}" aria-label="${esc(t('hidden_tab', { n: rt.settings.hidden.length }))}">${ico(I.eyeOff, 16, d.tab === 'hidden' ? '#e8c882' : '#c6a15b', 1.8)}${rt.settings.hidden.length}</button>` : ''}
        ${rt.settings.showcase.length ? `<button type="button" class="hub-btn hub-showcase" data-act="showcase-clear" title="${esc(t('showcase_clear'))}">${ico(I.eye, 16, '#ffe2a8', 1.8)}<span class="hub-ell">${esc(t('showcase_only', { names: tagList().filter(x => rt.settings.showcase.includes(x.id)).map(x => x.name).join(', ') || '—' }))}</span>${ico(I.x, 14, '#ffe2a8', 2.2)}</button>` : ''}
        ${tagButton(d.tag, 'tags')}
        <button type="button" class="hub-btn hub-tab" data-act="sort-toggle" title="${esc(t('sort_switch'))}">${ico(d.sort === 'name' ? SORT_NAME_ICON : I.clock, 16, '#c6a15b', 1.8)}${esc(d.sort === 'name' ? t('sort_name') : t('sort_recent'))}</button>
        <input class="hub-field" type="search" data-act="q" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}" value="${esc(d.q)}" maxlength="60">
        <span class="hub-toolbar-gap" style="flex:1;min-width:8px"></span>
        <button type="button" class="hub-btn hub-sq" data-act="new-group" title="${esc(t('new_group'))}" aria-label="${esc(t('new_group'))}">${ico(I.group, 22)}</button>
        <button type="button" class="hub-btn hub-sq" data-act="create" title="${esc(t('create'))}" aria-label="${esc(t('create'))}">${ico(I.plus, 22)}</button>
        <button type="button" class="hub-btn hub-sq" data-act="import" title="${esc(t('import'))}" aria-label="${esc(t('import'))}">${ico(I.imp, 22)}</button>
    </div>
    ${closeBtns()}
    <div class="hub-deck-pop-slot">${renderDeckPopsHtml(d)}</div>
    <div class="hub-mist"></div>
    <div class="hub-deck-cards-slot">${renderDeckCardsHtml(shown, d)}</div>
    <div class="hub-deck-pager-slot">${renderDeckPagerHtml(pages, list.length, d)}</div>
    <div class="hub-deck-plaque-slot">${renderDeckPlaqueHtml(chosen)}</div>`;
}
