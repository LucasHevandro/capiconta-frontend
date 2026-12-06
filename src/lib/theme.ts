export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'cc_theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

export function readThemePreference(): ThemePreference {
    try {
        const value = localStorage.getItem(THEME_STORAGE_KEY);
        return value === 'light' || value === 'dark' ? value : 'system';
    } catch {
        return 'system';
    }
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
    if (preference !== 'system') return preference;
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

/** Aplica o tema no <html>; as variáveis de cor do globals.css fazem o resto. */
export function applyTheme(preference: ThemePreference) {
    document.documentElement.dataset.theme = resolveTheme(preference);
}

export function saveThemePreference(preference: ThemePreference) {
    try {
        if (preference === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
        else localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
        // modo privado sem storage: o tema vale só até recarregar
    }
    applyTheme(preference);
}

/**
 * Roda no <head> antes da página aparecer, para não piscar o tema errado.
 * Também acompanha a troca de tema do sistema enquanto a escolha for "Sistema".
 */
export const THEME_INIT_SCRIPT = `(function(){
  var k='${THEME_STORAGE_KEY}', q=window.matchMedia('${DARK_QUERY}');
  function pref(){ try { var v=localStorage.getItem(k); return v==='light'||v==='dark'?v:'system'; } catch(e){ return 'system'; } }
  function apply(){ var p=pref(); document.documentElement.dataset.theme = p==='system' ? (q.matches?'dark':'light') : p; }
  apply();
  q.addEventListener('change', apply);
  window.addEventListener('storage', function(e){ if(e.key===k) apply(); });
})();`;