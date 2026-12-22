export const MODULE = 'rpg_hub';
export const BASE = new URL('.', import.meta.url).href;
export const PER_PAGE = 4;
export const SNAP_MAX = 40;
export const DAY_PARTS = ['morning', 'day', 'evening', 'night'];
export const ACCENTS = ['#c6a15b', '#c03a4b', '#9fb7c9', '#a7c08f'];

export const defaults = {
    enabled: true,
    onStartup: true,
    bg: 'scene',          // scene | random | st
    accent: '#c6a15b',
    motion: 'full',       // full | calm
    language: '',         // '' = follow SillyTavern
    sound: true,          // small game sounds on choices
    hidden: [],           // characters/groups kept out of the menu ('c:avatar' | 'g:id'); SillyTavern is untouched
    showcase: [],         // tag ids: when set, the menu shows only what carries one of them
    volume: 40,           // 0..100
    snaps: {},            // chatId -> what the menu shows for that chat when it is not open
    seen: {},             // chatId -> { chron, heard } — for the red gem on a medallion
};

export const SUITE = { map: /\brpg[\s_-]*map\b/i, diary: /\brpg[\s_-]*diary\b/i, phone: /\brpg[\s_-]*phone\b/i, dungeons: /\brpg[\s_-]*dungeons?\b/i };
export const SUITE_KEY = { rpg_map_engine: 'map', rpg_diary: 'diary', rpg_phone: 'phone', rpg_dungeons: 'dungeons' };

export const SAD_FACES = ['anger', 'annoyance', 'disappointment', 'disapproval', 'disgust', 'embarrassment', 'fear', 'grief', 'nervousness', 'remorse', 'sadness', 'confusion'];

export const CE_TEXT = ['description', 'personality', 'scenario', 'first_mes', 'mes_example', 'creator_notes', 'system_prompt', 'post_history_instructions', 'creator', 'character_version', 'depth_prompt'];
export const DEPTH_ROLES = ['system', 'user', 'assistant'];

export const PERSONA_PER = 6;
export const PERSONA_POS = [[0, 'you_pos0'], [2, 'you_pos2'], [3, 'you_pos3'], [4, 'you_pos4'], [9, 'you_pos9']];
export const LORE_TINTS = ['#5a1626', '#2f4a42', '#33404d', '#4a3a24', '#3a2a46', '#5a3a20', '#24343a'];

export const TAG_COLORS = ['', '#8f1d2c', '#c03a4b', '#c6a15b', '#6b4a2c', '#2f4a42', '#33404d', '#5a2f45', '#3a2a36'];

export const DIARY_TABS = ['entries', 'events', 'people', 'gifts', 'summary'];
export const BOOK_LINES = 21;
export const BOOK_CHARS = 44;

export const PIN_POS = {
    1: [[187, 120]],
    2: [[60, 150], [314, 150]],
    3: [[187, 30], [31, 300], [345, 300]],
    4: [[40, 40], [334, 40], [40, 300], [334, 300]],
    5: [[187, 10], [20, 190], [354, 190], [80, 390], [294, 390]],
};

export const PARTY_PER = 14;
export const PANEL_PER = { chronicle: 6, calendar: 9, gifts: 4, recent: 4, rooms: 8 };
export const HEARD_PER = 6;
export const CAL_GLYPHS = ['spade', 'heart', 'club', 'diamond'];

export const SCROLL_AREAS = ['.fs-obody', '.ce-greets', '.hub-pop', '.hub-sheet .list', '.hub-mtree .list', '.cal-zoom .tx', '.hr-paper .fit', '.hr-scene .fit', 'textarea'];

export const SOUND_OF = {
    select: ['tab', 'sel', 'tag-pick', 'm-room', 'm-map', 'd-tab', 'gsel', 'y-pick', 'sort-toggle', 'week', 'talk', 'pop', 'ds-bg', 'tag-assign', 'tag-color', 'ce-fav', 'ce-edit', 'ce-role', 'ce-depth', 'ce-g-del', 'y-def', 'y-pos', 'y-role', 'y-depth', 'y-lore-set', 'hide', 'showcase', 'showcase-clear', 'h-tab'],
    deal: ['ge-toggle', 'deck', 'new-group', 'edit-group', 'page', 'goto', 'ge-page', 'y-page', 'p-zoom'],
    page: ['ce-open', 'ce-close', 'y-open', 'y-close', 'ce-g-add', 'chronicle', 'heard', 'calendar', 'gifts', 'recent', 'rooms', 'diary', 'map', 'persona', 'd-page', 'dossier', 'open-dossier', 'open-group', 'pp', 'pp-go'],
    seal: ['h-open', 'dungeons', 'ge-save', 'start', 'open-recent', 'y-save', 'tag-new', 'tag-save', 'ce-save'],
    back: ['home', 'party-back', 'panel-close', 'ce-back', 'dossier-back', 'group-back', 'h-close'],
    close: ['close'],
};
