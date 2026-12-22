import { getContext } from '../../../../extensions.js';
import { DIARY_TABS, BOOK_LINES, BOOK_CHARS } from '../constants.js';
import { ico, I, GEM, HEART_ON, HEART_OFF, GIFT_BOX, BOOK_CORNER, FLOURISH, img } from '../icons.js';
import { rt, view, t, esc, clip, same, plain, safeUrl, thumbUrl } from '../state.js';
import { hereRoom, whereText, hasPicture, roomPicture, faceOf, chunkText } from '../suite.js';
import { closeBtns } from '../host.js';

const linesOf = (txt, w) => Math.max(1, Math.ceil(String(txt || '').length / (w || BOOK_CHARS)));

export function diaryItems(dy, tab) {
    if (!dy) return [];
    const by = (arr, k) => (Array.isArray(arr) ? arr : []).filter(Boolean).slice().sort((a, b) => (Number(b[k]) || 0) - (Number(a[k]) || 0));
    if (tab === 'entries') return by(dy.entries, 'ts');
    if (tab === 'events') return by(dy.events, 'ts');
    if (tab === 'people') return (Array.isArray(dy.npcs) ? dy.npcs : []).filter(n => n && n.name);
    if (tab === 'gifts') return (Array.isArray(dy.gifts) ? dy.gifts : []).filter(Boolean).slice().reverse();
    if (tab === 'summary') return dy.summary ? [{ text: String(dy.summary) }] : [];
    return [];
}

export function diaryBlocks(tab, x) {
    const pic = safeUrl(x && x.portrait || '');
    const photo = pic ? `<span class="bk-photo" style="--tilt:${(String(x.id || x.name || x.title || '').length % 2) ? 3 : -3}deg">${img(pic)}<i></i></span>` : '';
    const out = [];
    const body = (text, head, headLines, extra) => {
        const chunks = chunkText(text, 470);
        chunks.forEach((c, i) => {
            const first = i === 0;
            out.push({
                lines: (first ? headLines : 1) + linesOf(c) + (first && photo ? 2 : 0) + 1,
                html: `<div class="bk-rec${first ? '' : ' cont'}">${first ? photo + head : `<div class="bk-cont">${esc(t('bk_cont'))}</div>`}<div class="bk-tx${first && tab === 'entries' ? ' drop' : ''}">${esc(c)}</div>${first && extra ? extra : ''}</div>`,
            });
        });
    };
    if (tab === 'entries') {
        body(x.text, `<div class="bk-date">${esc(x.date || '')}</div>${x.loc || x.weather || x.mood ? `<div class="bk-meta">${esc([x.loc, x.weather, x.mood].filter(Boolean).join(' · '))}</div>` : ''}`, 3);
    } else if (tab === 'events') {
        body(x.what, `<div class="bk-date">${esc(x.when || '')}</div><div class="bk-h">${esc(x.title || '')}</div>${x.where ? `<div class="bk-meta">${esc(x.where)}</div>` : ''}`, 4,
            x.who ? `<div class="bk-who">${String(x.who).split(/\s*[,;]\s*/).filter(Boolean).slice(0, 5).map(n => faceOf(n, 24)).join('')}<span>${esc(x.who)}</span></div>` : '');
    } else if (tab === 'people') {
        const tr = typeof x.trust === 'number' ? Math.max(0, Math.min(100, Math.round(x.trust))) : null;
        const ch = (getContext().characters || []).find(c => same(c.name, x.name));
        const face = pic || (ch ? thumbUrl(ch.avatar) : '');
        const head = `<div class="bk-person">${face ? `<span class="bk-oval">${img(face, '', x.name)}</span>` : `<span class="bk-oval none">${esc(String(x.name).slice(0, 1).toUpperCase())}</span>`}
            <div><div class="bk-h">${esc(x.name)}</div>${x.role ? `<div class="bk-meta">${esc(x.role)}</div>` : ''}${tr !== null ? `<div class="hub-hearts sm">${Array.from({ length: 5 }, (_, i) => i < Math.round(tr / 20) ? HEART_ON : HEART_OFF).join('')}</div>` : ''}</div></div>`;
        const text = [x.note, x.met ? `${t('f_met')}: ${x.met}` : '', x.look ? `${t('f_look')}: ${x.look}` : ''].filter(Boolean).join('\n');
        const chunks = chunkText(text, 470);
        chunks.forEach((c, i) => out.push({ lines: (i ? 1 : 5) + linesOf(c) + 1, html: `<div class="bk-rec${i ? ' cont' : ''}">${i ? `<div class="bk-cont">${esc(t('bk_cont'))} · ${esc(x.name)}</div>` : head}<div class="bk-tx">${esc(c)}</div></div>` }));
    } else if (tab === 'gifts') {
        out.push({ lines: 4 + linesOf(x.why), html: `<div class="bk-rec bk-gift">${photo}<div class="bk-date">${esc(x.dir === '←' ? t('got') : t('gave'))}${x.when ? ' · ' + esc(x.when) : ''}</div><div class="bk-h">${GIFT_BOX(x.dir === '←').replace('width="64" height="64"', 'width="30" height="30"')}${esc(x.item || '')}</div>${x.who ? `<div class="bk-who">${faceOf(x.who, 24)}<span>${esc(x.who)}</span></div>` : ''}${x.why ? `<div class="bk-tx">${esc(x.why)}</div>` : ''}</div>` });
    } else {
        chunkText(x.text, 820).forEach((c, i) => out.push({ lines: BOOK_LINES, html: `<div class="bk-rec bk-sum"><div class="bk-tx${i ? '' : ' illum'}">${esc(c)}</div></div>` }));
    }
    return out;
}

