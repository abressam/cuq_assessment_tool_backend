// Kept out of the client module so the server layout can inline it.

export const LANG_KEY = 'cuq.lang';
export const THEME_KEY = 'cuq.theme';

/**
 * Runs in <head> before the page paints, so a saved dark theme or English never flashes
 * in light mode or Portuguese first.
 */
export const PREFS_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem('${THEME_KEY}')||'system';var k=t==='dark'||(t==='system'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);d.dataset.theme=k?'dark':'light';var l=localStorage.getItem('${LANG_KEY}');if(l!=='pt'&&l!=='en'){l=(navigator.language||'').toLowerCase().indexOf('pt')===0?'pt':'en'}d.lang=l==='en'?'en':'pt-BR'}catch(e){}})();`;

