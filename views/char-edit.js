import { getContext } from '../../../../extensions.js';
import { getRequestHeaders, deleteCharacter } from '../../../../../script.js';
import { CE_TEXT, DEPTH_ROLES } from '../constants.js';
import { ico, I, suitSvg, CARD_BACK, ICO_SEAL, img } from '../icons.js';
import { rt, view, t, esc, clipLines, avatarUrl, nameFit, talkOf, focusFirst } from '../state.js';
import { render, toast, closeBtns } from '../host.js';
import { fsSlip, fsOverlay } from './fileslip.js';
import { openDossier } from './dossier.js';

export const CE_SLIP_FILLED = {
    look: ce => !!ce.f.description.trim(),
    soul: ce => !!(ce.f.personality.trim() || ce.f.scenario.trim()),
    voice: ce => !!(ce.f.first_mes.trim() || ce.greetings.some(g => g.trim()) || ce.f.mes_example.trim()),
    ai: ce => !!(ce.f.system_prompt.trim() || ce.f.post_history_instructions.trim() || ce.f.depth_prompt.trim()),
    notes: ce => !!ce.f.creator_notes.trim(),
};

export function ceProgress(ce) {
    const f = ce.f;
    const parts = [!!ce.name.trim(), !!(ce.preview || ce.avatar), !!f.description.trim(), !!f.personality.trim(), !!f.scenario.trim(), !!f.first_mes.trim(), !!f.mes_example.trim(), !!f.creator_notes.trim()];
    return Math.round(parts.filter(Boolean).length / parts.length * 100);
}

function ceField(key, label, rows, hint) {
    const v = view.ce.f[key];
    return `<label class="ce-fld${rows ? ' area' : ''}">
        <span class="ce-lbl">${esc(t(label))}${hint ? `<i>${esc(t(hint))}</i>` : ''}<b class="ce-n" data-n="${key}">${v.length || ''}</b></span>
        ${rows ? `<textarea data-act="ce-f" data-f="${key}" rows="${rows}" maxlength="60000" spellcheck="false">${esc(v)}</textarea>` : `<input type="text" data-act="ce-f" data-f="${key}" maxlength="200" value="${esc(v)}" spellcheck="false">`}
    </label>`;
}

export function openCharEdit(avatar) {
    const ch = avatar ? (getContext().characters || []).find(c => c.avatar === avatar) : null;
    const d = (ch && ch.data) || {};
    const ext = d.extensions || {};
    const dp = ext.depth_prompt || {};
    const pick = f => String(d[f] ?? (ch ? ch[f] : '') ?? '');
    view.ce = {
        avatar: ch ? ch.avatar : null, name: ch ? String(ch.name || '') : '',
        fav: ch ? (ch.fav === true || ch.fav === 'true' || ext.fav === true) : false,
        file: null, preview: '', del: false, open: null, just: null,
        f: {
            description: pick('description'), personality: pick('personality'), scenario: pick('scenario'),
            first_mes: pick('first_mes'), mes_example: pick('mes_example'),
            creator_notes: String(d.creator_notes ?? (ch && ch.creatorcomment) ?? ''),
            system_prompt: pick('system_prompt'), post_history_instructions: pick('post_history_instructions'),
            creator: pick('creator'), character_version: pick('character_version'),
            depth_prompt: String(dp.prompt || ''),
        },
        depth: Number.isFinite(Number(dp.depth)) ? Number(dp.depth) : 4,
        role: DEPTH_ROLES.includes(dp.role) ? dp.role : 'system',
        talk: talkOf(ext.talkativeness ?? (ch ? ch.talkativeness : undefined)),
        greetings: Array.isArray(d.alternate_greetings) ? d.alternate_greetings.map(String) : [],
    };
    view.ceFrom = view.screen;
    view.pop = null;
    view.screen = 'char';
    render();
}