export function diaryPages(dy, tab) {
    const pages = [];
    let cur = [], used = 0;
    diaryItems(dy, tab).forEach(x => diaryBlocks(tab, x).forEach(b => {
        if (used + b.lines > BOOK_LINES && cur.length) { pages.push(cur); cur = []; used = 0; }
        cur.push(b.html); used += b.lines;
    }));
    if (cur.length) pages.push(cur);
    return pages;
}

export function renderDiary() {
    const m = rt.model || {};
    const dy = m.dy;
    const tab = DIARY_TABS.includes(view.dtab) ? view.dtab : 'entries';
    const pages = diaryPages(dy, tab);
    const spreads = Math.max(1, Math.ceil(pages.length / 2));
    view.dpage = Math.max(0, Math.min(spreads - 1, view.dpage || 0));
    const left = pages[view.dpage * 2] || null, right = pages[view.dpage * 2 + 1] || null;
    const who = m.ent ? (m.ent.kind === 'group' ? m.ent.g.name : m.ent.ch.name) : '';
    const turn = view.dturn > 0 ? ' turn-next' : view.dturn < 0 ? ' turn-prev' : '';
    view.dturn = 0;
    const blank = `<div class="bk-blank">❦<div>${esc(pages.length ? t('bk_end') : t('empty'))}</div></div>`;
    const pager = spreads > 1 ? `<div class="bk-pager">
        <button type="button" class="hub-btn hub-arrow l" data-act="d-page" data-dir="-1" style="left:40px" aria-label="${esc(t('prev'))}" ${view.dpage > 0 ? '' : 'disabled'}>${ico(I.left, 30, '#e8c882', 2)}</button>
        <div class="bk-count">${esc(t('bk_spread', { p: view.dpage + 1, n: spreads }))}</div>
        <button type="button" class="hub-btn hub-arrow r" data-act="d-page" data-dir="1" style="right:40px" aria-label="${esc(t('next'))}" ${view.dpage < spreads - 1 ? '' : 'disabled'}>${ico(I.right, 30, '#e8c882', 2)}</button>
    </div>` : '';
    return `
    <button type="button" class="hub-btn hub-back" data-act="home">${ico(I.left, 18, '#c6a15b', 2)}${esc(t('back_menu'))}</button>
    ${closeBtns()}
    <div class="hub-book${turn}">
        <div class="cover"><span class="c tl">${BOOK_CORNER}</span><span class="c tr">${BOOK_CORNER}</span><span class="c bl">${BOOK_CORNER}</span><span class="c br">${BOOK_CORNER}</span></div>
        <div class="edges"></div>
        <div class="pg l hub-paper">
            <div class="ph">${esc(t('diary'))}${who ? ` · ${esc(who)}` : ''}</div>${FLOURISH}
            <div class="bk-body">${left ? left.join('') : blank}</div>
            <div class="pn">— ${view.dpage * 2 + 1} —</div>
        </div>
        <div class="pg r hub-paper">
            <div class="ph">${esc(t('d_' + tab))}</div>${FLOURISH}
            <div class="bk-body">${right ? right.join('') : (left ? blank : '')}</div>
            <div class="pn">— ${view.dpage * 2 + 2} —</div>
            ${view.dpage < spreads - 1 ? `<button type="button" class="hub-btn bk-corner" data-act="d-page" data-dir="1" aria-label="${esc(t('next'))}"></button>` : ''}
        </div>
        <div class="spine"></div>
        <div class="tabs">${DIARY_TABS.map((k, i) => `<button type="button" class="hub-btn hub-btab${k === tab ? ' on' : ''}" data-act="d-tab" data-tab="${k}" style="top:${40 + i * 74}px">${esc(t('d_' + k))}</button>`).join('')}</div>
        <div class="ribbon"></div><div class="ribbon r2"></div>
    </div>
    ${pager}
    <div class="hub-ds-actions" style="left:auto;right:60px;bottom:20px"><button type="button" class="hub-btn hub-plain" data-act="diary-ext">${esc(t('open_in_ext', { name: 'RPG Diary' }))}</button></div>`;
}

