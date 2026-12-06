export const SIDEBAR_STORAGE_KEY = 'cc_sidebar';

export function readSidebarCollapsed(): boolean {
    try {
        return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'collapsed';
    } catch {
        return false;
    }
}

/** Marca o <html>; o CSS (variante "collapsed") cuida da largura e do que aparece. */
export function saveSidebarCollapsed(collapsed: boolean) {
    try {
        if (collapsed) localStorage.setItem(SIDEBAR_STORAGE_KEY, 'collapsed');
        else localStorage.removeItem(SIDEBAR_STORAGE_KEY);
    } catch {
        // sem storage: vale só até recarregar
    }
    if (collapsed) document.documentElement.dataset.sidebar = 'collapsed';
    else delete document.documentElement.dataset.sidebar;
}

/** Roda no <head> junto com o tema, para o menu já abrir recolhido sem "pular". */
export const SIDEBAR_INIT_SCRIPT = `(function(){
  try { if (localStorage.getItem('${SIDEBAR_STORAGE_KEY}') === 'collapsed') document.documentElement.dataset.sidebar = 'collapsed'; } catch(e){}
})();`;