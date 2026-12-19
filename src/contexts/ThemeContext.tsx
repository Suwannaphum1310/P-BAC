import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    actualTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const resolveActualTheme = (targetTheme: Theme): 'light' | 'dark' => {
    if (targetTheme === 'system') {
        if (typeof window !== 'undefined') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        return 'dark';
    }
    return targetTheme === 'light' ? 'light' : 'dark';
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setTheme] = useState<Theme>(() => {
        if (typeof window !== 'undefined') {
            if (!localStorage.getItem('pbac_theme_v2')) {
                const existing = localStorage.getItem('theme');
                if (!existing || existing === 'system') {
                    localStorage.setItem('theme', 'dark');
                }
                localStorage.setItem('pbac_theme_v2', '1');
            }
            const saved = localStorage.getItem('theme') as Theme | null;
            if (saved === 'light' || saved === 'dark' || saved === 'system') {
                return saved;
            }
        }
        return 'dark';
    });

    const [actualTheme, setActualTheme] = useState<'light' | 'dark'>(() =>
        resolveActualTheme(theme)
    );

    useEffect(() => {
        const root = window.document.documentElement;

        const applyTheme = (newTheme: 'light' | 'dark') => {
            root.classList.remove('light', 'dark');
            root.classList.add(newTheme);
            setActualTheme(newTheme);
        };

        if (theme === 'system') {
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            applyTheme(systemTheme);

            // Listen for system theme changes
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            const handler = (e: MediaQueryListEvent) => {
                applyTheme(e.matches ? 'dark' : 'light');
            };
            mediaQuery.addEventListener('change', handler);
            return () => mediaQuery.removeEventListener('change', handler);
        } else {
            applyTheme(theme);
        }
    }, [theme]);

    const handleSetTheme = (newTheme: Theme) => {
        localStorage.setItem('theme', newTheme);
        setTheme(newTheme);
    };

    return (
        <ThemeContext.Provider value={{ theme, setTheme: handleSetTheme, actualTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