export function renderMapPage() {
    const m = rt.model || {};
    const ms = m.ms;
    const maps = ms && Array.isArray(ms.maps) ? ms.maps.map((x, i) => ({ x, i })).filter(o => o.x) : [];
    if (!maps.some(o => o.i === view.mmap)) view.mmap = maps.length ? (maps.find(o => ms.hereMap && o.x.id === ms.hereMap) || maps[0]).i : 0;
    const map = maps.find(o => o.i === view.mmap);
    const here = hereRoom(ms);
    const where = ms && ms.where ? Object.entries(ms.where).filter(([, w]) => w && w.kind) : [];
    const peopleIn = (mp, r) => where.filter(([, w]) => w.kind === 'room' && w.room === r.room && (!w.loc || w.loc === r.loc) && (!w.map || !mp.id || w.map === mp.id)).map(([n]) => n);
    const rooms = [];
    const tree = map ? (map.x.blocks || []).filter(Boolean).map(b => `<div class="blk">${esc(b.name || '')}</div>` + (b.locations || []).filter(Boolean).map(l => `<div class="loc">${esc(l.name || '')}</div>` + (l.sublocs || []).filter(sb => sb && sb.name).map(sb => {
        const r = { map: map.x.name, mapId: map.x.id, block: String(b.name || ''), loc: String(l.name || ''), room: String(sb.name), sub: sb };
        const k = rooms.push(r) - 1;
        const isHere = here && here.sub === sb;
        const n = peopleIn(map.x, r).length;
        if (view.mroom == null && isHere) view.mroom = k;
        return `<button type="button" class="hub-btn hub-mroom${view.mroom === k ? ' on' : ''}" data-act="m-room" data-i="${k}">${isHere ? GEM : '<span class="dot"></span>'}<span class="nm">${esc(sb.name)}</span>${n ? `<span class="n">${n}</span>` : ''}${sb.locked ? ico('<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>', 14, '#8a6a4a', 1.8) : ''}</button>`;
    }).join('')).join('')).join('') : '';
    if (view.mroom == null || !rooms[view.mroom]) view.mroom = rooms.length ? 0 : null;
    const sel = view.mroom != null ? rooms[view.mroom] : null;
    const inRoom = sel ? peopleIn(map.x, sel).concat(here && sel.sub === here.sub ? [t('you')] : []) : [];
    return `
    <button type="button" class="hub-btn hub-back" data-act="home">${ico(I.left, 18, '#c6a15b', 2)}${esc(t('back_menu'))}</button>
    ${closeBtns()}
    <div class="hub-mtree hub-paper">
        <div class="hub-inner"></div>
        ${maps.length > 1 ? `<div class="mtabs">${maps.map(o => `<button type="button" class="hub-btn hub-tab${o.i === view.mmap ? ' on' : ''}" data-act="m-map" data-i="${o.i}">${esc(o.x.name || '—')}</button>`).join('')}</div>` : `<div class="mt">${esc(map ? map.x.name || t('map') : t('map'))}</div>`}
        <div class="list">${tree || `<div class="hub-empty">${esc(t('empty'))}</div>`}</div>
    </div>
    ${sel ? `
    <div class="hub-mview">
        <div class="frame"><img class="ph" data-mroom="1" alt="" draggable="false">${hasPicture(sel.sub) ? '' : `<div class="nopic">${ico(I.frame, 48, 'rgba(233,223,204,.35)', 1.2)}</div>`}</div>
        <div class="cap">
            <div class="path">${esc([sel.map, sel.block, sel.loc].filter(Boolean).join(' · '))}</div>
            <div class="tt">${esc(sel.room)}</div>
            ${sel.sub.desc ? `<div class="desc">${esc(clip(plain(sel.sub.desc), 600))}</div>` : ''}
            ${inRoom.length ? `<div class="here"><span>${esc(t('here_now'))}</span> ${inRoom.map(n => `<b>${esc(n)}</b>`).join(', ')}</div>` : ''}
        </div>
    </div>` : ''}
    <div class="hub-mwho">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:13px;letter-spacing:0.18em;color:#6b4a2c">${esc(t('where_now'))}</span></div>
        ${where.length ? where.slice(0, 9).map(([n, w]) => `<div class="r"><span style="font-weight:700">${esc(n)}</span><span>${esc(whereText(w) || '—')}</span></div>`).join('') : `<div class="r"><i>${esc(t('empty'))}</i></div>`}
    </div>
    <div class="hub-ds-actions" style="left:auto;right:60px;bottom:30px"><button type="button" class="hub-btn hub-plain" data-act="map-ext">${esc(t('open_in_ext', { name: 'RPG Map' }))}</button></div>`;
}

export async function hydrateMapRoom() {
    const el = rt.stageEl && rt.stageEl.querySelector('img[data-mroom]');
    if (!el || !rt.model || !rt.model.ms) return;
    const ms = rt.model.ms;
    const map = ms.maps && ms.maps[view.mmap];
    if (!map) return;
    const rooms = [];
    (map.blocks || []).filter(Boolean).forEach(b => (b.locations || []).filter(Boolean).forEach(l => (l.sublocs || []).filter(sb => sb && sb.name).forEach(sb => rooms.push(sb))));
    const sub = rooms[view.mroom];
    const u = await roomPicture(sub);
    if (u && el.isConnected) { el.src = u; el.classList.add('on'); }
}
