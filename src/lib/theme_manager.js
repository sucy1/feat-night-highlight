/**
@typedef {import('highlight.js').ThemeDefinition} ThemeDefinition
@typedef {import('highlight.js').ThemeChangeEvent} ThemeChangeEvent
@typedef {import('highlight.js').ThemeManager} ThemeManager
*/

const BUILTIN_THEMES = [
  '1c-light', 'a11y-dark', 'a11y-light', 'agate', 'an-old-hope',
  'androidstudio', 'arduino-light', 'arta', 'ascetic',
  'atom-one-dark-reasonable', 'atom-one-dark', 'atom-one-light',
  'brown-paper', 'codepen-embed', 'color-brewer',
  'cybertopia-cherry', 'cybertopia-dimmer', 'cybertopia-icecap', 'cybertopia-saturated',
  'dark', 'default', 'devibeans', 'docco', 'far', 'felipec', 'foundation',
  'github-dark-dimmed', 'github-dark', 'github', 'gml', 'googlecode',
  'gradient-dark', 'gradient-light', 'grayscale', 'hybrid', 'idea',
  'intellij-light', 'ir-black', 'isbl-editor-dark', 'isbl-editor-light',
  'kimbie-dark', 'kimbie-light', 'lightfair', 'lioshi', 'magula',
  'mono-blue', 'monokai-sublime', 'monokai', 'night-owl',
  'nnfx-dark', 'nnfx-light', 'nord', 'obsidian',
  'panda-syntax-dark', 'panda-syntax-light',
  'paraiso-dark', 'paraiso-light', 'pojoaque', 'purebasic',
  'qtcreator-dark', 'qtcreator-light', 'rainbow',
  'rose-pine-dawn', 'rose-pine-moon', 'rose-pine',
  'routeros', 'school-book', 'shades-of-purple', 'srcery',
  'stackoverflow-dark', 'stackoverflow-light', 'sunburst',
  'tokyo-night-dark', 'tokyo-night-light',
  'tomorrow-night-blue', 'tomorrow-night-bright',
  'vs-dark', 'vs', 'vs2015', 'xcode', 'xt256'
];

const STORAGE_KEY = 'hljs:custom:themes';
const STORAGE_CURRENT_KEY = 'hljs:current:theme';

