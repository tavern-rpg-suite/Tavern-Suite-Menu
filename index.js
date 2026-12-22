import { getContext } from '../../../extensions.js';
import { eventSource, event_types } from '../../../../script.js';
import './suite-core.js';   // the suite's shared core: one seal for the floating buttons, the request queue, one "when and where"
import { rt, view, setHooks, loadSettings } from './state.js';
import { snapSoon } from './suite.js';
import { openHub, refresh, preloadCss } from './host.js';
import { renderMain } from './views/main.js';
import { renderPanel, patchPanel, fitReader, hydrateRooms } from './views/panels.js';
import { renderDeck } from './views/deck.js';
import { renderDossier, renderGroup } from './views/dossier.js';
import { renderParty } from './views/party.js';
import { renderCharEdit } from './views/char-edit.js';
import { renderYou } from './views/you.js';
import { renderDiary, renderMapPage, hydrateMapRoom } from './views/diary-map.js';
import { stopWatchers, onClick, onInput, onChange, onKeydownInHub, onKey } from './events.js';
import { renderSettings, renderButton, installToastMotion } from './settings.js';

function renderScreen(screen) {
    if (screen === 'deck') return renderDeck();
    if (screen === 'dossier') return renderDossier();
    if (screen === 'group') return renderGroup();
    if (screen === 'party') return renderParty();
    if (screen === 'you') return renderYou();
    if (screen === 'char') return renderCharEdit();
    if (screen === 'diary') return renderDiary();
    if (screen === 'map') return renderMapPage();
    return renderMain();
}

setHooks({
    renderScreen,
    renderPanel,
    patchPanel,
    fitReader,
    hydrateRooms,
    hydrateMapRoom,
    stopWatchers,
    onClick,
    onInput,
    onChange,
    onKeydownInHub,
    onKey,
});

function onChatChanged() {
    renderButton();
    snapSoon();
    rt.recentCache.at = 0;
    if (rt.isOpen && view.screen === 'main') refresh(true);
}

jQuery(() => {
    loadSettings();
    if (rt.settings.enabled) preloadCss();
    try { installToastMotion(); } catch (e) { console.warn('[Suite Menu] toast motion', e); }
    renderSettings();
    renderButton();
    eventSource.on(event_types.CHAT_CHANGED, onChatChanged);
    [event_types.MESSAGE_RECEIVED, event_types.MESSAGE_EDITED, event_types.MESSAGE_SWIPED, event_types.MESSAGE_DELETED].forEach(ev => { if (ev) eventSource.on(ev, snapSoon); });
    window.addEventListener('rpg:scene-updated', snapSoon);
    let shown = false;
    eventSource.on(event_types.APP_READY, () => {
        if (shown) return;
        shown = true;
        renderButton();
        if (rt.settings.enabled && rt.settings.onStartup) setTimeout(() => openHub('main'), 300);
    });
    try {
        const ctx = getContext();
        if (ctx.SlashCommandParser && ctx.SlashCommand) {
            ctx.SlashCommandParser.addCommandObject(ctx.SlashCommand.fromProps({
                name: 'hub',
                callback: () => { openHub('main'); return ''; },
                helpString: 'Open the Tavern Suite Menu menu.',
            }));
        }
    } catch (e) { /* older SillyTavern */ }
});
