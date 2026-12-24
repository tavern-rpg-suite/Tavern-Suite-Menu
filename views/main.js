import { getContext } from '../../../../extensions.js';
import { SUITS, RANKS, ico, I, RABBIT, GEM, SPARK, suitSvg, MEDAL_RING, MOTES, CARD_BACK, img } from '../icons.js';
import { rt, view, t, esc, clip, avatarUrl, thumbUrl, msgs, fmtDate, isShown } from '../state.js';
import {
    hasMap, hasDiary, hasCodex, hasDungeons, dungeonsOf, isOff,
    phoneHere, phoneUnread, whereOf, whereText,
} from '../suite.js';
import { closeBtns } from '../host.js';

export const medal = (act, icon, label, hot) => `
    <button type="button" class="hub-btn hub-medal${hot ? ' hot' : ''}" data-act="${act}">
        <span class="disc">${ico(icon, 28, '#f6ead2')}</span>
        <span class="lbl hub-ribbon">${esc(label)}</span>
        ${hot ? '<span class="gem"></span>' : ''}
    </button>`;

export function playCard(ch, name) {
    const chars = getContext().characters || [];
    const idx = Math.max(0, chars.findIndex(c => c.avatar === ch.avatar));
    const suit = SUITS[idx % 4], rank = RANKS[idx % 4], red = suit === 'heart' || suit === 'diamond';
    const col = red ? '#8f1d2c' : '#1b1418';
    return `<div class="face">
        <div class="idx" style="left:14px;top:10px;color:${col}">${rank}${suitSvg(suit, 18, col)}</div>
        <div class="idx" style="right:14px;bottom:10px;transform:rotate(180deg);color:${col}">${rank}${suitSvg(suit, 18, col)}</div>
        <div class="pic">${img(avatarUrl(ch.avatar), '', name)}</div>
        <div class="nm hub-ribbon">${esc(clip(name, 24))}</div>
    </div>`;
}

