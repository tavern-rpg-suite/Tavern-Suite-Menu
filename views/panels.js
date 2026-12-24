import { PANEL_PER, HEARD_PER, CAL_GLYPHS } from '../constants.js';
import { ico, I, suitSvg, GIFT_BOX, SEAL_ICON, img } from '../icons.js';
import { rt, view, t, esc, clip, plain, safeUrl, avatarUrl, fmtDate, entityOf, recShown } from '../state.js';
import { roomsOf, hasPicture, roomPicture, groupPicture, membersOf, heardOpened, faceOf } from '../suite.js';

const tilt = (i, arr) => arr[i % arr.length];

export const heardId = (o, i) => String(o.id || ('h' + (o.at || 0) + '-' + i));

export function heardList(m) {
    const all = (m.heard || []).map((o, i) => ({ o, id: heardId(o, i) })).reverse();
    const tab = ['letter', 'door'].includes(view.htab) ? view.htab : 'all';
    return { all, tab, list: tab === 'all' ? all : all.filter(x => x.o.kind === tab) };
}

export function heardCard({ o, id }, i, opened) {
    const read = opened.has(id);
    const names = (Array.isArray(o.names) ? o.names : []).filter(Boolean);
    const faces = names.slice(0, 3).map(n => faceOf(n, 30)).join('');
    if (o.kind === 'letter') return `<button type="button" class="hub-btn hr-env${read ? ' read' : ''}" data-act="h-open" data-id="${esc(id)}" style="--tilt:${tilt(i, [-3, 2, -1.5, 3.5, -2.5, 1])}deg;animation-delay:${(i % 6) * 0.07}s" aria-label="${esc(t('letter'))}: ${esc(o.title || o.place || '')}">
        <span class="body"></span><span class="lace"></span><span class="flap"></span>
        <span class="post"><span>${esc(t('h_post'))}</span><b>№ ${esc(String(o.at || '·'))}</b></span>
        <span class="stampbox">${names.length ? faceOf(names[0], 46) : `<span class="pn-face" style="width:46px;height:46px">✉</span>`}</span>
        <span class="addr"><i>${esc(o.place ? t('h_from', { place: o.place }) : t('letter'))}</i><b>${esc(clip(o.title || t('h_untitled'), 60))}</b>${names.length ? `<span class="nms">${esc(names.join(' · '))}</span>` : ''}</span>
        <span class="seal${read ? ' broken' : ''}"><span class="h l"></span><span class="h r"></span>${ico(SEAL_ICON, 20, '#ffe2a8', 1.6)}</span>
        ${read ? '' : `<span class="new">${esc(t('h_sealed'))}</span>`}
    </button>`;
    return `<button type="button" class="hub-btn hr-door${read ? ' read' : ''}" data-act="h-open" data-id="${esc(id)}" style="animation-delay:${(i % 6) * 0.07}s" aria-label="${esc(t('door'))}: ${esc(o.place || '')}">
        <span class="arch"><span class="pnl a"></span><span class="pnl b"></span><span class="pnl c"></span><span class="pnl d"></span>
            <span class="knob"></span><span class="hole"></span><span class="glow"></span></span>
        <span class="plaque"><b>${esc(clip(o.place || t('door'), 26))}</b>${o.loc ? `<i>${esc(clip(o.loc, 30))}</i>` : ''}</span>
        <span class="who">${faces}</span>
        ${read ? '' : `<span class="new">${esc(t('h_voices'))}</span>`}
    </button>`;
}

