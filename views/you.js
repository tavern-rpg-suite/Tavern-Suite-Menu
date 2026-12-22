import { getContext } from '../../../../extensions.js';
import { eventSource, event_types, saveSettingsDebounced, getRequestHeaders, setUserName } from '../../../../../script.js';
import { setUserAvatar, user_avatar, initPersona, getUserAvatars } from '../../../../personas.js';
import { power_user } from '../../../../power-user.js';
import { world_names } from '../../../../world-info.js';
import { DEPTH_ROLES, PERSONA_POS, LORE_TINTS } from '../constants.js';
import { ico, I, suitSvg, CARD_BACK, ICO_SEAL, img } from '../icons.js';
import { rt, view, t, esc, clip, clipLines, safeUrl, personaUrl } from '../state.js';
import { render, toast, closeBtns } from '../host.js';
import { fsSlip, fsOverlay } from './fileslip.js';

export function personaList() {
    const p = (power_user && power_user.personas) || {};
    return Object.keys(p).map(file => ({ file, name: String(p[file] || file), d: (power_user.persona_descriptions && power_user.persona_descriptions[file]) || {} }));
}

function personaLinks(d) {
    const ctx = getContext();
    return (Array.isArray(d.connections) ? d.connections : []).slice(0, 5).map(c => {
        if (c && c.type === 'character') { const ch = (ctx.characters || []).find(x => x.avatar === c.id); return ch ? { name: ch.name, pic: `/thumbnail?type=avatar&file=${encodeURIComponent(ch.avatar)}` } : null; }
        if (c && c.type === 'group') { const g = (ctx.groups || []).find(x => x.id === c.id); return g ? { name: g.name, pic: safeUrl(g.avatar_url) || '/img/five.png' } : null; }
        return null;
    }).filter(Boolean);
}

export function yFields(ed) { return JSON.stringify([ed.name, ed.title, ed.desc, ed.pos, ed.depth, ed.role, ed.lore, ed.def]); }

export function personaEditFrom(file, name, d) {
    const pos = Number(d.position ?? 0);
    const o = {
        id: file, name, title: String(d.title || ''), desc: String(d.description || ''), file: null, preview: '', del: false,
        pos: PERSONA_POS.some(x => x[0] === pos) ? pos : 0,
        depth: Number.isFinite(Number(d.depth)) ? Number(d.depth) : 2,
        role: [0, 1, 2].includes(Number(d.role)) ? Number(d.role) : 0,
        lore: String(d.lorebook || ''),
        def: !!file && power_user.default_persona === file,
        open: null, just: null,
    };
    o.orig = yFields(o);
    return o;
}

export function ensureYEdit() {
    if (view.yedit) return view.yedit;
    const p0 = personaList().find(x => x.file === view.yview) || { file: user_avatar, name: getContext().name1 || '', d: {} };
    view.yedit = personaEditFrom(p0.file, p0.name, p0.d);
    return view.yedit;
}

export const yDirty = ed => !!ed && (!ed.id || !!ed.file || yFields(ed) !== ed.orig);

