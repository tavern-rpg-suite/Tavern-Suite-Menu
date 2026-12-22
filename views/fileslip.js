import { ico, QUILL, ICO_SEAL, SLIP_ICON } from '../icons.js';
import { view, t, esc } from '../state.js';

export function fsSlip(key, act, cls, title, filled, body, empty, count, style) {
    const just = (view.ce && view.ce.just === key) || (view.yedit && view.yedit.just === key);
    return `<button type="button" class="hub-btn fs-slip ${cls}${filled ? ' filled' : ''}${just ? ' just' : ''}" data-act="${act}" data-slip="${key}" style="${style || ''}">
        <span class="fs-hd">${ico(SLIP_ICON[key] || QUILL, 18, 'currentColor', 1.8)}<b>${esc(title)}</b>${count ? `<i>${esc(count)}</i>` : ''}</span>
        <span class="fs-body">${filled ? body : `<span class="fs-empty">${esc(empty)}</span>`}</span>
        <span class="fs-seal">${ico(ICO_SEAL, 16, '#ffe2a8', 3)}</span>
        <span class="fs-pen">${ico(QUILL, 18, '#ffe2a8', 1.8)}<span>${esc(t(filled ? 'fs_edit' : 'fs_fill'))}</span></span>
    </button>`;
}

export function fsOverlay(key, closeAct, title, ask, inner) {
    return `<div class="fs-veil" data-act="${closeAct}">
        <div class="fs-open hub-paper fs-${key}" data-stop2="1">
            <div class="hub-inner"></div>
            <span class="fs-tape"></span>
            <div class="fs-ohd">${ico(SLIP_ICON[key] || QUILL, 24, '#8f1d2c', 1.8)}<span class="tt">${esc(title)}</span></div>
            <div class="fs-ask">${esc(ask)}</div>
            <div class="fs-obody">${inner}</div>
            <div class="fs-ofoot"><span class="fs-hint">${esc(t('fs_esc'))}</span><span style="flex:1"></span><button type="button" class="hub-btn fs-done" data-act="${closeAct}">${ico(ICO_SEAL, 18, '#ffe2a8', 2.6)}${esc(t('fs_done'))}</button></div>
        </div>
    </div>`;
}