export function heardReader(m) {
    const { all } = heardList(m);
    const x = all.find(y => y.id === view.hopen);
    if (!x) return '';
    const o = x.o;
    if (o.kind === 'letter') {
        const ps = (Array.isArray(o.paragraphs) ? o.paragraphs : []).map(String).filter(Boolean);
        const len = ps.join(' ').length;
        const cols = len > 2600 ? 3 : len > 1100 ? 2 : 1;
        return `<div class="hr-read letter" data-act="h-close">
            <div class="hr-crack"><span class="h l"></span><span class="h r"></span></div>
            <div class="hr-paper" data-stop2="1">
                <div class="from">${esc(t('letter'))}${o.place ? ' · ' + esc(o.place) : ''}${o.loc ? ' · ' + esc(o.loc) : ''}</div>
                ${o.title ? `<div class="tt">${esc(o.title)}</div>` : ''}
                <div class="fit" data-max="24" style="column-count:${cols}">${ps.map(p => `<p>${esc(p)}</p>`).join('')}${o.sign ? `<div class="sign">${esc(o.sign)}</div>` : ''}</div>
                <div class="who">${(o.names || []).slice(0, 5).map(n => faceOf(n, 30)).join('')}</div>
            </div>
            <button type="button" class="hub-btn hub-sq x hr-x" data-act="h-close" aria-label="${esc(t('close'))}">${ico(I.x, 22)}</button>
        </div>`;
    }
    const ls = (Array.isArray(o.lines) ? o.lines : []).filter(Boolean);
    const len = ls.reduce((a, l) => a + String(l.say || l.act || '').length, 0);
    return `<div class="hr-read door" data-act="h-close">
        <div class="hr-scene" data-stop2="1">
            <div class="hd">${ico('<circle cx="12" cy="8" r="4"></circle><path d="M10 11l-2 10h8l-2-10"></path>', 18, '#e8c882', 1.6)}<span>${esc(t('door'))}${o.place ? ' · ' + esc(o.place) : ''}${o.loc ? ' · ' + esc(o.loc) : ''}</span></div>
            <div class="fit" data-max="22" style="column-count:${len > 2400 ? 2 : 1}">${ls.map(l => l.say
                ? `<div class="ln">${faceOf(l.who, 38)}<div><b>${esc(l.who || '…')}</b><span>${esc(l.say)}</span></div></div>`
                : (l.act ? `<div class="act">${esc(l.act)}</div>` : '')).join('')}</div>
        </div>
        <span class="hr-hole"></span>
        <button type="button" class="hub-btn hub-sq x hr-x" data-act="h-close" aria-label="${esc(t('close'))}">${ico(I.x, 22)}</button>
    </div>`;
}

export function fitReader() {
    const el = rt.stageEl && rt.stageEl.querySelector('.hr-read .fit');
    if (!el) return;
    if (rt.isMobile) {
        el.style.fontSize = '';
        el.classList.add('over');
        return;
    }
    const max = Number(el.getAttribute('data-max')) || 22;
    const over = sz => { el.style.fontSize = sz + 'px'; return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1; };
    let lo = 14, hi = max, best = 14;
    if (!over(max)) best = max;
    else {
        while (lo <= hi) { const mid = (lo + hi) >> 1; if (over(mid)) hi = mid - 1; else { best = mid; lo = mid + 1; } }
    }
    el.classList.toggle('over', over(best));
    if (!rt.fitReaderFonts && document.fonts && document.fonts.status !== 'loaded') {
        rt.fitReaderFonts = true;
        document.fonts.ready.then(() => { rt.fitReaderFonts = false; if (rt.isOpen && view.hopen) fitReader(); });
    }
}

export function calCell(e, i) {
    const pic = safeUrl(e.portrait || '');
    const day = String(e.when || '').match(/\d{1,4}/);
    const rest = clip(String(e.when || '').replace(day ? day[0] : '', '').replace(/^[\s·,.-]+/, '').replace(/\s+([,.])/g, '$1').replace(/^[,.\s]+$/, ''), 30);
    const who = String(e.who || '').split(/\s*[,;]\s*/).filter(Boolean);
    return `<button type="button" class="hub-btn cal-cell${view.pzoom === i ? ' on' : ''}" data-act="p-zoom" data-i="${i}" style="--tilt:${tilt(i, [-4, 3, -2, 5, -3, 2])}deg;--nt:${tilt(i, [2, -2.5, 1.5, -1, 2.5, -1.8])}deg" aria-label="${esc(e.title || '')}">
        <span class="num">${day ? esc(day[0]) : '✦'}</span>
        ${rest ? `<span class="wd">${esc(rest)}</span>` : ''}
        <span class="stk">${pic ? img(pic) : (who.length ? faceOf(who[0], 64) : `<span class="glyph">${suitSvg(CAL_GLYPHS[i % 4], 40, 'rgba(143,29,44,.6)')}</span>`)}</span>
        <span class="note"><b>${esc(clip(e.title || '', 60))}</b>${e.where ? `<i>${esc(clip(e.where, 34))}</i>` : ''}</span>
    </button>`;
}

