import { getContext } from '../../../../extensions.js';
import en from './en.js';
import ru from './ru.js';

const I18N = { en, ru };

export function lang(settings) {
    if (settings && (settings.language === 'ru' || settings.language === 'en')) return settings.language;
    let loc = '';
    try { loc = String((getContext().getCurrentLocale && getContext().getCurrentLocale()) || localStorage.getItem('language') || navigator.language || ''); } catch (e) { /* ignore */ }
    return /^ru/i.test(loc) ? 'ru' : 'en';
}

export function translate(key, vars, settings) {
    let s = (I18N[lang(settings)] || I18N.en)[key];
    if (s === undefined) s = I18N.en[key];
    if (s === undefined) s = key;
    if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
    return s;
}
