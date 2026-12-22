const escAttr = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const SUIT = {
    spade: 'M12 2s8 7 8 12a4 4 0 0 1-7 2.6L14 22h-4l1-5.4A4 4 0 0 1 4 14c0-5 8-12 8-12z',
    heart: 'M12 21s-8-5.2-8-11.2A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.8C20 15.8 12 21 12 21z',
    club: 'M12 3a3.6 3.6 0 0 1 3.4 4.8A3.6 3.6 0 1 1 13 14l1 7h-4l1-7a3.6 3.6 0 1 1-2.4-6.2A3.6 3.6 0 0 1 12 3z',
    diamond: 'M12 2l7 10-7 10-7-10z',
};
export const SUITS = ['spade', 'heart', 'club', 'diamond'];
export const RANKS = ['K', 'Q', 'J', 'A'];

export const ico = (d, size = 24, stroke = '#e9dfcc', sw = 1.6) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${sw}" aria-hidden="true">${d}</svg>`;

export const I = {
    clock: '<circle cx="12" cy="13" r="8"></circle><path d="M12 13V9M12 13l3 2M10 2h4M12 2v3"></path>',
    mail: '<rect x="3" y="6" width="18" height="13" rx="1.5"></rect><path d="M3 7l9 6 9-6"></path>',
    key: '<circle cx="8" cy="15" r="4"></circle><path d="M11 12l9-9M17 6l3 3M15 8l2 2"></path>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"></rect><path d="M11 18h2"></path>',
    gear: '<circle cx="12" cy="12" r="3"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"></path>',
    x: '<path d="M6 6l12 12M18 6L6 18"></path>',
    scroll: '<path d="M5 4h11l3 3v13H5z M9 9h7M9 13h7M9 17h4"></path>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="1"></rect><path d="M3 10h18M8 3v4M16 3v4"></path>',
    ear: '<path d="M7 10a5 5 0 0 1 10 0c0 3-3 3-3 6a2 2 0 0 1-4 0M5 9a7 7 0 0 1 3-5"></path>',
    gift: '<rect x="4" y="8" width="16" height="13" rx="1"></rect><path d="M12 8v13M4 12h16M12 8c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1"></path>',
    star: '<path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 17l-6.5 4 2-7.5L2 9h7z"></path>',
    cards: '<rect x="3" y="4" width="8" height="12" rx="1" transform="rotate(-8 7 10)"></rect><rect x="12" y="6" width="8" height="12" rx="1" transform="rotate(8 16 12)"></rect>',
    frame: '<rect x="4" y="4" width="16" height="16" rx="1"></rect><path d="M4 16l5-5 4 4 3-3 4 4"></path><circle cx="15" cy="9" r="1.6"></circle>',
    user: '<circle cx="12" cy="8" r="4"></circle><path d="M4 21c1-5 4-7 8-7s7 2 8 7"></path>',
    left: '<path d="M15 5l-7 7 7 7"></path>',
    right: '<path d="M9 5l7 7-7 7"></path>',
    imp: '<path d="M12 3v12M7 10l5 5 5-5M4 19h16"></path>',
    plus: '<path d="M12 5v14M5 12h14"></path>',
    group: '<circle cx="9" cy="8" r="3.2"></circle><path d="M3 20c.6-4 3-6 6-6s5.4 2 6 6"></path><circle cx="17" cy="9" r="2.4"></circle><path d="M16 14.2c2.6.2 4.4 2 5 5.3"></path>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z M13 7l4 4"></path>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle>',
    eyeDim: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" stroke-dasharray="3 3"></path><circle cx="12" cy="12" r="3"></circle>',
    eyeOff: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.8M6.1 7.4C3.6 9.2 2 12 2 12s4 6 10 6a9.6 9.6 0 0 0 4.3-1"></path><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"></path><circle cx="7.5" cy="8.5" r="1.5"></circle>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"></rect><circle cx="9" cy="9" r="1.3"></circle><circle cx="15" cy="15" r="1.3"></circle><circle cx="15" cy="9" r="1.3"></circle><circle cx="9" cy="15" r="1.3"></circle>',
};

