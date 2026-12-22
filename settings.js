import { getContext } from '../../../extensions.js';
import { ACCENTS } from './constants.js';
import { rt, view, t, save, esc, sound } from './state.js';
import { openHub, closeHub } from './host.js';

export function settingsHtml() {
    const opt = (v, cur, label) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
    const sub = (title, body) => `<div class="rhub-sub"><div class="rhub-subhead">${title}</div>${body}</div>`;
    return `
    <div class="inline-drawer-toggle inline-drawer-header"><b><i class="fa-solid fa-crown"></i> Tavern Suite Menu</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
    <div class="inline-drawer-content">
        <div class="rhub-top">
            <label class="checkbox_label"><input type="checkbox" id="rhub-enabled" ${rt.settings.enabled ? 'checked' : ''}><span>${esc(t('set_enabled'))}</span></label>
            <select id="rhub-lang" class="text_pole" aria-label="${esc(t('set_lang'))}" title="${esc(t('set_lang'))}">${opt('', rt.settings.language, t('lang_auto'))}${opt('en', rt.settings.language, 'English')}${opt('ru', rt.settings.language, 'Русский')}</select>
        </div>
        ${sub(`🚪 ${esc(t('sec_open'))}`, `
            <div class="rhub-row"><label class="checkbox_label"><input type="checkbox" id="rhub-startup" ${rt.settings.onStartup ? 'checked' : ''}><span>${esc(t('set_startup'))}</span></label></div>
            <div class="rhub-row"><div id="rhub-open" class="menu_button"><i class="fa-solid fa-crown"></i> ${esc(t('open_menu'))}</div></div>`)}
        ${sub(`🎨 ${esc(t('sec_look'))}`, `
            <div class="rhub-row"><label for="rhub-bg">${esc(t('set_bg'))}</label><select id="rhub-bg" class="text_pole">${opt('scene', rt.settings.bg, t('bg_scene'))}${opt('random', rt.settings.bg, t('bg_random'))}${opt('st', rt.settings.bg, t('bg_st'))}</select></div>
            <div class="rhub-hint">${esc(t('set_bg_hint'))}</div>
            <div class="rhub-row"><label>${esc(t('set_accent'))}</label><div class="rhub-swatches">${ACCENTS.map(c => `<span class="rhub-swatch${c === rt.settings.accent ? ' on' : ''}" data-c="${c}" style="background:${c}" title="${c}" role="button" tabindex="0"></span>`).join('')}</div></div>
            <div class="rhub-row"><label for="rhub-motion">${esc(t('set_motion'))}</label><select id="rhub-motion" class="text_pole">${opt('full', rt.settings.motion, t('motion_full'))}${opt('calm', rt.settings.motion, t('motion_calm'))}</select></div>`)}
        ${sub(`🔊 ${esc(t('sec_sound'))}`, `
            <div class="rhub-row"><label class="checkbox_label"><input type="checkbox" id="rhub-sound" ${rt.settings.sound ? 'checked' : ''}><span>${esc(t('set_sound'))}</span></label><input type="range" id="rhub-volume" min="0" max="100" step="5" value="${rt.settings.volume}" aria-label="${esc(t('set_volume'))}" style="flex:1;max-width:160px"></div>`)}
    </div>`;
}