export function renderMain() {
    const m = rt.model;
    if (!m) return closeBtns();
    const f = m.focus;
    const name = f ? f.name : (m.ent && m.ent.kind === 'group' ? m.ent.g.name : '');
    const plateWhere = (f && whereText(whereOf(m.ms, f.name))) || (m.here ? [m.here.room, m.here.loc || m.here.block].filter(Boolean).join(' · ') : '') || (m.scene && m.scene.location) || '';
    const trust = m.npc && typeof m.npc.trust === 'number' ? Math.max(0, Math.min(100, Math.round(m.npc.trust))) : null;
    const line = m.lines.length ? m.lines[view.line % m.lines.length] : '';
    const actor = !f ? '' : m.sprite ? `
        <div class="hub-rim"></div>
        <button type="button" class="hub-btn hub-sprite-btn" data-act="talk" aria-label="${esc(name)}">
            <div class="hub-sprite">${img(m.sprite, 'sp-cur', name)}</div>
        </button>` : `
        <div class="hub-rim" style="top:100px;height:660px"></div>
        <button type="button" class="hub-btn hub-play-btn" data-act="talk" aria-label="${esc(name)}">
            <div class="hub-play">
                <div class="back b1">${CARD_BACK}</div>
                <div class="back b2">${CARD_BACK}</div>
                ${playCard(f, name)}
            </div>
        </button>`;
    const bubble = line ? `
        <div class="hub-bubble${m.sprite ? '' : ' low'}" role="status">
            <div class="who">${esc(clip(m.speaker || name, 30))}</div>
            <div class="say">${esc(line)}</div>
            ${m.lines.length > 1 ? `<div class="more">${(view.line % m.lines.length) + 1} / ${m.lines.length}</div>` : ''}
            <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true">${m.sprite ? '<path d="M0 0 L22 14 L0 12 Z" fill="#ece0c6" stroke="#a8844f"></path>' : '<path d="M0 16 L22 2 L0 4 Z" fill="#ece0c6" stroke="#a8844f"></path>'}</svg>
        </div>` : '';

    const counters = [];
    if (m.scene && (m.scene.date || m.scene.time)) {
        const when = [m.scene.date, m.scene.time].filter(Boolean).join(' · ');
        counters.push(`<div class="hub-counter hub-counter--when" title="${esc(when)}">${ico(I.clock, 24, rt.settings.accent)}<span>${esc(clip(when, 44))}</span></div>`);
    }
    if (phoneHere()) counters.push(`<button type="button" class="hub-btn hub-counter" data-act="phone" title="${esc(t('phone'))}" ${m.chatId ? '' : 'disabled'}>${ico(I.mail, 24, rt.settings.accent)}<span>${esc(t('letters', { n: phoneUnread() }))}</span></button>`);
    if (hasMap() && m.ms && !isOff('rpg_map_engine')) counters.push(`<button type="button" class="hub-btn hub-counter" data-act="heard" title="${esc(t('heard'))}">${ico(I.key, 24, rt.settings.accent)}<span>${esc(t('secrets', { n: m.heard.length }))}</span></button>`);

    const seen = (m.chatId && rt.settings.seen[m.chatId]) || {};
    const medals = [];
    if (hasDiary()) medals.push(medal('calendar', I.cal, t('calendar'), false));
    if (hasMap()) medals.push(medal('heard', I.ear, t('heard'), m.heard.length > (seen.heard || 0)));
    if (hasDiary()) medals.push(medal('gifts', I.gift, t('gifts'), false));

    const ctx = getContext();
    const chars = ctx.characters || [];
    const deckN = chars.filter(c => isShown('c:' + c.avatar)).length + (ctx.groups || []).filter(g => isShown('g:' + g.id)).length;
    const deckFaces = chars.filter(c => (!f || c.avatar !== f.avatar) && isShown('c:' + c.avatar)).sort((a, b) => (Number(b.date_last_chat) || 0) - (Number(a.date_last_chat) || 0)).slice(0, 5);
    const slideSeconds = 3.5;
    const slideAt = ((Date.now() - rt.slideStart) / 1000) % Math.max(1, deckFaces.length * slideSeconds);
    const from = m.here ? (m.here.loc || m.here.block || m.here.map) : (m.scene && m.scene.location) || '';
    const to = m.here ? m.here.room : '';
    const stubTop = (m.scene && m.scene.date) || fmtDate(m.rec[0] && m.rec[0].last) || '';
    const stubMid = m.scene && m.scene.day ? t('day_n', { n: m.scene.day }) : (m.items ? msgs(m.items) : '');
    const idx = f ? chars.findIndex(c => c.avatar === f.avatar) : -1;
    const dyStats = m.dy ? [m.dy.entries && m.dy.entries.length ? t('entries_n', { n: m.dy.entries.length }) : '', m.dy.events && m.dy.events.length ? t('events_n', { n: m.dy.events.length }) : '', m.dy.gifts && m.dy.gifts.length ? t('gifts_n', { n: m.dy.gifts.length }) : ''].filter(Boolean) : [];
    const whereN = m.ms && m.ms.where ? Object.values(m.ms.where).filter(w => w && (w.kind === 'room' || w.kind === 'away')).length : 0;
    const mapCap = [m.here && (m.here.loc || m.here.block), t('who_where')].filter(Boolean).join(' · ');
    const dng = f ? dungeonsOf(f.name) : null;
    const dngHero = dng && Array.isArray(dng.heroes) ? dng.heroes.filter(h => h && h.img).sort((a, b) => (b.rar || 4) - (a.rar || 4))[0] : null;
    const dngArt = dngHero ? String(dngHero.img) : '';
    const dngCap = !hasDungeons() ? t('dng_cap') : !dng || !dng.forged ? t('dng_unforged') : t('dng_stats', { n: (dng.heroes || []).length, s: (dng.heroes || []).filter(h => h && h.rar === 5).length });
    const ch1 = m.chron[0], ch2 = m.chron[1];
    const chronLine = c => c ? `${c.names.join(', ')}: ${c.text}` : '';
    const noChat = !m.chatId;
    /* "15:30 → 15:50" is split so the arrow never falls off at the edge of the tile */
    const chronTime = String(m.scene?.time || '').trim();
    const timeRange = chronTime.match(/^(\d{1,2}:\d{2})\s*(?:→|->|–|—|-|to)\s*(\d{1,2}:\d{2})$/i);
    const chronTimeHtml = timeRange
        ? `<span class="clock-line">${esc(timeRange[1])} <span class="clock-arrow">→</span> ${esc(timeRange[2])}</span>`
        : `<span class="clock-line">${esc(clip(chronTime, 12))}</span>`;

    return `
    <div class="hub-rays"></div>
    <div class="hub-actor">${actor}</div>
    <div class="hub-wisp" style="left:160px;bottom:120px;width:700px;height:140px;background:radial-gradient(ellipse at 50% 50%,rgba(200,185,210,0.22) 0%,rgba(200,185,210,0) 65%);animation-duration:16s"></div>
    <div class="hub-wisp" style="left:220px;bottom:40px;width:620px;height:120px;background:radial-gradient(ellipse at 50% 50%,rgba(143,29,44,0.22) 0%,rgba(143,29,44,0) 65%);animation-duration:22s;animation-delay:-8s"></div>
    ${MOTES}
    ${bubble}
    ${f || name ? `<div class="hub-plate">
        <div class="hub-medal-ring">${MEDAL_RING}<div class="face">${f ? img(thumbUrl(f.avatar), '', name) : ''}</div></div>
        <div class="hub-plate-info" style="display:flex;flex-direction:column;gap:3px;min-width:220px;max-width:330px">
            <div class="nm hub-ell">${esc(name)}</div>
            ${plateWhere ? `<div class="where hub-ell">${esc(plateWhere)}</div>` : ''}
            ${trust !== null ? `<div style="display:flex;align-items:center;gap:8px"><div class="hub-bar"><i style="width:${trust}%"></i></div><span style="font-size:13px;color:#cbbca4">${trust}</span></div>` : ''}
        </div>
    </div>` : ''}
    ${counters.length ? `<div class="hub-counters">${counters.join('')}</div>` : ''}
    ${closeBtns(`${phoneHere() ? `<button type="button" class="hub-btn hub-sq" data-act="phone" aria-label="${esc(t('phone'))}" title="${esc(t('phone'))}" ${noChat ? 'disabled' : ''}>${ico(I.phone, 22)}${phoneUnread() ? `<span class="hub-badge">${phoneUnread() > 9 ? '9+' : phoneUnread()}</span>` : ''}</button>` : ''}
        <button type="button" class="hub-btn hub-sq" data-act="settings" aria-label="${esc(t('settings'))}" title="${esc(t('settings'))}">${ico(I.gear, 22)}</button>`)}
    ${medals.length ? `<div class="hub-medals">${medals.join('')}</div>` : ''}
    <div class="hub-col">
        <div class="hub-star" style="left:-14px;top:6px">${SPARK(16)}</div>
        <div class="hub-star" style="left:250px;top:168px;animation-delay:-1.4s">${SPARK(12)}</div>
        <div class="hub-star" style="left:540px;top:410px;animation-delay:-2.2s">${SPARK(14)}</div>

        <button type="button" class="hub-btn hub-tile hub-cta hub-ticket" data-act="continue" aria-label="${esc(t('continue'))}" ${noChat ? 'disabled' : ''} title="${esc([from, to].filter(Boolean).join(' · '))}">
            <div class="main hub-paper hub-cut">
                <div class="hub-inner"></div>
                <div style="display:flex;align-items:center;gap:12px">${GEM}<span class="go">${esc(t('continue'))}</span>${GEM}</div>
                ${from || to ? `
                <div class="sub" style="display:flex;gap:14px">${from ? `<span>· ${esc(t('place'))} ·</span>` : ''}${from && to ? '<span style="width:48px"></span>' : ''}${to ? `<span>· ${esc(t('room'))} ·</span>` : ''}</div>
                <div class="route">${from ? `<span class="stop">${esc(from)}</span>` : ''}${from && to ? '<svg width="40" height="14" viewBox="0 0 40 14" aria-hidden="true"><path d="M2 2l6 5-6 5M14 2l6 5-6 5M26 2l6 5-6 5" stroke="#8f1d2c" stroke-width="2.4" fill="none"></path></svg>' : ''}${to ? `<span class="stop">${esc(to)}</span>` : ''}</div>` : `<div class="sub">${esc(noChat ? t('no_chat') : name)}</div>`}
            </div>
            <div class="stub">
                <small>${esc(stubTop)}</small>
                ${stubMid ? `<b>${esc(stubMid)}</b>` : '<span></span>'}
                <em>${esc(t('enter'))}</em>
            </div>
        </button>

        <button type="button" class="hub-btn hub-tile hub-deckcard" data-act="deck" aria-label="${esc(t('deck'))}">
            <div class="sheet hub-paper" style="transform:rotate(-9deg) translate(-8px,6px);opacity:.85"></div>
            <div class="sheet hub-paper" style="transform:rotate(-4deg) translate(-3px,2px);opacity:.92"></div>
            <div class="top hub-paper hub-cut">
                <div class="hub-inner"></div>
                <span class="hub-ribbon" style="padding:4px 22px;background:#c9a46a;color:#3a1a14;font-family:var(--f-title);font-size:20px;border:1px solid #8a6a3a">${esc(t('deck'))}</span>
                <div class="slides">${deckFaces.length < 2 ? (deckFaces[0] ? img(thumbUrl(deckFaces[0].avatar)) : ico(I.cards, 52)) : `<div class="slide-track" style="--slide-time:${deckFaces.length * slideSeconds}s;--slide-count:${deckFaces.length};animation-delay:${-slideAt}s">${deckFaces.map(c => img(thumbUrl(c.avatar))).join('')}</div>`}</div>
                <span style="margin-top:auto;font-size:11px;letter-spacing:0.18em;color:#6b4a2c">${esc(t('deck_cap', { n: deckN }))}</span>
            </div>
        </button>

        <button type="button" class="hub-btn hub-tile hub-folder${f ? '' : ' off'}" data-act="dossier" aria-label="${esc(t('dossier'))}">
            <div class="tab"></div>
            <div class="body hub-paper">
                <div class="hub-inner"></div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start">
                    <div style="display:flex;flex-direction:column;min-width:0">
                        <span style="font-size:12px;letter-spacing:0.2em;color:#6b4a2c">${esc(t('case_no', { n: idx >= 0 ? idx + 1 : '—' }))}</span>
                        <span style="font-family:var(--f-title);font-size:30px;color:#3a1a14;line-height:1.1">${esc(t('dossier'))}</span>
                    </div>
                    <span class="hub-stamp">${esc(t('secret'))}</span>
                </div>
                <div class="hub-ell" style="margin-top:8px;font-size:13px;color:#5a3a24">${esc([f ? f.name : '', ...dyStats].filter(Boolean).join(' · '))}</div>
            </div>
        </button>

        <button type="button" class="hub-btn hub-tile hub-small hub-dng${hasDungeons() && f ? '' : ' off'}" data-act="dungeons" aria-label="${esc(t('dng'))}" title="${esc(!hasDungeons() ? t('not_installed', { name: 'RPG Dungeons' }) : isOff('rpg_dungeons') ? t('module_off', { name: 'RPG Dungeons' }) : t('dng'))}">
            <div class="card hub-cut">
                ${dngArt ? `<img class="art" data-dng-art="${esc(dngArt)}" alt="" draggable="false">` : ''}
                <div class="veil"></div>
                <span class="h">${esc(t('dng'))}</span>
                <span class="rabbit">${RABBIT}</span>
                <span class="cap">${esc(dngCap)}</span>
                ${dng && dng.tickets ? `<span class="tix">${ico('<rect x="3" y="7" width="18" height="10" rx="2"></rect><path d="M9 7v10" stroke-dasharray="2 2"></path>', 14, '#ffe2a8', 1.8)}${dng.tickets}</span>` : ''}
            </div>
        </button>

        <button type="button" class="hub-btn hub-tile hub-small r${hasMap() && m.ms ? '' : ' off'}" data-act="map" aria-label="${esc(t('map'))}" title="${esc(!hasMap() ? t('not_installed', { name: 'RPG Map' }) : isOff('rpg_map_engine') ? t('module_off', { name: 'RPG Map' }) : t('map'))}">
            <div class="card hub-paper hub-cut" style="gap:4px">
                <div class="hub-inner"></div>
                <span class="h">${esc(t('map'))}</span>
                <div style="position:relative;width:84px;height:66px">
                    <svg width="84" height="66" viewBox="0 0 84 66" fill="none" aria-hidden="true"><path d="M4 12l24-8 28 8 24-8v50l-24 8-28-8-24 8z M28 4v50M56 12v50" stroke="#3a2418" stroke-width="1.6"></path><path d="M42 18a8 8 0 0 1 8 8c0 6-8 14-8 14s-8-8-8-14a8 8 0 0 1 8-8z" fill="#8f1d2c"></path></svg>
                    ${whereN ? `<span style="position:absolute;right:-10px;top:-6px;padding:1px 6px;border-radius:10px;background:#3a1a14;color:#f6ead2;font-size:12px">${whereN}</span>` : ''}
                </div>
                <span class="cap">${esc(mapCap)}</span>
            </div>
        </button>

        ${hasMap() ? `
        <button type="button" class="hub-btn hub-tile hub-chron${m.chron.length > (seen.chron || 0) ? ' hot' : ''}" data-act="chronicle" aria-label="${esc(t('chronicle'))}">
            <div class="card hub-paper hub-cut">
                <div class="hub-inner"></div>
                <div class="clock">${ico(I.clock, 40, '#3a2418', 1.4)}<span class="clock-time">${chronTimeHtml}</span></div>
                <div style="display:flex;flex-direction:column;gap:2px;min-width:0">
                    <span style="font-size:12px;letter-spacing:0.2em;color:#6b4a2c">${esc(t('while_away'))}</span>
                    <span class="l1 hub-ell">${esc(ch1 ? chronLine(ch1) : t('quiet'))}</span>
                    ${ch2 ? `<span class="l2 hub-ell">${esc(chronLine(ch2))}</span>` : ''}
                </div>
            </div>
            <div class="rib">${esc(t('chronicle'))}</div>
            ${m.chron.length > (seen.chron || 0) ? '<span class="gem" aria-hidden="true"></span>' : ''}
        </button>` : ''}
    </div>
    <nav class="hub-dock">
        <button type="button" class="hub-btn" data-act="recent">${ico(I.star, 26, '#e9dfcc', 1.5)}${esc(t('meetings'))}</button>
        <button type="button" class="hub-btn" data-act="deck">${ico(I.cards, 26, '#e9dfcc', 1.5)}${esc(t('deck'))}</button>
        ${hasMap() && m.ms ? `<button type="button" class="hub-btn" data-act="rooms">${ico(I.frame, 26, '#e9dfcc', 1.5)}${esc(t('rooms'))}</button>` : ''}
        ${hasDiary() && m.dy ? `<button type="button" class="hub-btn" data-act="diary">${ico('<path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z M8 4v16"></path><path d="M11 9h5M11 12h5"></path>', 26, '#e9dfcc', 1.5)}${esc(t('diary'))}</button>` : ''}
        ${hasCodex() ? `<button type="button" class="hub-btn" data-act="codex">${ico('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"></path><path d="M12 8.5l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 10.8l2-.3z"></path>', 26, '#e9dfcc', 1.5)}${esc(t('codex'))}</button>` : ''}
        <button type="button" class="hub-btn" data-act="persona">${ico(I.user, 26, '#e9dfcc', 1.5)}${esc(t('you'))}</button>
    </nav>
    ${m.bg && m.bg.name ? `<div class="hub-bgnote hub-ell">${esc(t('bg_from', { name: m.bg.name }))}</div>` : ''}`;
}