const ThemeManager = function() {
  /** @type {Record<string, ThemeDefinition>} */
  const themes = Object.create(null);
  /** @type {Record<string, Array<Function>>} */
  const listeners = Object.create(null);
  let currentTheme = 'default';

  BUILTIN_THEMES.forEach(name => {
    themes[name] = {
      name,
      isBuiltin: true,
      path: `styles/${name}.css`
    };
  });

  function normalizeName(name) {
    return (name || '').toString().trim().toLowerCase().replace(/\.css$/, '');
  }

  function safeLocalStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        const test = '__hljs_test__';
        localStorage.setItem(test, test);
        localStorage.removeItem(test);
        return localStorage;
      }
    } catch (e) {
    }
    return null;
  }

  function savePersistentThemes() {
    const storage = safeLocalStorage();
    if (!storage) return;

    const customThemes = Object.create(null);
    Object.keys(themes).forEach(name => {
      const theme = themes[name];
      if (!theme.isBuiltin) {
        customThemes[name] = Object.assign({}, theme);
      }
    });

    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(customThemes));
      storage.setItem(STORAGE_CURRENT_KEY, currentTheme);
    } catch (e) {
    }
  }

  function loadPersistentThemes() {
    const storage = safeLocalStorage();
    if (!storage) return;

    try {
      const saved = storage.getItem(STORAGE_KEY);
      if (saved) {
        const customThemes = JSON.parse(saved);
        Object.keys(customThemes).forEach(name => {
          const def = customThemes[name];
          themes[name] = Object.assign({
            name,
            isBuiltin: false
          }, def);
        });
      }

      const savedCurrent = storage.getItem(STORAGE_CURRENT_KEY);
      if (savedCurrent && themes[savedCurrent]) {
        currentTheme = savedCurrent;
      }
    } catch (e) {
    }
  }

  function on(event, callback) {
    if (typeof callback !== 'function') return;
    if (!listeners[event]) {
      listeners[event] = [];
    }
    const index = listeners[event].indexOf(callback);
    if (index === -1) {
      listeners[event].push(callback);
    }
  }

  function off(event, callback) {
    if (!listeners[event]) return;
    const index = listeners[event].indexOf(callback);
    if (index !== -1) {
      listeners[event].splice(index, 1);
    }
  }

  function fire(event, data) {
    if (!listeners[event]) return;
    listeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (e) {
      }
    });
  }

  function registerTheme(name, definition) {
    const normalizedName = normalizeName(name);
    if (!normalizedName) {
      throw new Error('Theme name cannot be empty');
    }

    let theme;
    if (typeof definition === 'string') {
      theme = {
        name: normalizedName,
        isBuiltin: false,
        path: definition
      };
    } else if (definition && typeof definition === 'object') {
      theme = Object.assign({
        name: normalizedName,
        isBuiltin: false
      }, definition);
    } else {
      throw new Error('Theme definition must be a string path or an object');
    }

    themes[normalizedName] = theme;
    savePersistentThemes();
    fire('register', { theme });
    return theme;
  }

  function unregisterTheme(name) {
    const normalizedName = normalizeName(name);
    const theme = themes[normalizedName];
    if (theme && !theme.isBuiltin) {
      delete themes[normalizedName];
      const wasCurrent = currentTheme === normalizedName;
      if (wasCurrent) {
        currentTheme = 'default';
      }
      savePersistentThemes();
      fire('unregister', { theme, wasCurrent });
      return true;
    }
    return false;
  }

  function clearPersistentThemes() {
    const storage = safeLocalStorage();
    if (storage) {
      try {
        storage.removeItem(STORAGE_KEY);
        storage.removeItem(STORAGE_CURRENT_KEY);
      } catch (e) {
      }
    }
  }

  function getTheme(name) {
    const normalizedName = normalizeName(name);
    return themes[normalizedName] || undefined;
  }

  function listThemes() {
    return Object.keys(themes);
  }

  function currentThemeName() {
    return currentTheme;
  }

  function setTheme(name) {
    const normalizedName = normalizeName(name);
    const theme = themes[normalizedName];

    if (!theme) {
      throw new Error(`Theme '${name}' not found. Use registerTheme() to register custom themes.`);
    }

    const previousName = currentTheme;
    const previousTheme = themes[previousName];
    const changed = previousName !== normalizedName;

    currentTheme = normalizedName;
    const applyPromise = applyTheme(theme, previousTheme);
    savePersistentThemes();

    if (changed) {
      fire('change', {
        theme,
        previousTheme,
        themeName: normalizedName,
        previousThemeName: previousName
      });
    }

    if (typeof Promise !== 'undefined' && applyPromise instanceof Promise) {
      return applyPromise.then(() => theme);
    }
    return theme;
  }

  function applyTheme(theme, previousTheme) {
    if (typeof document === 'undefined') return;

    const head = document.head || document.getElementsByTagName('head')[0];
    if (!head) return;

    if (theme.styleText) {
      const existingLinks = document.querySelectorAll('link[data-highlightjs-theme], style[data-highlightjs-theme]');
      existingLinks.forEach(link => link.parentNode && link.parentNode.removeChild(link));

      const styleEl = document.createElement('style');
      styleEl.setAttribute('data-highlightjs-theme', theme.name);
      styleEl.textContent = theme.styleText;
      head.appendChild(styleEl);
      return;
    }

    if (!theme.path) return;

    const linkEl = document.createElement('link');
    linkEl.setAttribute('rel', 'stylesheet');
    linkEl.setAttribute('data-highlightjs-theme', theme.name);
    linkEl.setAttribute('href', theme.path);
    if (theme.path.startsWith('data:')) {
      linkEl.setAttribute('type', 'text/css');
    }

    let isReady = false;

    const cleanup = () => {
      if (isReady) return;
      isReady = true;

      const oldLinks = document.querySelectorAll(
        'link[data-highlightjs-theme][data-highlightjs-theme!="' + theme.name + '"], style[data-highlightjs-theme][data-highlightjs-theme!="' + theme.name + '"]'
      );
      oldLinks.forEach(link => link.parentNode && link.parentNode.removeChild(link));

      fire('apply', { theme });
    };

    const supportsOnload = 'onload' in linkEl;

    if (supportsOnload) {
      linkEl.onload = cleanup;
      linkEl.onerror = cleanup;
    }

    if (previousTheme && previousTheme.styleText) {
      const oldStyle = document.querySelector(`style[data-highlightjs-theme="${previousTheme.name}"]`);
      if (oldStyle) {
        head.insertBefore(linkEl, oldStyle.nextSibling);
      } else {
        head.appendChild(linkEl);
      }
    } else {
      head.appendChild(linkEl);
    }

    if (!supportsOnload) {
      setTimeout(cleanup, 0);
      return;
    }

    if (typeof Promise === 'undefined') return;

    return new Promise((resolve) => {
      const originalOnload = linkEl.onload;
      const originalOnerror = linkEl.onerror;

      const done = () => {
        if (originalOnload) originalOnload.call(linkEl);
        resolve(theme);
      };

      linkEl.onload = done;
      linkEl.onerror = done;

      setTimeout(() => {
        if (!isReady) {
          cleanup();
          resolve(theme);
        }
      }, 2000);
    });
  }

  loadPersistentThemes();

  return {
    registerTheme,
    unregisterTheme,
    getTheme,
    listThemes,
    setTheme,
    currentThemeName,
    on,
    off,
    clearPersistentThemes
  };
};

const themeManager = ThemeManager();

export default themeManager;