export function renderYou() {
    const list = personaList();
    if (!view.yview || !(list.some(x => x.file === view.yview) || (view.yedit && !view.yedit.id))) view.yview = user_avatar;
    const cur = list.find(x => x.file === view.yview) || { file: user_avatar, name: getContext().name1 || '', d: {} };
    const isMe = cur.file === user_avatar;
    const ed = view.yedit;
    const v = ed || personaEditFrom(cur.file, cur.name, cur.d);
    const dirty = yDirty(ed);
    const creating = !!ed && !ed.id;
    const pages = Math.max(1, Math.ceil(list.length / 3));
    view.ypage = Math.max(0, Math.min(pages - 1, view.ypage || 0));
    const shown = list.slice(view.ypage * 3, view.ypage * 3 + 3);
    const pic = ed ? (ed.preview || (ed.id ? personaUrl(ed.id) : '/img/user-default.png')) : personaUrl(cur.file);
    const links = creating ? [] : personaLinks(cur.d);
    const slips = [
        fsSlip('about', 'y-open', 'parch big', t('you_about'), !!v.desc.trim(), `<span class="hand">${clipLines(v.desc, 520)}</span>`, t('fs_about_e'), v.desc.length ? t('fs_chars', { n: v.desc.length.toLocaleString() }) : '', '--tilt:-1deg'),
        fsSlip('prompt', 'y-open', 'case', t('you_pos'), true, `<span class="checks">${PERSONA_POS.map(([n0, l]) => `<span class="ck${v.pos === n0 ? ' on' : ''}"><i></i>${esc(t(l))}</span>`).join('')}</span>${v.pos === 4 ? `<span class="meta">${esc(t('ce_depth'))} ${v.depth} · ${esc(t('ce_role_' + DEPTH_ROLES[v.role]))}</span>` : ''}`, '', '', '--tilt:1.2deg'),
        fsSlip('lore', 'y-open', 'torn', t('you_lore'), !!v.lore, `<span class="book" style="--bk:${LORE_TINTS[(v.lore.length || 0) % LORE_TINTS.length]}"><b>${esc(clip(v.lore, 40))}</b></span>`, t('fs_lore_e'), '', '--tilt:-2deg'),
    ];
    let over = '';
    if (ed && ed.open === 'about') over = fsOverlay('about', 'y-close', t('you_about'), t('fs_about_q'), `<label class="ce-fld area grow"><span class="ce-lbl">${esc(t('you_about'))}<i>${esc(t('you_about_h'))}</i><b class="ce-n" data-n="ydesc">${ed.desc.length || ''}</b></span><textarea data-act="y-desc" maxlength="20000" placeholder="${esc(t('you_about_ph'))}" spellcheck="false">${esc(ed.desc)}</textarea></label>`);
    else if (ed && ed.open === 'prompt') over = fsOverlay('prompt', 'y-close', t('you_pos'), t('fs_prompt_q'), `<div class="fs-handling">${PERSONA_POS.map(([n0, l]) => `<button type="button" class="hub-btn hd-opt${ed.pos === n0 ? ' on' : ''}" data-act="y-pos" data-v="${n0}" aria-pressed="${ed.pos === n0}"><i></i><b>${esc(t(l))}</b><span>${esc(n0 === 4 ? t('you_pos_h4l') : t('you_pos_h' + n0))}</span></button>`).join('')}</div>
        ${ed.pos === 4 ? `<div class="ce-row"><div class="ce-fld"><span class="ce-lbl">${esc(t('ce_depth'))}</span><div class="ce-step"><button type="button" class="hub-btn" data-act="y-depth" data-d="-1" aria-label="−">−</button><b data-n="ydepth">${ed.depth}</b><button type="button" class="hub-btn" data-act="y-depth" data-d="1" aria-label="+">+</button></div></div>
            <div class="ce-fld"><span class="ce-lbl">${esc(t('ce_role'))}</span><div class="ce-seg">${DEPTH_ROLES.map((r, i) => `<button type="button" class="hub-btn${ed.role === i ? ' on' : ''}" data-act="y-role" data-v="${i}">${esc(t('ce_role_' + r))}</button>`).join('')}</div></div></div>` : ''}`);
    else if (ed && ed.open === 'lore') {
        const books = ((world_names || []).slice().sort((a0, b0) => a0.localeCompare(b0)));
        over = fsOverlay('lore', 'y-close', t('you_lore'), t('fs_lore_q'), `<div class="fs-shelf">
            <button type="button" class="hub-btn bk none${!ed.lore ? ' on' : ''}" data-act="y-lore-set" data-v="" aria-pressed="${!ed.lore}"><b>${esc(t('you_lore_none'))}</b></button>
            ${books.map((w, i) => `<button type="button" class="hub-btn bk${w === ed.lore ? ' on' : ''}" data-act="y-lore-set" data-v="${esc(w)}" style="--bk:${LORE_TINTS[i % LORE_TINTS.length]};--h:${150 + (i * 37) % 40}px" aria-pressed="${w === ed.lore}" title="${esc(w)}"><b>${esc(w)}</b></button>`).join('')}
            ${books.length ? '' : `<div class="fs-none">${esc(t('fs_no_books'))}</div>`}
        </div>`);
    }
    return `
    <button type="button" class="hub-btn hub-back" data-act="home">${ico(I.left, 18, '#c6a15b', 2)}${esc(t('back_menu'))}</button>
    ${closeBtns()}
    <div class="fs-folder you"><span class="tab">${esc(creating ? t('you_new') : isMe ? t('you_kicker') : t('you_face'))}</span></div>
    <div class="hub-you-card fs-card">
        <span class="fs-clip"></span>
        <div class="back b1">${CARD_BACK}</div>
        <div class="face">
            <div class="idx" style="left:12px;top:9px;color:#8f1d2c">Q${suitSvg('heart', 16, '#8f1d2c')}</div>
            <div class="idx" style="right:12px;bottom:9px;transform:rotate(180deg);color:#8f1d2c">Q${suitSvg('heart', 16, '#8f1d2c')}</div>
            <div class="pic">${img(pic, '', v.name)}</div>
            <button type="button" class="hub-btn hub-repic" data-act="y-pic">${ico(I.frame, 18, '#ffe2a8')}${esc(t('you_pic'))}</button>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-act="y-file" hidden>
        </div>
    </div>
    <div class="fs-name">
        <span class="k">${esc(t('you_name'))}</span>
        <input type="text" data-act="y-name" maxlength="100" value="${esc(v.name)}" placeholder="${esc(t('you_name_ph'))}" spellcheck="false" aria-label="${esc(t('you_name'))}">
        <span class="typed wide"><label>${esc(t('you_title'))}<input type="text" data-act="y-title" maxlength="100" value="${esc(v.title)}" placeholder="${esc(t('you_title_ph'))}" spellcheck="false"></label></span>
    </div>
    <div class="fs-faces">
        <span class="k">${esc(t('you_faces'))}</span>
        <div class="row">
            <button type="button" class="hub-btn fs-pg" data-act="y-page" data-dir="-1" aria-label="${esc(t('prev'))}" ${view.ypage > 0 ? '' : 'disabled'}>${ico(I.left, 18, '#e8c882', 2)}</button>
            ${shown.map(x => `<button type="button" class="hub-btn fs-face${x.file === user_avatar ? ' me' : ''}${x.file === cur.file && !creating ? ' viewing' : ''}" data-act="y-pick" data-file="${esc(x.file)}" title="${esc(x.name)}" aria-pressed="${x.file === cur.file}">
                <span class="pic">${img(`/thumbnail?type=persona&file=${encodeURIComponent(x.file)}`, '', x.name)}</span><span class="nm">${esc(x.name)}</span></button>`).join('')}
            <button type="button" class="hub-btn fs-face add${creating ? ' viewing' : ''}" data-act="y-new" title="${esc(t('you_new'))}" aria-label="${esc(t('you_new'))}">${ico(I.plus, 28, '#e8c882', 2)}</button>
            <button type="button" class="hub-btn fs-pg" data-act="y-page" data-dir="1" aria-label="${esc(t('next'))}" ${view.ypage < pages - 1 ? '' : 'disabled'}>${ico(I.right, 18, '#e8c882', 2)}</button>
        </div>
    </div>
    <div class="fs-board you">${slips.join('')}
        <div class="fs-links">
            <span class="fs-hd">${ico('<path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1"></path><path d="M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"></path>', 18, 'currentColor', 1.8)}<b>${esc(t('fs_links'))}</b></span>
            ${links.length ? links.map(c => `<span class="ln">${img(c.pic, '', c.name)}<span>${esc(c.name)}</span></span>`).join('') : `<span class="fs-empty">${esc(t('fs_links_e'))}</span>`}
        </div>
        <div class="fs-status">
            <span class="k">${esc(t('fs_status'))}</span>
            <span class="fs-stamp${isMe && !creating ? ' done' : ''}">${esc(creating ? t('fs_draft') : isMe ? t('you_active') : t('fs_reserve'))}</span>
            <button type="button" class="hub-btn fs-heart star${v.def ? ' on' : ''}" data-act="y-def" aria-pressed="${v.def}" title="${esc(t('you_def_h'))}">${ico('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"></path>', 20, v.def ? '#c03a4b' : 'rgba(143,29,44,.35)', 2)}${esc(v.def ? t('you_def_on') : t('you_def_off'))}</button>
            ${!isMe && !creating ? `<button type="button" class="hub-btn hub-red fs-become" data-act="y-become">${esc(t('you_become'))}</button>` : ''}
        </div>
    </div>
    <div class="fs-actions">
        ${ed && ed.id && list.length > 1 ? `<button type="button" class="hub-btn hub-ge-del${ed.del ? ' armed' : ''}" data-act="y-del">${esc(ed.del ? t('you_del_sure') : t('you_del'))}</button>` : (!ed && list.length > 1 ? `<button type="button" class="hub-btn hub-ge-del" data-act="y-del">${esc(t('you_del'))}</button>` : '')}
        <button type="button" class="hub-btn hub-plain fs-st" data-act="persona-st">${esc(t('you_manage'))}</button>
        <span style="flex:1"></span>
        ${dirty ? `<button type="button" class="hub-btn hub-plain" data-act="y-cancel">${esc(t('cancel'))}</button>
        <button type="button" class="hub-btn hub-wax fs-pulse" data-act="y-save"><span class="disc" style="width:64px;height:64px">${ico(ICO_SEAL, 28, '#ffe2a8', 2.6)}</span><span class="cap">${esc(creating ? t('you_create') : t('save'))}</span></button>` : `<span class="fs-saved">${esc(t('fs_saved'))}</span>`}
    </div>
    ${over}`;
}

