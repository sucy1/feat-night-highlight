'use strict';

const hljs   = require('../../build');
const should = require('should');

const STORAGE_KEY = 'hljs:custom:themes';
const STORAGE_CURRENT_KEY = 'hljs:current:theme';

describe('theme manager', () => {
  beforeEach(() => {
    hljs.clearPersistentThemes();
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_CURRENT_KEY);
    }
  });

  afterEach(() => {
    hljs.clearPersistentThemes();
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_CURRENT_KEY);
    }
  });
  describe('.listThemes()', () => {
    it('should return an array of theme names', () => {
      const themes = hljs.listThemes();
      should(Array.isArray(themes)).be.true();
      themes.length.should.be.greaterThan(0);
    });

    it('should include builtin themes', () => {
      const themes = hljs.listThemes();
      themes.should.containEql('default');
      themes.should.containEql('github');
      themes.should.containEql('monokai');
      themes.should.containEql('dark');
    });
  });

  describe('.getTheme()', () => {
    it('should return theme definition for existing theme', () => {
      const theme = hljs.getTheme('default');
      should(theme).not.be.undefined();
      theme.name.should.equal('default');
      theme.isBuiltin.should.be.true();
      should(theme.path).not.be.undefined();
    });

    it('should return undefined for non-existent theme', () => {
      const theme = hljs.getTheme('non-existent-theme-12345');
      should(theme).be.undefined();
    });

    it('should handle name with .css extension', () => {
      const theme = hljs.getTheme('default.css');
      should(theme).not.be.undefined();
      theme.name.should.equal('default');
    });

    it('should handle case-insensitive names', () => {
      const theme = hljs.getTheme('DEFAULT');
      should(theme).not.be.undefined();
      theme.name.should.equal('default');
    });
  });

  describe('.registerTheme()', () => {
    it('should register a custom theme with path string', () => {
      const theme = hljs.registerTheme('my-custom-theme', '/path/to/theme.css');
      theme.name.should.equal('my-custom-theme');
      theme.isBuiltin.should.be.false();
      theme.path.should.equal('/path/to/theme.css');

      const themes = hljs.listThemes();
      themes.should.containEql('my-custom-theme');
    });

    it('should register a custom theme with object definition', () => {
      const theme = hljs.registerTheme('my-object-theme', {
        path: '/custom/path.css',
        displayName: 'My Custom Theme',
        author: 'Test Author',
        description: 'A test theme'
      });
      theme.name.should.equal('my-object-theme');
      theme.isBuiltin.should.be.false();
      theme.displayName.should.equal('My Custom Theme');
      theme.author.should.equal('Test Author');
    });

    it('should register a custom theme with inline styleText', () => {
      const cssText = '.hljs { background: #000; color: #fff; }';
      const theme = hljs.registerTheme('inline-theme', { styleText: cssText });
      theme.name.should.equal('inline-theme');
      theme.isBuiltin.should.be.false();
      theme.styleText.should.equal(cssText);
    });

    it('should overwrite existing custom theme', () => {
      hljs.registerTheme('overwrite-theme', '/path/v1.css');
      const theme = hljs.registerTheme('overwrite-theme', '/path/v2.css');
      theme.path.should.equal('/path/v2.css');
    });

    it('should throw error for empty name', () => {
      should(() => {
        hljs.registerTheme('', '/path.css');
      }).throw();
    });

    it('should throw error for invalid definition', () => {
      should(() => {
        hljs.registerTheme('bad-theme', 123);
      }).throw();
    });

    it('should normalize theme name', () => {
      const theme = hljs.registerTheme(' MyTheme.CSS ', '/path.css');
      theme.name.should.equal('mytheme');
    });
  });

  describe('.unregisterTheme()', () => {
    beforeEach(() => {
      hljs.registerTheme('temp-theme', '/temp.css');
    });

    it('should remove custom theme', () => {
      const result = hljs.unregisterTheme('temp-theme');
      result.should.be.true();
      should(hljs.getTheme('temp-theme')).be.undefined();
    });

    it('should return false for non-existent theme', () => {
      const result = hljs.unregisterTheme('non-existent');
      result.should.be.false();
    });

    it('should return false for builtin theme', () => {
      const result = hljs.unregisterTheme('default');
      result.should.be.false();
    });
  });

  describe('.setTheme()', () => {
    it('should set existing theme and return theme definition', () => {
      const theme = hljs.setTheme('github');
      theme.name.should.equal('github');
      hljs.currentThemeName().should.equal('github');
    });

    it('should throw error for non-existent theme', () => {
      should(() => {
        hljs.setTheme('non-existent-theme-xyz');
      }).throw(/not found/);
    });

    it('should work with custom theme', () => {
      hljs.registerTheme('switch-test', '/switch.css');
      const theme = hljs.setTheme('switch-test');
      theme.name.should.equal('switch-test');
      hljs.currentThemeName().should.equal('switch-test');
    });
  });

  describe('.currentThemeName()', () => {
    it('should default to "default"', () => {
      hljs.setTheme('default');
      hljs.currentThemeName().should.equal('default');
    });

    it('should track current theme after setTheme', () => {
      hljs.setTheme('monokai');
      hljs.currentThemeName().should.equal('monokai');
      hljs.setTheme('github-dark');
      hljs.currentThemeName().should.equal('github-dark');
    });

    it('should reset to default when current custom theme is unregistered', () => {
      hljs.registerTheme('track-test', '/track.css');
      hljs.setTheme('track-test');
      hljs.currentThemeName().should.equal('track-test');
      hljs.unregisterTheme('track-test');
      hljs.currentThemeName().should.equal('default');
    });
  });

  describe('.onThemeChange() / .offThemeChange()', () => {
    it('should trigger change event when theme changes', () => {
      let eventData = null;
      const handler = (data) => { eventData = data; };

      hljs.onThemeChange(handler);
      hljs.setTheme('github');

      should(eventData).not.be.null();
      eventData.themeName.should.equal('github');
      eventData.theme.name.should.equal('github');
      should(eventData.previousTheme).not.be.undefined();
      should(eventData.previousThemeName).not.be.undefined();

      hljs.offThemeChange(handler);
      eventData = null;
      hljs.setTheme('monokai');
      should(eventData).be.null();
    });

    it('should not trigger change event when setting same theme', () => {
      hljs.setTheme('github');
      let callCount = 0;
      const handler = () => { callCount++; };

      hljs.onThemeChange(handler);
      hljs.setTheme('github');
      callCount.should.equal(0);

      hljs.setTheme('monokai');
      callCount.should.equal(1);

      hljs.offThemeChange(handler);
    });
  });

  describe('.onThemeRegister() / .offThemeRegister()', () => {
    it('should trigger register event when theme is registered', () => {
      let eventData = null;
      const handler = (data) => { eventData = data; };

      hljs.onThemeRegister(handler);
      const theme = hljs.registerTheme('register-event-test', '/test.css');

      should(eventData).not.be.null();
      eventData.theme.should.equal(theme);
      eventData.theme.name.should.equal('register-event-test');

      hljs.offThemeRegister(handler);
    });
  });

  describe('.onThemeUnregister() / .offThemeUnregister()', () => {
    it('should trigger unregister event when theme is unregistered', () => {
      let eventData = null;
      const handler = (data) => { eventData = data; };

      hljs.registerTheme('unregister-event-test', '/test.css');
      hljs.onThemeUnregister(handler);
      const result = hljs.unregisterTheme('unregister-event-test');

      should(eventData).not.be.null();
      result.should.be.true();
      eventData.wasCurrent.should.be.false();
      eventData.theme.name.should.equal('unregister-event-test');

      hljs.offThemeUnregister(handler);
    });

    it('should indicate wasCurrent when unregistering active theme', () => {
      let eventData = null;
      const handler = (data) => { eventData = data; };

      hljs.registerTheme('current-unregister-test', '/test.css');
      hljs.setTheme('current-unregister-test');
      hljs.onThemeUnregister(handler);
      hljs.unregisterTheme('current-unregister-test');

      should(eventData).not.be.null();
      eventData.wasCurrent.should.be.true();
      hljs.currentThemeName().should.equal('default');

      hljs.offThemeUnregister(handler);
    });
  });

  describe('localStorage persistence', () => {
    it('should persist custom themes to localStorage', () => {
      if (typeof localStorage === 'undefined') return;

      hljs.registerTheme('persisted-theme', {
        path: '/persisted.css',
        displayName: 'Persisted Theme',
        author: 'Test'
      });
      hljs.setTheme('persisted-theme');

      const saved = localStorage.getItem(STORAGE_KEY);
      should(saved).not.be.null();

      const parsed = JSON.parse(saved);
      should(parsed['persisted-theme']).not.be.undefined();
      parsed['persisted-theme'].name.should.equal('persisted-theme');
      parsed['persisted-theme'].displayName.should.equal('Persisted Theme');
      parsed['persisted-theme'].author.should.equal('Test');
      parsed['persisted-theme'].isBuiltin.should.be.false();

      const savedCurrent = localStorage.getItem(STORAGE_CURRENT_KEY);
      savedCurrent.should.equal('persisted-theme');
    });

    it('should remove theme from localStorage when unregistered', () => {
      if (typeof localStorage === 'undefined') return;

      hljs.registerTheme('to-remove', '/remove.css');
      hljs.unregisterTheme('to-remove');

      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = JSON.parse(saved);
      should(parsed['to-remove']).be.undefined();
    });

    it('should not persist builtin themes', () => {
      if (typeof localStorage === 'undefined') return;

      hljs.setTheme('github');
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = JSON.parse(saved || '{}');
      should(parsed['github']).be.undefined();
    });

    it('.clearPersistentThemes() should clear all persisted data', () => {
      if (typeof localStorage === 'undefined') return;

      hljs.registerTheme('clear-test', '/clear.css');
      hljs.setTheme('clear-test');
      should(localStorage.getItem(STORAGE_KEY)).not.be.null();
      should(localStorage.getItem(STORAGE_CURRENT_KEY)).not.be.null();

      hljs.clearPersistentThemes();
      should(localStorage.getItem(STORAGE_KEY)).be.null();
      should(localStorage.getItem(STORAGE_CURRENT_KEY)).be.null();
    });
  });

  describe('auto rehighlight on theme change', () => {
    it('should rehighlight all code blocks when theme changes', () => {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;

      const { JSDOM } = require('jsdom');
      const dom = new JSDOM(`
        <!DOCTYPE html>
        <html>
        <head>
          <link rel="stylesheet" href="styles/default.css">
        </head>
        <body>
          <pre><code class="language-javascript">const x = 1;</code></pre>
          <pre><code class="language-python">x = 1</code></pre>
        </body>
        </html>
      `);

      global.document = dom.window.document;
      global.window = dom.window;
      global.HTMLElement = dom.window.HTMLElement;

      try {
        hljs.highlightAll();

        const blocks = document.querySelectorAll('pre code');
        blocks.forEach(block => {
          block.dataset.highlighted.should.equal('yes');
          block.innerHTML.should.containEql('hljs');
        });

        const initialHTML = blocks[0].innerHTML;
        should(initialHTML).containEql('hljs');

        hljs.setTheme('monokai');

        blocks.forEach(block => {
          block.dataset.highlighted.should.equal('yes');
          block.innerHTML.should.containEql('hljs');
        });
      } finally {
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
      }
    });

    it('should clear dataset.highlighted before rehighlighting', () => {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;

      const { JSDOM } = require('jsdom');
      const dom = new JSDOM(`
        <!DOCTYPE html>
        <html>
        <body>
          <pre><code class="language-javascript">const y = 2;</code></pre>
        </body>
        </html>
      `);

      global.document = dom.window.document;
      global.window = dom.window;
      global.HTMLElement = dom.window.HTMLElement;

      try {
        hljs.highlightAll();
        const block = document.querySelector('pre code');
        const originalHighlighted = block.dataset.highlighted;
        should(originalHighlighted).equal('yes');

        let cleared = false;
        const originalHighlightElement = hljs.highlightElement;
        hljs.highlightElement = function(el) {
          if (el === block && el.dataset.highlighted !== 'yes') {
            cleared = true;
          }
          return originalHighlightElement.call(hljs, el);
        };

        hljs.setTheme('github');
        cleared.should.be.true();

        hljs.highlightElement = originalHighlightElement;
      } finally {
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
      }
    });

    it('should not rehighlight when setting the same theme', () => {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;

      const { JSDOM } = require('jsdom');
      const dom = new JSDOM(`
        <!DOCTYPE html>
        <html>
        <body>
          <pre><code class="language-javascript">const z = 3;</code></pre>
        </body>
        </html>
      `);

      global.document = dom.window.document;
      global.window = dom.window;
      global.HTMLElement = dom.window.HTMLElement;

      try {
        hljs.setTheme('default');
        hljs.highlightAll();

        let highlightCallCount = 0;
        const originalHighlightAll = hljs.highlightAll;
        hljs.highlightAll = function() {
          highlightCallCount++;
          return originalHighlightAll.call(hljs);
        };

        hljs.setTheme('default');
        highlightCallCount.should.equal(0);

        hljs.setTheme('github');
        highlightCallCount.should.be.greaterThan(0);

        hljs.highlightAll = originalHighlightAll;
      } finally {
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
      }
    });
  });
});