export function calZoom(e, i) {
    const pic = safeUrl(e.portrait || '');
    return `<div class="cal-zoom" data-act="p-zoom" data-i="${i}">
        <div class="card" data-stop2="1">
            <span class="tape"></span><span class="clip"></span>
            ${pic ? `<div class="ph">${img(pic)}</div>` : ''}
            <div class="wh">${esc(e.when || '')}</div>
            <div class="tt">${esc(e.title || '')}</div>
            ${e.where ? `<div class="pl">${ico('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle>', 15, '#8f1d2c', 1.8)}${esc(e.where)}</div>` : ''}
            ${e.what ? `<div class="tx">${esc(e.what)}</div>` : ''}
            ${e.who ? `<div class="who">${String(e.who).split(/\s*[,;]\s*/).filter(Boolean).slice(0, 6).map(n => faceOf(n, 30)).join('')}<span>${esc(e.who)}</span></div>` : ''}
        </div>
        <button type="button" class="hub-btn hub-sq x hr-x" data-act="p-zoom" data-i="${i}" aria-label="${esc(t('close'))}">${ico(I.x, 22)}</button>
    </div>`;
}

function buildPanelState() {
    const m = rt.model || {};
    const p = view.panel;
    let title = '', lead = '', items = [], renderItem, cls = p, unit = 1, tabs = '', over = '', calEv = null, tabCounts = null, htab = 'all';
    if (p === 'chronicle') {
        title = t('chronicle'); lead = t('p_chron_lead');
        items = m.chron || [];
        renderItem = (c, i) => `
            <div class="pn-note ${i % 2 ? 'r' : 'l'}" style="--tilt:${tilt(i, [-1.6, 1.2, -0.8, 1.8, -1.2])}deg;animation-delay:${(i % 6) * 0.06}s">
                <span class="pin"></span>
                <div class="who">${c.names.map(n => faceOf(n, 34)).join('')}<span class="nm">${esc(c.names.join(', '))}</span></div>
                <div class="tx">${esc(c.text)}</div>
                ${c.when ? `<span class="stamp">${esc(c.when)}</span>` : ''}
            </div>`;
        unit = PANEL_PER.chronicle;
    } else if (p === 'calendar') {
        title = t('calendar'); lead = t('p_cal_lead');
        calEv = (m.dy && Array.isArray(m.dy.events) ? m.dy.events : []).filter(Boolean).slice().sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
        items = calEv;
        renderItem = calCell;
        unit = PANEL_PER.calendar;
    } else if (p === 'heard') {
        title = t('heard'); lead = t('p_heard_lead');
        const hl = heardList(m);
        htab = hl.tab;
        const opened = heardOpened();
        items = hl.list;
        renderItem = (x, i) => heardCard(x, i, opened);
        unit = HEARD_PER;
        tabCounts = {
            all: hl.all.length,
            letter: hl.all.filter(x => x.o.kind === 'letter').length,
            door: hl.all.filter(x => x.o.kind === 'door').length,
        };
        tabs = `<div class="hr-tabs">${[['all', 'h_all'], ['letter', 'h_letters'], ['door', 'h_doors']].map(([k, l]) => `<button type="button" class="hub-btn hr-tab${hl.tab === k ? ' on' : ''}" data-act="h-tab" data-tab="${k}">${esc(t(l))}<span>${tabCounts[k]}</span></button>`).join('')}</div>`;
        over = view.hopen ? heardReader(m) : '';
    } else if (p === 'gifts') {
        title = t('gifts'); lead = t('p_gifts_lead');
        items = (m.dy && Array.isArray(m.dy.gifts) ? m.dy.gifts : []).filter(Boolean).reverse();
        renderItem = (g, i) => {
            const got = g.dir === '←';
            const pic = safeUrl(g.portrait || '');
            return `<div class="pn-tagwrap" style="--tilt:${tilt(i, [-4, 3, -2, 4.2, -3])}deg;animation-delay:${(i % 4) * 0.08}s"><div class="pn-swing"><span class="string"></span><div class="pn-tag${got ? ' got' : ''}">
                <span class="hole"></span>
                <div class="dir">${esc(got ? t('got') : t('gave'))}</div>
                ${pic ? `<div class="ph">${img(pic)}</div>` : `<div class="box">${GIFT_BOX(got)}</div>`}
                <div class="tt">${esc(g.item || '')}</div>
                ${g.who ? `<div class="who">${faceOf(g.who, 26)}<span>${esc(g.who)}</span></div>` : ''}
                ${g.why ? `<div class="tx">${esc(g.why)}</div>` : ''}
                ${g.when ? `<div class="wh">${esc(g.when)}</div>` : ''}
            </div></div></div>`;
        };
        unit = PANEL_PER.gifts;
    } else if (p === 'recent') {
        title = t('meetings'); lead = t('p_recent_lead');
        items = (m.rec || []).filter(recShown).map(r => ({ r, e: entityOf(r) })).filter(x => x.e).slice(0, 24);
        renderItem = ({ r, e }, i) => {
            const nm = e.kind === 'group' ? e.g.name : e.ch.name;
            const pic = e.kind === 'group' ? (groupPicture(e.g) || avatarUrl((membersOf(e.g)[0] || {}).avatar)) : avatarUrl(e.ch.avatar);
            const sn = rt.settings.snaps[r.file_id];
            const ms = clip((sn && sn.line) || plain(r.mes), 150);
            return `<button type="button" class="hub-btn pn-pola" data-act="open-recent" data-i="${i}" style="--tilt:${tilt(i, [-2.2, 1.6, -0.8, 2.4])}deg;animation-delay:${(i % 4) * 0.07}s">
                <span class="tape"></span>
                <span class="ph">${pic ? img(pic, '', nm) : ''}${e.kind === 'group' ? `<span class="grp">${ico(I.group, 16, '#ffe2a8')}</span>` : ''}</span>
                <span class="nm">${esc(nm)}</span>
                <span class="ms">${esc(ms)}</span>
                <span class="dt">${esc(fmtDate(r.last))}</span>
            </button>`;
        };
        unit = PANEL_PER.recent;
    } else if (p === 'rooms') {
        title = t('rooms'); lead = t('p_rooms_lead');
        items = roomsOf(m.ms).filter(r => hasPicture(r.sub));
        renderItem = (r, i) => `<button type="button" class="hub-btn hub-room" data-act="pick-room" data-i="${i}" title="${esc([r.map, r.loc || r.block, r.room].filter(Boolean).join(' · '))}" style="animation-delay:${(i % 8) * 0.04}s"><img class="ph" data-room="${i}" alt="" draggable="false"><span class="cap">${esc(r.room)}</span></button>`;
        unit = PANEL_PER.rooms;
    }
    const pages = Math.max(1, Math.ceil(items.length / unit));
    view.pp = Math.max(0, Math.min(pages - 1, view.pp || 0));
    const start = view.pp * unit;
    const shown = items.slice(start, start + unit).map((item, i) => renderItem(item, start + i));
    const key = [p, view.pp, view.htab || ''].join('|');
    let pageHtml;
    if (p === 'calendar') {
        const fill = Array.from({ length: Math.max(0, unit - shown.length) }, (_, k) => `<span class="cal-cell empty"><span class="glyph">${suitSvg(CAL_GLYPHS[(k + shown.length) % 4], 34, 'rgba(90,70,60,.22)')}</span></span>`);
        over = view.pzoom != null && calEv[view.pzoom] ? calZoom(calEv[view.pzoom], view.pzoom) : '';
        pageHtml = `<div class="cal-desk">
            <div class="cal-sticky"><span class="clip"></span><b>${esc(t('cal_sticky'))}</b><span>${esc(t('cal_count', { n: calEv.length }))}</span></div>
            <div class="cal-stand"></div>
            <div class="cal-board">
                <div class="cal-rings">${'<i></i>'.repeat(26)}</div>
                <div class="cal-sheet" data-page="${view.pp}">
                    <div class="cal-band"><span>${esc(t('cal_leaf', { n: view.pp + 1, of: pages }))}</span></div>
                    <div class="cal-grid">${shown.join('')}${fill.join('')}</div>
                </div>
            </div>
        </div>`;
    } else {
        pageHtml = shown.length ? (p === 'chronicle' ? `<div class="pn-thread">${shown.join('')}</div>` : shown.join('')) : `<div class="pn-none">${esc(t(p === 'heard' && view.htab && view.htab !== 'all' ? 'h_none' : 'empty'))}</div>`;
    }
    const pager = pages > 1 ? `<div class="pn-pager">
        <button type="button" class="hub-btn hub-arrow l" data-act="pp" data-dir="-1" aria-label="${esc(t('prev'))}" ${view.pp > 0 ? '' : 'disabled'}>${ico(I.left, 30, '#e8c882', 2)}</button>
        <div class="pn-dots">${pages <= 20 ? Array.from({ length: pages }, (_, n) => `<button type="button" class="hub-btn hub-dot${n === view.pp ? ' on' : ''}" data-act="pp-go" data-n="${n}" aria-label="${esc(t('page', { n: n + 1 }))}"></button>`).join('') : ''}<span>${view.pp + 1} / ${pages}</span></div>
        <button type="button" class="hub-btn hub-arrow r" data-act="pp" data-dir="1" aria-label="${esc(t('next'))}" ${view.pp < pages - 1 ? '' : 'disabled'}>${ico(I.right, 30, '#e8c882', 2)}</button>
    </div>` : '';
    return { p, title, lead, cls, tabs, pageHtml, pager, over, key, htab, tabCounts };
}