export async function uploadPersonaPicture(id, file) {
    let blob = file;
    if (!blob) { const r = await fetch('/img/user-default.png'); blob = await r.blob(); }
    const fd = new FormData();
    fd.append('avatar', new File([blob], 'avatar.png', { type: blob.type || 'image/png' }));
    fd.append('overwrite_name', id);
    const r = await fetch('/api/avatars/upload', { method: 'POST', headers: getRequestHeaders({ omitContentType: true }), cache: 'no-cache', body: fd });
    if (!r.ok) throw new Error('avatar upload ' + r.status);
}

export async function savePersona() {
    const ed = view.yedit;
    if (!ed || rt.yBusy) return;
    const name = String(ed.name || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!name) { toast(t('you_need_name')); return; }
    rt.yBusy = true;
    try {
        const pos = PERSONA_POS.some(x => x[0] === ed.pos) ? ed.pos : 0;
        const depth = Math.max(0, Math.min(999, Math.round(Number(ed.depth) || 0)));
        const role = [0, 1, 2].includes(ed.role) ? ed.role : 0;
        const lore = ed.lore && (world_names || []).includes(ed.lore) ? ed.lore : '';
        const extras = id => {
            const d = power_user.persona_descriptions[id] || (power_user.persona_descriptions[id] = {});
            d.position = pos; d.depth = depth; d.role = role; d.lorebook = lore;
            if (id === user_avatar) {
                power_user.persona_description_position = pos;
                power_user.persona_description_depth = depth;
                power_user.persona_description_role = role;
                power_user.persona_description_lorebook = lore;
            }
            if (ed.def) power_user.default_persona = id;
            else if (power_user.default_persona === id) power_user.default_persona = null;
        };
        if (ed.id) {
            power_user.personas[ed.id] = name;
            const d = power_user.persona_descriptions[ed.id] || (power_user.persona_descriptions[ed.id] = {});
            d.description = String(ed.desc || '');
            d.title = String(ed.title || '').trim().slice(0, 100);
            extras(ed.id);
            if (ed.id === user_avatar) { power_user.persona_description = d.description; setUserName(name, { toastPersonaNameChange: false }); }
            if (ed.file) await uploadPersonaPicture(ed.id, ed.file);
            saveSettingsDebounced();
            view.yview = ed.id;
        } else {
            const id = `${Date.now()}-${name.replace(/[^a-zA-Z0-9]/g, '')}.png`;
            await initPersona(id, name, String(ed.desc || ''), String(ed.title || '').trim().slice(0, 100));
            extras(id);
            saveSettingsDebounced();
            await uploadPersonaPicture(id, ed.file || null);
            view.yview = id;
        }
        try { await getUserAvatars(true, view.yview); } catch (e) { /* the panel redraws next time */ }
        view.yedit = null;
        render();
        toast(t('you_saved'));
    } catch (e) {
        console.error('[Tavern Suite Menu] persona save', e);
        toast(t('save_failed'));
    } finally { rt.yBusy = false; }
}