export function leaveCharEdit() {
    const back = view.ce && view.ce.avatar;
    const from = view.ceFrom;
    view.ce = null;
    if (from === 'dossier' && back) { openDossier(back); return; }
    view.screen = from === 'main' ? 'main' : 'deck';
    render();
}

export function renderCharEdit() {
    const ce = view.ce;
    if (!ce) return '';
    const pic = ce.preview || (ce.avatar ? avatarUrl(ce.avatar) : '/img/ai4.png');
    const F = ce.f;
    const pct = ceProgress(ce);
    const total = CE_TEXT.reduce((a, k) => a + F[k].length, 0) + ce.greetings.reduce((a, g) => a + g.length, 0);
    const n = k => F[k].length ? t('fs_chars', { n: F[k].length.toLocaleString() }) : '';
    const greets = ce.greetings.filter(g => g.trim()).length;
    const slips = [
        fsSlip('look', 'ce-open', 'parch big', t('ce_t_look'), CE_SLIP_FILLED.look(ce), `<span class="hand">${clipLines(F.description, 420)}</span>`, t('fs_look_e'), n('description'), '--tilt:-1.2deg'),
        fsSlip('soul', 'ce-open', 'torn', t('ce_t_soul'), CE_SLIP_FILLED.soul(ce),
            `${F.personality.trim() ? `<span class="row"><em>${esc(t('ce_pers'))}</em><span class="hand">${clipLines(F.personality, 120)}</span></span>` : ''}${F.scenario.trim() ? `<span class="row"><em>${esc(t('ce_scen'))}</em><span class="hand">${clipLines(F.scenario, 120)}</span></span>` : ''}`,
            t('fs_soul_e'), '', '--tilt:1.6deg'),
        fsSlip('voice', 'ce-open', 'dark', t('ce_t_voice'), CE_SLIP_FILLED.voice(ce),
            `${F.first_mes.trim() ? `<span class="quote">${clipLines(F.first_mes, 220)}</span>` : ''}<span class="meta">${esc(t('ce_greets_n', { n: greets + (F.first_mes.trim() ? 1 : 0) }))}${F.mes_example.trim() ? ' · ' + esc(t('ce_examples')) : ''}</span>`,
            t('fs_voice_e'), '', '--tilt:.8deg'),
        fsSlip('ai', 'ce-open', 'case', t('ce_t_ai'), CE_SLIP_FILLED.ai(ce),
            `<span class="checks">${[['system_prompt', 'ce_sys'], ['post_history_instructions', 'ce_post'], ['depth_prompt', 'ce_note']].map(([k, l]) => `<span class="ck${F[k].trim() ? ' on' : ''}"><i></i>${esc(t(l))}</span>`).join('')}</span>${F.depth_prompt.trim() ? `<span class="meta">${esc(t('ce_depth'))} ${ce.depth} · ${esc(t('ce_role_' + ce.role))}</span>` : ''}`,
            t('fs_ai_e'), '', '--tilt:-.8deg'),
        fsSlip('notes', 'ce-open', 'sticky', t('ce_t_notes'), CE_SLIP_FILLED.notes(ce), `<span class="hand">${clipLines(F.creator_notes, 160)}</span>`, t('fs_notes_e'), '', '--tilt:3deg'),
    ];
    let over = '';
    if (ce.open === 'look') over = fsOverlay('look', 'ce-close', t('ce_desc'), t('fs_look_q'), ceField('description', 'ce_desc', 14).replace('class="ce-fld area"', 'class="ce-fld area grow"'));
    else if (ce.open === 'soul') over = fsOverlay('soul', 'ce-close', t('ce_t_soul'), t('fs_soul_q'), ceField('personality', 'ce_pers', 6).replace('class="ce-fld area"', 'class="ce-fld area grow"') + ceField('scenario', 'ce_scen', 6).replace('class="ce-fld area"', 'class="ce-fld area grow"'));
    else if (ce.open === 'voice') over = fsOverlay('voice', 'ce-close', t('ce_t_voice'), t('fs_voice_q'), ceField('first_mes', 'ce_first', 4).replace('class="ce-fld area"', 'class="ce-fld area grow"') + `
        <div class="ce-fld"><span class="ce-lbl">${esc(t('ce_greets'))}<b class="ce-n">${ce.greetings.length || ''}</b></span>
            <div class="ce-greets">${ce.greetings.map((g, i) => `<div class="ce-greet"><span class="no">${i + 2}</span><textarea data-act="ce-g" data-i="${i}" rows="2" maxlength="60000" spellcheck="false">${esc(g)}</textarea><button type="button" class="hub-btn ce-x" data-act="ce-g-del" data-i="${i}" aria-label="${esc(t('ce_greet_del'))}">${ico(I.x, 14, '#8f1d2c', 2.2)}</button></div>`).join('')}
            <button type="button" class="hub-btn ce-add" data-act="ce-g-add">${ico(I.plus, 16, '#8f1d2c', 2)}${esc(t('ce_greet_add'))}</button></div>
        </div>` + ceField('mes_example', 'ce_examples', 4, 'ce_examples_h').replace('class="ce-fld area"', 'class="ce-fld area grow"'));
    else if (ce.open === 'ai') over = fsOverlay('ai', 'ce-close', t('ce_t_ai'), t('fs_ai_q'), `<div class="ce-two">${ceField('system_prompt', 'ce_sys', 5, 'ce_sys_h')}${ceField('post_history_instructions', 'ce_post', 5, 'ce_post_h')}</div>
        ${ceField('depth_prompt', 'ce_note', 5, 'ce_note_h')}
        <div class="ce-row">
            <div class="ce-fld"><span class="ce-lbl">${esc(t('ce_depth'))}</span><div class="ce-step"><button type="button" class="hub-btn" data-act="ce-depth" data-d="-1" aria-label="−">−</button><b data-n="depth">${ce.depth}</b><button type="button" class="hub-btn" data-act="ce-depth" data-d="1" aria-label="+">+</button></div></div>
            <div class="ce-fld"><span class="ce-lbl">${esc(t('ce_role'))}</span><div class="ce-seg">${DEPTH_ROLES.map(r => `<button type="button" class="hub-btn${ce.role === r ? ' on' : ''}" data-act="ce-role" data-r="${r}">${esc(t('ce_role_' + r))}</button>`).join('')}</div></div>
        </div>`);
    else if (ce.open === 'notes') over = fsOverlay('notes', 'ce-close', t('ce_cnotes'), t('fs_notes_q'), ceField('creator_notes', 'ce_cnotes', 14, 'ce_cnotes_h').replace('class="ce-fld area"', 'class="ce-fld area grow"'));
    const backLbl = view.ceFrom === 'dossier' && ce.avatar ? t('back_dossier') : t('back_deck');
    return `
    <button type="button" class="hub-btn hub-back" data-act="ce-back">${ico(I.left, 18, '#c6a15b', 2)}${esc(backLbl)}</button>
    ${closeBtns()}
    <div class="fs-folder"><span class="tab">${esc(ce.avatar ? t('ce_edit_k') : t('ce_new_k'))} · ≈ ${Math.round(total / 3.6).toLocaleString()} ${esc(t('ce_tokens'))}</span></div>
    <div class="hub-you-card fs-card">
        <span class="fs-clip"></span>
        <div class="back b1">${CARD_BACK}</div>
        <div class="face">
            <div class="idx" style="left:12px;top:9px;color:#1b1418">K${suitSvg('spade', 16, '#1b1418')}</div>
            <div class="idx" style="right:12px;bottom:9px;transform:rotate(180deg);color:#1b1418">K${suitSvg('spade', 16, '#1b1418')}</div>
            <div class="pic">${img(pic, '', ce.name)}</div>
            <button type="button" class="hub-btn hub-repic" data-act="ce-pic">${ico(I.frame, 18, '#ffe2a8')}${esc(ce.avatar ? t('you_pic') : t('ce_pic'))}</button>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-act="ce-file" hidden>
        </div>
    </div>
    <div class="fs-name">
        <span class="k">${esc(t('fs_subject'))}</span>
        ${ce.avatar ? `<span class="nm" style="${nameFit(ce.name).replace(/\d+px/, m => Math.round(parseInt(m) * 0.72) + 'px')}">${esc(ce.name)}</span>` : `<input type="text" data-act="ce-name" maxlength="100" value="${esc(ce.name)}" placeholder="${esc(t('ce_name_ph'))}" spellcheck="false" aria-label="${esc(t('you_name'))}">`}
        <span class="typed"><label>${esc(t('ce_creator'))}<input type="text" data-act="ce-f" data-f="creator" maxlength="200" value="${esc(F.creator)}" spellcheck="false"></label><label>${esc(t('ce_version'))}<input type="text" data-act="ce-f" data-f="character_version" maxlength="200" value="${esc(F.character_version)}" spellcheck="false"></label></span>
    </div>
    <div class="fs-board">${slips.join('')}
        <div class="fs-status">
            <span class="k">${esc(t('fs_status'))}</span>
            <span class="fs-stamp${pct === 100 ? ' done' : ''}">${esc(pct === 100 ? t('fs_ready') : t('fs_pct', { n: pct }))}</span>
            <div class="fs-talk"><span>${esc(t('ce_talk'))}</span><div class="ce-slider"><input type="range" min="0" max="1" step="0.05" value="${ce.talk}" data-act="ce-talk" aria-label="${esc(t('ce_talk'))}"><b data-n="talk">${Math.round(ce.talk * 100)}%</b></div></div>
            <button type="button" class="hub-btn fs-heart${ce.fav ? ' on' : ''}" data-act="ce-fav" aria-pressed="${ce.fav}">${suitSvg('heart', 22, ce.fav ? '#c03a4b' : 'rgba(143,29,44,.3)')}${esc(ce.fav ? t('ce_fav_on') : t('ce_fav_off'))}</button>
        </div>
    </div>
    <div class="fs-actions">
        ${ce.avatar ? `<button type="button" class="hub-btn hub-ge-del${ce.del ? ' armed' : ''}" data-act="ce-del">${esc(ce.del ? t('ce_del_sure') : t('ce_del'))}</button>` : ''}
        <span style="flex:1"></span>
        <button type="button" class="hub-btn hub-plain" data-act="ce-back">${esc(t('cancel'))}</button>
        <button type="button" class="hub-btn hub-wax" data-act="ce-save"><span class="disc" style="width:64px;height:64px">${ico(ICO_SEAL, 28, '#ffe2a8', 2.6)}</span><span class="cap">${esc(ce.avatar ? t('save') : t('you_create'))}</span></button>
    </div>
    ${over}`;
}

