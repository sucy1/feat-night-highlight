/**
@typedef {import('highlight.js').ThemeDefinition} ThemeDefinition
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

const ThemeManager = function() {
  /** @type {Record<string, ThemeDefinition>} */
  const themes = Object.create(null);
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

  function registerTheme(name, definition) {
    const normalizedName = normalizeName(name);
    if (!normalizedName) {
      throw new Error('Theme name cannot be empty');
    }

    if (typeof definition === 'string') {
      themes[normalizedName] = {
        name: normalizedName,
        isBuiltin: false,
        path: definition
      };
    } else if (definition && typeof definition === 'object') {
      themes[normalizedName] = Object.assign({
        name: normalizedName,
        isBuiltin: false
      }, definition);
    } else {
      throw new Error('Theme definition must be a string path or an object');
    }

    return themes[normalizedName];
  }

  function unregisterTheme(name) {
    const normalizedName = normalizeName(name);
    const theme = themes[normalizedName];
    if (theme && !theme.isBuiltin) {
      delete themes[normalizedName];
      if (currentTheme === normalizedName) {
        currentTheme = 'default';
      }
      return true;
    }
    return false;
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

    currentTheme = normalizedName;
    applyTheme(theme);
    return theme;
  }

  function applyTheme(theme) {
    if (typeof document === 'undefined') return;

    const head = document.head || document.getElementsByTagName('head')[0];
    if (!head) return;

    const existingLinks = document.querySelectorAll('link[data-highlightjs-theme]');
    existingLinks.forEach(link => link.parentNode && link.parentNode.removeChild(link));

    if (theme.styleText) {
      const styleEl = document.createElement('style');
      styleEl.setAttribute('data-highlightjs-theme', theme.name);
      styleEl.textContent = theme.styleText;
      head.appendChild(styleEl);
    } else if (theme.path) {
      const linkEl = document.createElement('link');
      linkEl.setAttribute('rel', 'stylesheet');
      linkEl.setAttribute('data-highlightjs-theme', theme.name);
      linkEl.setAttribute('href', theme.path);
      if (theme.path.startsWith('data:')) {
        linkEl.setAttribute('type', 'text/css');
      }
      head.appendChild(linkEl);
    }
  }

  return {
    registerTheme,
    unregisterTheme,
    getTheme,
    listThemes,
    setTheme,
    currentThemeName
  };
};

const themeManager = ThemeManager();

export default themeManager;