export async function deletePersonaHere() {
    const ed = view.yedit;
    if (!ed || !ed.id || rt.yBusy) return;
    const list = personaList();
    if (list.length < 2) return;
    if (!ed.del) { ed.del = true; render(); return; }
    rt.yBusy = true;
    try {
        const id = ed.id;
        if (id === user_avatar) await setUserAvatar(list.find(x => x.file !== id).file, { toastPersonaNameChange: false });
        const r = await fetch('/api/avatars/delete', { method: 'POST', headers: getRequestHeaders(), body: JSON.stringify({ avatar: id }) });
        if (!r.ok) throw new Error('delete ' + r.status);
        const name = power_user.personas[id] || '';
        delete power_user.personas[id];
        delete power_user.persona_descriptions[id];
        if (power_user.default_persona === id) power_user.default_persona = null;
        const meta = getContext().chatMetadata;
        if (meta && meta.persona === id) { delete meta.persona; try { await getContext().saveMetadata(); } catch (e) { /* ignore */ } }
        saveSettingsDebounced();
        try { await eventSource.emit(event_types.PERSONA_DELETED, { avatarId: id, name }); } catch (e) { /* a listener failed */ }
        try { await getUserAvatars(true); } catch (e) { /* ignore */ }
        view.yedit = null; view.yview = user_avatar;
        render();
        toast(t('you_deleted'));
    } catch (e) {
        console.error('[Tavern Suite Menu] persona delete', e);
        toast(t('save_failed'));
    } finally { rt.yBusy = false; }
}