export const RABBIT = `<svg width="64" height="64" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="9" cy="6.6" rx="2" ry="5.2" fill="#ece0c6" transform="rotate(-13 9 6.6)"></ellipse><ellipse cx="15" cy="6.6" rx="2" ry="5.2" fill="#ece0c6" transform="rotate(13 15 6.6)"></ellipse><ellipse cx="9" cy="6.8" rx=".9" ry="3.6" fill="#c03a4b" transform="rotate(-13 9 6.8)"></ellipse><ellipse cx="15" cy="6.8" rx=".9" ry="3.6" fill="#c03a4b" transform="rotate(13 15 6.8)"></ellipse><circle cx="12" cy="14.5" r="5.6" fill="#ece0c6"></circle><circle cx="10" cy="13.8" r=".8" fill="#2a1d18"></circle><circle cx="14" cy="13.8" r=".8" fill="#2a1d18"></circle><path d="M11.3 15.8h1.4l-.7.8z" fill="#c03a4b"></path></svg>`;
export const GEM = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 10-7 10-7-10z" fill="#8f1d2c"></path></svg>';
export const SPARK = s => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z" fill="#e8c882"></path></svg>`;
export const suitSvg = (k, size, fill) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SUIT[k]}" fill="${fill}"></path></svg>`;
export const HEART_ON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="' + SUIT.heart + '" fill="#c03a4b"></path></svg>';
export const HEART_OFF = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#c6a15b" stroke-width="1.6" aria-hidden="true"><path d="' + SUIT.heart + '"></path></svg>';
export const SILHOUETTE = `<svg width="140" height="200" viewBox="0 0 220 300" fill="none" stroke="#e9dfcc" stroke-opacity="0.3" stroke-width="3" aria-hidden="true" style="position:absolute;left:50%;bottom:70px;margin-left:-70px"><circle cx="110" cy="78" r="46"></circle><path d="M30 300 C30 200 60 150 110 150 C160 150 190 200 190 300"></path></svg>`;

export const MEDAL_RING = `<svg width="86" height="86" viewBox="0 0 86 86" fill="none" aria-hidden="true">
    <circle cx="43" cy="43" r="38" stroke="#c6a15b" stroke-width="2"></circle>
    <circle cx="43" cy="43" r="32" stroke="#c6a15b" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2 3"></circle>
    <path d="M8 60 C2 40 10 18 30 8 M14 66 C26 74 38 76 50 74" stroke="#5f7a4a" stroke-width="2"></path>
    <circle cx="12" cy="28" r="5" fill="#8f1d2c"></circle><circle cx="12" cy="28" r="2.4" fill="#c03a4b"></circle>
    <circle cx="74" cy="66" r="5" fill="#8f1d2c"></circle><circle cx="74" cy="66" r="2.4" fill="#c03a4b"></circle></svg>`;

export const MOTES = [[380, 9, 0, 6, '#e8c882'], [470, 12, -4, 5, '#f3e6c8'], [560, 10, -7, 7, '#c03a4b'], [640, 13, -2, 5, '#e8c882']]
    .map(([l, d, dl, s, c]) => `<div class="hub-mote" style="left:${l}px;animation-duration:${d}s;animation-delay:${dl}s"><svg width="${s}" height="${s}" viewBox="0 0 6 6" aria-hidden="true"><circle cx="3" cy="3" r="3" fill="${c}"></circle></svg></div>`).join('');

export const CARD_BACK = `<svg width="100%" height="100%" viewBox="0 0 300 440" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id="hubBack" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="24" fill="#3a0c16"></rect><path d="M0 12h24M12 0v24" stroke="#c6a15b" stroke-opacity=".35" stroke-width="1.2"></path><circle cx="12" cy="12" r="2.2" fill="#c6a15b" fill-opacity=".5"></circle></pattern></defs>
    <rect x="0" y="0" width="300" height="440" rx="16" fill="#efe5d0"></rect>
    <rect x="14" y="14" width="272" height="412" rx="10" fill="url(#hubBack)" stroke="#c6a15b" stroke-width="2"></rect>
    <path d="M150 170 l40 50 -40 50 -40 -50z" fill="#8f1d2c" stroke="#e8c882" stroke-width="3"></path></svg>`;

export const GIFT_BOX = got => `<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="26" width="44" height="30" rx="2" fill="${got ? '#2f4a42' : '#8f1d2c'}"></rect><rect x="7" y="18" width="50" height="10" rx="2" fill="${got ? '#3d5c52' : '#a8283a'}"></rect><rect x="29" y="18" width="6" height="38" fill="#e8c882"></rect><path d="M32 18c-6-10-16-10-14-3 1 4 9 3 14 3zM32 18c6-10 16-10 14-3-1 4-9 3-14 3z" fill="none" stroke="#e8c882" stroke-width="3"></path></svg>`;

export const SEAL_ICON = '<path d="M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16l-5 3 1.2-5.6L4 9.6 9.6 9z"></path>';
export const QUILL = '<path d="M20 4c-6 0-11 5-13 11l-2 5 5-2c6-2 11-7 11-13z"></path><path d="M7 15l5-5"></path>';
export const ICO_SEAL = '<path d="M6 12l4 4 8-9"></path>';

