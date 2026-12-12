import { useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'color-scheme';

function getSystemScheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getMetaTag() {
  return document.querySelector('meta[name="color-scheme"]');
}

function applySchemeToMeta(scheme) {
  const meta = getMetaTag();
  if (meta) {
    meta.content = scheme === 'light' || scheme === 'dark' ? scheme : 'light dark';
  }
}

/**
 * Two-state header theme toggle backed by <meta name="color-scheme"> and localStorage.
 * Divergence from OS preference is evaluated only when toggling.
 */
export function ThemeToggle() {
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        applySchemeToMeta(event.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleToggle = () => {
    let stored = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      stored = null;
    }

    const systemScheme = getSystemScheme();
    const currentRendered = stored === 'light' || stored === 'dark' ? stored : systemScheme;
    const target = currentRendered === 'dark' ? 'light' : 'dark';

    const nextStored = target === systemScheme ? null : target;
    try {
      if (nextStored) {
        localStorage.setItem(STORAGE_KEY, nextStored);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Proceed even if storage is unavailable
    }

    applySchemeToMeta(nextStored);
  };

  return (
    <button
      type="button"
      className="btn btn-sm theme-toggle"
      onClick={handleToggle}
    >
      <span className="icon-to-light">
        <Sun size={16} aria-hidden="true" />
        <span>Light</span>
        <span className="visually-hidden"> theme</span>
      </span>
      <span className="icon-to-dark">
        <Moon size={16} aria-hidden="true" />
        <span>Dark</span>
        <span className="visually-hidden"> theme</span>
      </span>
    </button>
  );
}