export function renderPanel() {
    const s = buildPanelState();
    const still = s.key === rt.lastPnKey;
    rt.lastPnKey = s.key;
    rt.lastPanelName = s.p;
    return `<div class="hub-veil pn${still ? ' still' : ''}" data-act="panel-close">
        <div class="pn-wrap" role="dialog" aria-label="${esc(s.title)}" data-stop="1">
            <div class="pn-head"><div class="pn-banner hub-ribbon">${esc(s.title)}</div><div class="pn-lead">${esc(s.lead)}</div>${s.tabs}</div>
            <button type="button" class="hub-btn hub-sq pn-x x" data-act="panel-close" aria-label="${esc(t('close'))}">${ico(I.x, 22)}</button>
            <div class="pn-page ${s.cls}" data-page="${view.pp}">${s.pageHtml}</div>
            <div class="pn-pager-slot">${s.pager}</div>
            <div class="pn-over-slot">${s.over}</div>
        </div></div>`;
}

export function patchPanel(panelSlot) {
    const veil = panelSlot && panelSlot.querySelector('.hub-veil.pn');
    const pageEl = panelSlot && panelSlot.querySelector('.pn-page');
    const pagerSlot = panelSlot && panelSlot.querySelector('.pn-pager-slot');
    const overSlot = panelSlot && panelSlot.querySelector('.pn-over-slot');
    if (!veil || !pageEl || !pagerSlot || !overSlot) return false;

    const s = buildPanelState();
    const pageChanged = s.key !== rt.lastPnKey;
    rt.lastPnKey = s.key;

    veil.classList.add('veil-still');

    if (s.p === 'heard') {
        panelSlot.querySelectorAll('.hr-tab').forEach(btn => {
            const k = btn.getAttribute('data-tab');
            btn.classList.toggle('on', k === s.htab);
            const cnt = btn.querySelector('span');
            if (cnt && s.tabCounts && k in s.tabCounts) cnt.textContent = s.tabCounts[k];
        });
    }

    if (pageChanged || s.p === 'recent') {
        veil.classList.toggle('still', !pageChanged);
        pageEl.setAttribute('data-page', String(view.pp));
        pageEl.innerHTML = s.pageHtml;
        pageEl.classList.toggle('swapping', pageChanged);
        pagerSlot.innerHTML = s.pager;
        overSlot.innerHTML = s.over;
        return { pageChanged: true };
    }

    // Same page & tab: update only overlay and read/selected state in-place!
    veil.classList.add('still');
    if (s.p === 'heard') {
        const opened = heardOpened();
        pageEl.querySelectorAll('[data-act="h-open"]').forEach(card => {
            const id = card.getAttribute('data-id');
            if (!opened.has(id)) return;
            card.classList.add('read');
            const seal = card.querySelector('.seal');
            if (seal) seal.classList.add('broken');
            const badge = card.querySelector('.new');
            if (badge) badge.remove();
        });
    } else if (s.p === 'calendar') {
        pageEl.querySelectorAll('.cal-cell[data-act="p-zoom"]').forEach(cell => {
            cell.classList.toggle('on', Number(cell.getAttribute('data-i')) === view.pzoom);
        });
    }
    overSlot.innerHTML = s.over;
    return { pageChanged: false };
}

export function hydrateRooms() {
    const rs = roomsOf(rt.model && rt.model.ms).filter(r => hasPicture(r.sub));
    rt.stageEl.querySelectorAll('img[data-room]').forEach(async el => {
        const r = rs[Number(el.getAttribute('data-room'))];
        if (!r) return;
        const u = (typeof r.sub.image === 'string' && r.sub.image) ? await roomPicture(r.sub) : safeUrl('/thumbnail?type=bg&file=' + encodeURIComponent(r.sub.bgFile));
        if (u && el.isConnected) el.src = u;
    });
}
