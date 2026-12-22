import { getContext } from '../../../extensions.js';
import { saveSettingsDebounced } from '../../../../script.js';
import { tags as stTags, tag_map as stTagMap } from '../../../tags.js';
import { DEFAULT_FILTER_STATE } from '../../../filters.js';
import { TAG_COLORS } from './constants.js';
import { ico, I } from './icons.js';
import { rt, view, t, esc, nkey, safeColor, entityKey } from './state.js';

export function tagList() {
    const ctx = getContext();
    const map = ctx.tagMap || {};
    const counts = {};
    Object.values(map).forEach(ids => (Array.isArray(ids) ? ids : []).forEach(id => { counts[id] = (counts[id] || 0) + 1; }));
    return (ctx.tags || []).filter(tg => tg && tg.id && tg.name).map(tg => ({ id: String(tg.id), name: String(tg.name), color: safeColor(tg.color), n: counts[tg.id] || 0 }));
}

export function tagButton(cur, popKey) {
    const tg = tagList().find(x => x.id === cur);
    return `<button type="button" class="hub-btn hub-tagbtn${cur ? ' on' : ''}" data-act="pop" data-pop="${popKey}" aria-haspopup="listbox" aria-expanded="${view.pop === popKey}">
        <span class="gem" style="background:${tg && tg.color ? tg.color : '#c6a15b'}"></span><span class="hub-ell">${esc(tg ? tg.name : t('all_tags'))}</span>${ico('<path d="M6 9l6 6 6-6"></path>', 16, '#c6a15b', 2)}</button>`;
}

export function tagPopover(cur, popKey, left) {
    if (view.pop !== popKey) return '';
    const list = tagList();
    const te = view.tagEdit;
    const row = (id, name, color, n) => {
        if (te && te.id === id && id) return `<div class="hub-tagedit">
            <input type="text" data-act="tag-name" maxlength="60" value="${esc(te.name)}" aria-label="${esc(t('tag_rename'))}">
            <div class="cols">${TAG_COLORS.map(c => `<button type="button" class="hub-btn sw${(te.color || '') === c ? ' on' : ''}" data-act="tag-color" data-c="${esc(c)}" style="background:${c || 'transparent'}" aria-label="${esc(c || t('tag_nocolor'))}"></button>`).join('')}</div>
            <div class="acts"><button type="button" class="hub-btn hub-ge-del${te.del ? ' armed' : ''}" data-act="tag-del" style="height:34px;font-size:15px">${esc(te.del ? t('tag_del_sure') : t('tag_del'))}</button><span style="flex:1"></span>
            <button type="button" class="hub-btn hub-plain" data-act="tag-edit-cancel" style="height:34px;color:#3a1a14;border-color:#a8844f">${esc(t('cancel'))}</button>
            <button type="button" class="hub-btn hub-red" data-act="tag-save" style="height:34px">${esc(t('save'))}</button></div></div>`;
        return `<div class="hub-tagline"><button type="button" class="hub-btn hub-tagrow${id === cur ? ' on' : ''}" data-act="tag-pick" data-pop="${popKey}" data-tag="${esc(id)}" role="option" aria-selected="${id === cur}">
            <span class="gem" style="background:${color || '#c6a15b'}"></span><span class="nm">${esc(name)}</span>${n !== null ? `<span class="n">${n}</span>` : ''}</button>
            ${id && popKey === 'tags' ? `<button type="button" class="hub-btn pen eye${rt.settings.showcase.includes(id) ? ' on' : ''}" data-act="showcase" data-tag="${esc(id)}" title="${esc(t('showcase_tip'))}" aria-pressed="${rt.settings.showcase.includes(id)}">${ico(rt.settings.showcase.includes(id) ? I.eye : I.eyeDim, 16, rt.settings.showcase.includes(id) ? '#8f1d2c' : '#a8906c', 1.8)}</button>` : ''}
            ${id && popKey === 'tags' ? `<button type="button" class="hub-btn pen" data-act="tag-edit" data-tag="${esc(id)}" title="${esc(t('tag_rename'))}" aria-label="${esc(t('tag_rename'))}">${ico(I.edit, 15, '#6b4a2c')}</button>` : ''}</div>`;
    };
    return `<div class="hub-pop hub-paper" role="listbox" style="left:${left}px">
        <div class="hub-inner"></div>
        ${row('', t('all_tags'), '', null)}
        ${list.map(tg => row(tg.id, tg.name, tg.color, tg.n)).join('')}
        ${popKey === 'tags' ? `<div class="newtag"><input type="text" data-act="tag-new-name" maxlength="60" placeholder="${esc(t('tag_new_ph'))}"><button type="button" class="hub-btn hub-sq lt" data-act="tag-new" data-only="1" title="${esc(t('tag_new'))}" aria-label="${esc(t('tag_new'))}">${ico(I.plus, 18, '#3a1a14')}</button></div>` : ''}
    </div>`;
}

export function tagNew(name) {
    const nm = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!nm) return null;
    const ex = stTags.find(x => x && nkey(x.name) === nkey(nm));
    if (ex) return ex;
    const id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
    const tag = { id, name: nm, folder_type: 'NONE', filter_state: DEFAULT_FILTER_STATE, sort_order: Math.max(0, ...stTags.map(x => Number(x.sort_order) || 0)) + 1, is_hidden_on_character_card: false, color: '', color2: '', create_date: Date.now() };
    stTags.push(tag);
    saveSettingsDebounced();
    return tag;
}

export function tagDelete(id) {
    for (const k of Object.keys(stTagMap)) if (Array.isArray(stTagMap[k]) && stTagMap[k].includes(id)) stTagMap[k] = stTagMap[k].filter(x => x !== id);
    const i = stTags.findIndex(x => x.id === id);
    if (i >= 0) stTags.splice(i, 1);
    saveSettingsDebounced();
}

export function tagAssignPopover(ent) {
    if (view.pop !== 'assign' || !ent) return '';
    const key = entityKey(ent);
    const mine = stTagMap[key] || [];
    const rows = tagList().map(tg => `<button type="button" class="hub-btn hub-tagrow${mine.includes(tg.id) ? ' on' : ''}" data-act="tag-assign" data-tag="${esc(tg.id)}" role="option" aria-selected="${mine.includes(tg.id)}">
        <span class="gem" style="background:${tg.color || '#c6a15b'}"></span><span class="nm">${esc(tg.name)}</span><span class="tick">${mine.includes(tg.id) ? ico('<path d="M5 12l5 5 9-10"></path>', 16, '#8f1d2c', 3) : ''}</span></button>`).join('');
    return `<div class="hub-pop hub-paper assign" role="listbox">
        <div class="hub-inner"></div>
        <div class="ph">${esc(t('tags_for', { name: ent.kind === 'group' ? ent.g.name : ent.ch.name }))}</div>
        ${rows || `<div class="hub-empty" style="padding:10px 0">${esc(t('tags_none'))}</div>`}
        <div class="newtag"><input type="text" data-act="tag-new-name" maxlength="60" placeholder="${esc(t('tag_new_ph'))}"><button type="button" class="hub-btn hub-sq lt" data-act="tag-new" title="${esc(t('tag_new'))}" aria-label="${esc(t('tag_new'))}">${ico(I.plus, 18, '#3a1a14')}</button></div>
    </div>`;
}