export function renderSettings() {
    let box = document.getElementById('rpg-hub-settings');
    const wasOpen = box && box.querySelector('.inline-drawer-content') && getComputedStyle(box.querySelector('.inline-drawer-content')).display !== 'none';
    if (!box) {
        const parent = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
        if (!parent) return;
        box = document.createElement('div');
        box.id = 'rpg-hub-settings';
        box.className = 'rpg-hub-settings inline-drawer';
        parent.appendChild(box);
    }
    box.innerHTML = settingsHtml();
    if (wasOpen) {
        const c = box.querySelector('.inline-drawer-content');
        if (c) c.style.display = 'block';
        const ic = box.querySelector('.inline-drawer-icon');
        if (ic) { ic.classList.remove('down', 'fa-circle-chevron-down'); ic.classList.add('up', 'fa-circle-chevron-up'); }
    }
    box.querySelector('#rhub-enabled').addEventListener('change', e => { rt.settings.enabled = e.target.checked; save(); renderButton(); if (!rt.settings.enabled) closeHub(); });
    box.querySelector('#rhub-startup').addEventListener('change', e => { rt.settings.onStartup = e.target.checked; save(); });
    box.querySelector('#rhub-bg').addEventListener('change', e => { rt.settings.bg = ['scene', 'random', 'st'].includes(e.target.value) ? e.target.value : 'scene'; view.bgOverride = null; save(); });
    box.querySelector('#rhub-sound').addEventListener('change', e => { rt.settings.sound = e.target.checked; save(); if (rt.settings.sound) sound('select'); });
    box.querySelector('#rhub-volume').addEventListener('change', e => { rt.settings.volume = Math.max(0, Math.min(100, Number(e.target.value) || 0)); save(); sound('select'); });
    box.querySelector('#rhub-motion').addEventListener('change', e => { rt.settings.motion = e.target.value === 'calm' ? 'calm' : 'full'; save(); });
    box.querySelector('#rhub-lang').addEventListener('change', e => { rt.settings.language = ['en', 'ru'].includes(e.target.value) ? e.target.value : ''; save(); renderSettings(); renderButton(); });
    box.querySelectorAll('.rhub-swatch').forEach(s => {
        const pick = () => { if (ACCENTS.includes(s.dataset.c)) { rt.settings.accent = s.dataset.c; save(); renderSettings(); } };
        s.addEventListener('click', pick);
        s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    box.querySelector('#rhub-open').addEventListener('click', () => openHub('main'));
}

export function fitTopBar() {
    const bar = document.getElementById('top-settings-holder');
    if (!bar) return;
    const crown = document.getElementById('rpg-hub-top');
    bar.style.removeProperty('--topBarIconSize');
    const on = !!crown && crown.style.display !== 'none' && window.innerWidth <= 480;
    bar.classList.toggle('rhub-fit', on);
    if (!on) return;
    const icons = [...bar.querySelectorAll(':scope > .drawer .drawer-icon')].filter(i => i.getClientRects().length);
    const used = icons.reduce((w, i) => w + i.getBoundingClientRect().width, 0);
    const room = bar.clientWidth - 2;
    if (!icons.length || used <= room) return;
    const now = parseFloat(getComputedStyle(icons[0]).fontSize) || 30;
    bar.style.setProperty('--topBarIconSize', Math.max(16, Math.floor(now * room / used)) + 'px');
}

export function watchTopBar() {
    const bar = document.getElementById('top-settings-holder');
    if (!bar || rt.fitWatch) return;
    rt.fitWatch = new MutationObserver(() => { clearTimeout(rt.fitTimer); rt.fitTimer = setTimeout(fitTopBar, 150); });
    rt.fitWatch.observe(bar, { childList: true });
}

export function renderTopButton() {
    const bar = document.getElementById('top-settings-holder');
    if (!bar) return false;
    let b = document.getElementById('rpg-hub-top');
    if (!b) {
        b = document.createElement('div');
        b.id = 'rpg-hub-top';
        b.className = 'drawer';
        b.innerHTML = '<div class="rhub-top-toggle"><div class="drawer-icon fa-solid fa-crown fa-fw closedIcon interactable" role="button" tabindex="0"></div></div>';
        bar.appendChild(b);
        const ic = b.querySelector('.drawer-icon');
        ic.addEventListener('click', () => openHub('main'));
        ic.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openHub('main'); } });
    }
    const ic = b.querySelector('.drawer-icon');
    ic.title = t('open_menu');
    ic.setAttribute('aria-label', t('open_menu'));
    b.style.display = rt.settings.enabled ? '' : 'none';
    fitTopBar();
    watchTopBar();
    return true;
}

export function renderButton() {
    if (renderTopButton()) { const old = document.getElementById('rpg-hub-btn'); if (old) old.remove(); return; }
    let c = document.getElementById('rpg-buttons-container');
    if (!c) {
        c = document.createElement('div');
        c.id = 'rpg-buttons-container';
        c.setAttribute('style', 'position:fixed; bottom:20px; right:20px; display:flex; gap:15px; z-index:3000;');
        document.body.appendChild(c);
    }
    let b = document.getElementById('rpg-hub-btn');
    if (!b) {
        b = document.createElement('div');
        b.id = 'rpg-hub-btn';
        b.className = 'rpg-floating-btn';
        b.setAttribute('role', 'button');
        b.tabIndex = 0;
        b.innerHTML = '<i class="fa-solid fa-crown"></i>';
        b.addEventListener('click', () => openHub('main'));
        b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openHub('main'); } });
        c.appendChild(b);
    }
    b.title = t('open_menu');
    b.setAttribute('aria-label', t('open_menu'));
    b.style.display = rt.settings.enabled && getContext().chatId ? 'flex' : 'none';
}

export function installToastMotion() {
    const $j = window.jQuery, tr = window.toastr;
    if (!$j || !tr || !tr.options || $j.fn.tsmToastOut) return;
    const still = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    $j.fn.tsmToastIn = function (o) { this.removeClass('tsm-out'); return this.fadeIn(o || {}); };
    $j.fn.tsmToastOut = function (o) {
        o = o || {};
        if (still()) return this.fadeOut(o);
        this.addClass('tsm-out');
        return this.animate({ opacity: 0 }, { duration: 320, easing: 'linear', complete: function () { $j(this).hide(); if (typeof o.complete === 'function') o.complete.call(this); } });
    };
    tr.options.showMethod = 'tsmToastIn';
    tr.options.hideMethod = 'tsmToastOut';
    tr.options.hideDuration = 320;
    tr.options.progressBar = true;
    ['info', 'success', 'warning', 'error'].forEach(k => {
        const orig = tr[k];
        if (typeof orig !== 'function' || orig.__tsm) return;
        const wrapped = function () {
            const el = orig.apply(this, arguments);
            try {
                const msg = el && el.find ? String(el.find('.toast-message').text() || '').trim() : '';
                if (/(…|\.\.\.)$/.test(msg)) el.addClass('tsm-busy');
            } catch (e) { /* plain toast */ }
            return el;
        };
        wrapped.__tsm = true;
        tr[k] = wrapped;
    });
}

window.addEventListener('resize', () => { clearTimeout(rt.fitTimer); rt.fitTimer = setTimeout(fitTopBar, 150); });
