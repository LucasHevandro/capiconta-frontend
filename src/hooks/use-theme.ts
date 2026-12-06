'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { readThemePreference, saveThemePreference, type ThemePreference } from '@/lib/theme';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    // Outra aba mudou o tema
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
}

/** Preferência de tema do aparelho: Sistema, Claro ou Escuro. */
export function useTheme() {
    const preference = useSyncExternalStore(subscribe, readThemePreference, () => 'system' as ThemePreference);

    const setPreference = useCallback((next: ThemePreference) => {
        saveThemePreference(next);
        listeners.forEach((listener) => listener());
    }, []);

    return { preference, setPreference };
}