export async function saveCharEdit() {
    const ce = view.ce;
    if (!ce || rt.ceBusy) return;
    const name = String(ce.name || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!name) { ce.open = null; render(); focusFirst('input[data-act="ce-name"]'); toast(t('you_need_name')); return; }
    const F = ce.f;
    const greets = ce.greetings.map(g => String(g)).filter(g => g.trim());
    const talk = Math.max(0, Math.min(1, Number(ce.talk) || 0));
    const depth = Math.max(0, Math.min(999, Math.round(Number(ce.depth) || 0)));
    rt.ceBusy = true;
    try {
        const ctx = getContext();
        if (ce.avatar) {
            const data = { alternate_greetings: greets, extensions: { talkativeness: talk, fav: !!ce.fav, depth_prompt: { prompt: F.depth_prompt, depth, role: ce.role } } };
            ['description', 'personality', 'scenario', 'first_mes', 'mes_example', 'creator_notes', 'system_prompt', 'post_history_instructions', 'creator', 'character_version'].forEach(k => { data[k] = F[k]; });
            const body = { avatar: ce.avatar, description: F.description, personality: F.personality, scenario: F.scenario, first_mes: F.first_mes, mes_example: F.mes_example, creatorcomment: F.creator_notes, talkativeness: talk, fav: !!ce.fav, data };
            const r = await fetch('/api/characters/merge-attributes', { method: 'POST', headers: getRequestHeaders(), body: JSON.stringify(body) });
            if (!r.ok) throw new Error('edit ' + r.status);
            if (ce.file) {
                const fd = new FormData();
                fd.append('avatar', ce.file);
                fd.append('avatar_url', ce.avatar);
                const r2 = await fetch('/api/characters/edit-avatar', { method: 'POST', headers: getRequestHeaders({ omitContentType: true }), body: fd, cache: 'no-cache' });
                if (!r2.ok) throw new Error('avatar ' + r2.status);
            }
            if (typeof ctx.getOneCharacter === 'function') await ctx.getOneCharacter(ce.avatar); else await ctx.getCharacters();
            const av = ce.avatar;
            view.ce = null;
            toast(t('you_saved'));
            openDossier(av);
        } else {
            const fd = new FormData();
            fd.append('ch_name', name);
            ['description', 'personality', 'scenario', 'first_mes', 'mes_example', 'creator_notes', 'system_prompt', 'post_history_instructions', 'creator', 'character_version'].forEach(k => fd.append(k, F[k]));
            fd.append('tags', '');
            fd.append('talkativeness', String(talk));
            fd.append('fav', String(!!ce.fav));
            fd.append('depth_prompt_prompt', F.depth_prompt);
            fd.append('depth_prompt_depth', String(depth));
            fd.append('depth_prompt_role', ce.role);
            greets.forEach(g => fd.append('alternate_greetings', g));
            if (ce.file) fd.append('avatar', ce.file);
            const r = await fetch('/api/characters/create', { method: 'POST', headers: getRequestHeaders({ omitContentType: true }), body: fd, cache: 'no-cache' });
            if (!r.ok) throw new Error('create ' + r.status);
            const av = (await r.text()).trim();
            if (av) {
                const data = { extensions: { talkativeness: talk } };
                ['description', 'personality', 'scenario', 'first_mes', 'mes_example', 'creator_notes', 'system_prompt', 'post_history_instructions'].forEach(k => { data[k] = F[k]; });
                data.alternate_greetings = greets;
                data.extensions.depth_prompt = { prompt: F.depth_prompt, depth, role: ce.role };
                await fetch('/api/characters/merge-attributes', { method: 'POST', headers: getRequestHeaders(), body: JSON.stringify({ avatar: av, description: F.description, personality: F.personality, scenario: F.scenario, first_mes: F.first_mes, mes_example: F.mes_example, creatorcomment: F.creator_notes, talkativeness: talk, data }) }).catch(() => null);
            }
            await getContext().getCharacters();
            view.ce = null;
            toast(t('ce_created', { name }));
            if (av && (getContext().characters || []).some(c => c.avatar === av)) openDossier(av, 'deck'); else { view.screen = 'deck'; render(); }
        }
    } catch (e) {
        console.error('[Tavern Suite Menu] character save', e);
        toast(t('save_failed'));
    } finally { rt.ceBusy = false; }
}

export async function deleteCharEdit() {
    const ce = view.ce;
    if (!ce || !ce.avatar || rt.ceBusy) return;
    if (!ce.del) { ce.del = true; render(); return; }
    rt.ceBusy = true;
    try {
        const ok = await deleteCharacter(ce.avatar, { deleteChats: false });
        if (!ok) throw new Error('not deleted');
        view.ce = null; view.dossier = null;
        view.screen = 'deck';
        render();
        toast(t('ce_deleted'));
    } catch (e) {
        console.error('[Tavern Suite Menu] character delete', e);
        toast(t('save_failed'));
    } finally { rt.ceBusy = false; }
}
