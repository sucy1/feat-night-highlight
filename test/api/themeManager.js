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
    it('should rehighlight all code blocks when theme CSS applies', () => {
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
      global.HTMLStyleElement = dom.window.HTMLStyleElement;

      try {
        hljs.registerTheme('inline-test-theme', {
          styleText: '.hljs { background: #000; }'
        });

        hljs.highlightAll();

        const blocks = document.querySelectorAll('pre code');
        blocks.forEach(block => {
          block.dataset.highlighted.should.equal('yes');
          block.innerHTML.should.containEql('hljs');
        });

        hljs.setTheme('inline-test-theme');

        blocks.forEach(block => {
          block.dataset.highlighted.should.equal('yes');
          block.innerHTML.should.containEql('hljs');
        });
      } finally {
        hljs.unregisterTheme('inline-test-theme');
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
        delete global.HTMLStyleElement;
      }
    });

    it('should clear dataset.highlighted before rehighlighting on apply', () => {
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
        hljs.registerTheme('clear-test-theme', {
          styleText: '.hljs { color: #fff; }'
        });

        hljs.highlightAll();
        const block = document.querySelector('pre code');
        block.dataset.highlighted.should.equal('yes');

        let cleared = false;
        const originalHighlightElement = hljs.highlightElement;
        hljs.highlightElement = function(el) {
          if (el === block && el.dataset.highlighted !== 'yes') {
            cleared = true;
          }
          return originalHighlightElement.call(hljs, el);
        };

        hljs.setTheme('clear-test-theme');
        cleared.should.be.true();

        hljs.highlightElement = originalHighlightElement;
      } finally {
        hljs.unregisterTheme('clear-test-theme');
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
        hljs.registerTheme('same-theme-a', { styleText: '.hljs {}' });
        hljs.registerTheme('same-theme-b', { styleText: '.hljs {}' });

        hljs.setTheme('same-theme-a');
        hljs.highlightAll();

        let highlightCallCount = 0;
        const originalHighlightAll = hljs.highlightAll;
        hljs.highlightAll = function() {
          highlightCallCount++;
          return originalHighlightAll.call(hljs);
        };

        hljs.setTheme('same-theme-a');
        highlightCallCount.should.equal(0);

        hljs.setTheme('same-theme-b');
        highlightCallCount.should.be.greaterThan(0);

        hljs.highlightAll = originalHighlightAll;
      } finally {
        hljs.unregisterTheme('same-theme-a');
        hljs.unregisterTheme('same-theme-b');
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
      }
    });
  });

  describe('.onThemeApply() / .offThemeApply()', () => {
    it('should trigger apply event when CSS link loads', () => {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;

      const { JSDOM } = require('jsdom');
      const dom = new JSDOM(`
        <!DOCTYPE html>
        <html>
        <head></head>
        <body></body>
        </html>
      `);

      global.document = dom.window.document;
      global.window = dom.window;
      global.HTMLElement = dom.window.HTMLElement;

      try {
        let applyCount = 0;
        const handler = () => { applyCount++; };
        hljs.onThemeApply(handler);

        hljs.registerTheme('onload-test', { styleText: '.hljs {}' });
        hljs.setTheme('onload-test');
        applyCount.should.be.greaterThan(0);

        hljs.offThemeApply(handler);
        const prevCount = applyCount;
        hljs.registerTheme('onload-test-2', { styleText: '.hljs {}' });
        hljs.setTheme('onload-test-2');
        applyCount.should.equal(prevCount);

        hljs.unregisterTheme('onload-test');
        hljs.unregisterTheme('onload-test-2');
      } finally {
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
      }
    });

    it('apply event should fire after old styles are removed', () => {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;

      const { JSDOM } = require('jsdom');
      const dom = new JSDOM(`
        <!DOCTYPE html>
        <html>
        <head></head>
        <body></body>
        </html>
      `);

      global.document = dom.window.document;
      global.window = dom.window;
      global.HTMLElement = dom.window.HTMLElement;

      try {
        let eventThemeName = null;
        const handler = (event) => {
          eventThemeName = event.theme.name;
        };
        hljs.onThemeApply(handler);

        hljs.registerTheme('apply-check-a', { styleText: '.hljs-a {}' });
        hljs.registerTheme('apply-check-b', { styleText: '.hljs-b {}' });

        hljs.setTheme('apply-check-a');
        eventThemeName.should.equal('apply-check-a');

        hljs.setTheme('apply-check-b');
        eventThemeName.should.equal('apply-check-b');

        const styles = document.querySelectorAll('style[data-highlightjs-theme]');
        styles.length.should.equal(1);
        styles[0].getAttribute('data-highlightjs-theme').should.equal('apply-check-b');

        hljs.offThemeApply(handler);
        hljs.unregisterTheme('apply-check-a');
        hljs.unregisterTheme('apply-check-b');
      } finally {
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
      }
    });
  });

  describe('CSS onload anti-flash mechanism', () => {
    it('should keep old styles while new CSS is loading', () => {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;

      const { JSDOM } = require('jsdom');
      const dom = new JSDOM(`
        <!DOCTYPE html>
        <html>
        <head>
          <link data-highlightjs-theme="old-theme" rel="stylesheet" href="old.css">
        </head>
        <body></body>
        </html>
      `);

      global.document = dom.window.document;
      global.window = dom.window;
      global.HTMLElement = dom.window.HTMLElement;
      global.HTMLLinkElement = dom.window.HTMLLinkElement;

      try {
        let newLinkOnload = null;
        const originalCreateElement = document.createElement.bind(document);
        document.createElement = function(tag) {
          const el = originalCreateElement(tag);
          if (tag.toLowerCase() === 'link') {
            Object.defineProperty(el, 'onload', {
              set(fn) { newLinkOnload = fn; },
              get() { return newLinkOnload; }
            });
          }
          return el;
        };

        hljs.setTheme('github');

        const links = document.querySelectorAll('link[data-highlightjs-theme]');
        links.length.should.be.greaterThanOrEqual(1);

        const hasNewLink = Array.from(links).some(l =>
          l.getAttribute('data-highlightjs-theme') === 'github'
        );
        hasNewLink.should.be.true();

        should(typeof newLinkOnload).equal('function');

        newLinkOnload();

        const afterCleanupLinks = document.querySelectorAll('link[data-highlightjs-theme]');
        afterCleanupLinks.length.should.equal(1);
        afterCleanupLinks[0].getAttribute('data-highlightjs-theme').should.equal('github');

        document.createElement = originalCreateElement;
      } finally {
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
        delete global.HTMLLinkElement;
      }
    });

    it('setTheme should return Promise that resolves after CSS load', () => {
      if (typeof document === 'undefined' || typeof window === 'undefined') return;
      if (typeof Promise === 'undefined') return;

      const { JSDOM } = require('jsdom');
      const dom = new JSDOM(`
        <!DOCTYPE html>
        <html>
        <head></head>
        <body></body>
        </html>
      `);

      global.document = dom.window.document;
      global.window = dom.window;
      global.HTMLElement = dom.window.HTMLElement;
      global.HTMLLinkElement = dom.window.HTMLLinkElement;

      try {
        let storedOnload = null;
        const originalCreateElement = document.createElement.bind(document);
        document.createElement = function(tag) {
          const el = originalCreateElement(tag);
          if (tag.toLowerCase() === 'link') {
            Object.defineProperty(el, 'onload', {
              set(fn) { storedOnload = fn; },
              get() { return storedOnload; }
            });
          }
          return el;
        };

        const result = hljs.setTheme('monokai');
        should(result instanceof Promise).be.true();

        let resolvedTheme = null;
        result.then(theme => { resolvedTheme = theme; });

        should(resolvedTheme).be.null();

        storedOnload();

        return result.then(theme => {
          should(theme).not.be.null();
          theme.name.should.equal('monokai');
        });
      } finally {
        delete global.document;
        delete global.window;
        delete global.HTMLElement;
        delete global.HTMLLinkElement;
      }
    });
  });
});