export const SLIP_ICON = {
    look: I.eye,
    soul: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"></path>',
    voice: '<path d="M4 5h16v11H9l-5 4z"></path>',
    ai: '<rect x="5" y="10" width="14" height="10" rx="1"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path>',
    notes: '<path d="M6 3h9l4 4v14H6z"></path><path d="M14 3v5h5M9 13h7M9 17h5"></path>',
    about: I.eye,
    prompt: '<path d="M4 6h16M4 12h10M4 18h7"></path>',
    lore: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"></path><path d="M5 17a3 3 0 0 1 3-3h11"></path>',
};

export const BOOK_CORNER = `<svg width="70" height="70" viewBox="0 0 70 70" fill="none" aria-hidden="true"><path d="M4 66V20C4 10 10 4 20 4h46" stroke="#c6a15b" stroke-width="2.5"></path><path d="M12 66V26c0-8 6-14 14-14h40" stroke="#c6a15b" stroke-opacity=".5" stroke-width="1.2"></path><path d="M10 10c10 2 14 8 14 16M10 10c2 10 8 14 16 14" stroke="#e8c882" stroke-width="1.6"></path><circle cx="10" cy="10" r="4" fill="#e8c882"></circle></svg>`;
export const FLOURISH = `<svg width="120" height="14" viewBox="0 0 120 14" fill="none" aria-hidden="true"><path d="M2 7h44M74 7h44" stroke="#8f1d2c" stroke-opacity=".5"></path><path d="M60 2l5 5-5 5-5-5z" fill="#8f1d2c"></path><path d="M48 7c4-5 8-5 10 0M72 7c-4-5-8-5-10 0" stroke="#8f1d2c"></path></svg>`;

export const BG_ART = `<svg viewBox="0 0 1520 980" fill="none" aria-hidden="true">
    <defs><radialGradient id="hbMoon" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f3e6c8" stop-opacity="0.9"></stop><stop offset="60%" stop-color="#c6a15b" stop-opacity="0.18"></stop><stop offset="100%" stop-color="#c6a15b" stop-opacity="0"></stop></radialGradient>
    <pattern id="hbCheck" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#1b1418"></rect><rect x="40" y="40" width="40" height="40" fill="#1b1418"></rect></pattern></defs>
    <circle cx="930" cy="230" r="230" fill="url(#hbMoon)"></circle>
    <path d="M560 760 V300 Q560 150 700 150 Q840 150 840 300 V760" stroke="#c6a15b" stroke-opacity="0.22" stroke-width="3"></path>
    <path d="M600 760 V310 Q600 190 700 190 Q800 190 800 310 V760" stroke="#c6a15b" stroke-opacity="0.12" stroke-width="2"></path>
    <path d="M700 190 V760 M600 420 H800 M600 600 H800" stroke="#c6a15b" stroke-opacity="0.12" stroke-width="2"></path>
    <path d="M1010 760 V330 Q1010 190 1140 190 Q1270 190 1270 330 V760" stroke="#c6a15b" stroke-opacity="0.18" stroke-width="3"></path>
    <path d="M1140 190 V760 M1010 450 H1270" stroke="#c6a15b" stroke-opacity="0.1" stroke-width="2"></path>
    <path d="M0 760 L1520 760 L1520 980 L0 980 Z" fill="url(#hbCheck)" opacity="0.9"></path>
    <path d="M0 760 L1520 760" stroke="#c6a15b" stroke-opacity="0.25"></path></svg>`;

export const FALLING = [
    ['15%', 17, -3, `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="${SUIT.heart}" fill="#8f1d2c"></path></svg>`],
    ['52%', 22, -9, `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="${SUIT.spade}" fill="#c6a15b" fill-opacity="0.7"></path></svg>`],
    ['70%', 19, -14, `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="${SUIT.diamond}" fill="#8f1d2c" fill-opacity="0.85"></path></svg>`],
    ['29%', 25, -6, `<svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#e9dfcc" fill-opacity="0.5"></circle></svg>`],
    ['90%', 21, -1, `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="${SUIT.heart}" fill="#8f1d2c"></path></svg>`],
].map(([l, d, dl, s]) => `<div class="hub-fall" style="left:${l};animation-duration:${d}s;animation-delay:${dl}s">${s}</div>`).join('');

export const img = (src, cls = '', alt = '') => src ? `<img ${cls ? `class="${cls}" ` : ''}src="${escAttr(src)}" alt="${escAttr(alt)}" loading="lazy" decoding="async" draggable="false">` : '';
