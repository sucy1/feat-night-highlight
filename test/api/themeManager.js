'use strict';

const hljs   = require('../../build');
const should = require('should');

describe('theme manager', () => {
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
});
