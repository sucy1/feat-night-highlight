hljs.debugMode();
hljs.highlightAll();

hljs.registerTheme("solarized-custom", {
  displayName: "Solarized (Custom)",
  author: "Demo",
  description: "A demo custom theme registered via API",
  styleText: `
    .hljs {
      display: block;
      overflow-x: auto;
      padding: 0.5em;
      background: #002b36;
      color: #839496;
    }
    .hljs-comment,
    .hljs-quote {
      color: #586e75;
    }
    .hljs-keyword,
    .hljs-selector-tag,
    .hljs-addition {
      color: #859900;
    }
    .hljs-number,
    .hljs-string,
    .hljs-meta .hljs-meta-string,
    .hljs-literal,
    .hljs-doctag,
    .hljs-regexp {
      color: #2aa198;
    }
    .hljs-title,
    .hljs-section,
    .hljs-name,
    .hljs-selector-id,
    .hljs-selector-class {
      color: #268bd2;
    }
    .hljs-attribute,
    .hljs-attr,
    .hljs-variable,
    .hljs-template-variable,
    .hljs-class .hljs-title,
    .hljs-type {
      color: #b58900;
    }
    .hljs-symbol,
    .hljs-bullet,
    .hljs-subst,
    .hljs-meta,
    .hljs-meta .hljs-keyword,
    .hljs-selector-attr,
    .hljs-selector-pseudo,
    .hljs-link {
      color: #cb4b16;
    }
    .hljs-built_in,
    .hljs-deletion {
      color: #dc322f;
    }
    .hljs-formula {
      background: #073642;
    }
    .hljs-emphasis {
      font-style: italic;
    }
    .hljs-strong {
      font-weight: bold;
    }
  `
});

const availableThemes = hljs.listThemes();
const customThemeIndex = availableThemes.indexOf("solarized-custom");
if (customThemeIndex !== -1) {
  const stylesList = document.querySelector(".styles");
  if (stylesList) {
    const customLi = document.createElement("li");
    const customA = document.createElement("a");
    customA.href = "#solarized-custom";
    customA.textContent = "Solarized (Custom)";
    customA.dataset.themeName = "solarized-custom";
    customLi.appendChild(customA);
    stylesList.appendChild(customLi);
  }
}

const currentThemeLabel = document.getElementById("current-theme-name");
if (currentThemeLabel) {
  currentThemeLabel.textContent = hljs.currentThemeName();
}

document.querySelectorAll(".categories li a").forEach((category) => {
  category.addEventListener("click", (event) => {
    event.preventDefault();

    const current = document.querySelector(".categories .current");
    const currentCategory = current.dataset.category;
    const nextCategory = event.target.dataset.category;

    if (currentCategory !== nextCategory) {
      current.classList.remove("current");
      event.target.classList.add("current");

      document
        .querySelectorAll(`.${currentCategory}`)
        .forEach((language) => language.classList.add("hidden"));
      document
        .querySelectorAll(`.${nextCategory}`)
        .forEach((language) => language.classList.remove("hidden"));

      window.scrollTo(0, 0);
    }
  });
});

document.querySelectorAll(".styles li a").forEach((style) => {
  style.addEventListener("click", (event) => {
    event.preventDefault();

    const current = document.querySelector(".styles .current");
    const currentStyle = current.textContent;
    const nextStyle = event.target.textContent;

    if (currentStyle !== nextStyle) {
      let themeName = event.target.dataset.themeName;
      if (!themeName) {
        const href = event.target.getAttribute("href") || "";
        themeName = href.replace(/^#/, "");
      }

      try {
        hljs.setTheme(themeName);
      } catch (e) {
        document
          .querySelector(`link[title="${nextStyle}"]`)
          .removeAttribute("disabled");
        document
          .querySelector(`link[title="${currentStyle}"]`)
          .setAttribute("disabled", "disabled");
      }

      current.classList.remove("current");
      event.target.classList.add("current");

      if (currentThemeLabel) {
        currentThemeLabel.textContent = hljs.currentThemeName();
      }
      updateThemeAPIDemo();
    }
  });
});

const themeSelector = document.getElementById("theme-selector");
const setThemeBtn = document.getElementById("set-theme-btn");
const themeCountEl = document.getElementById("theme-count");
const themeInfoEl = document.getElementById("theme-info");

function populateThemeSelector() {
  if (!themeSelector) return;
  themeSelector.innerHTML = "";
  const themes = hljs.listThemes();
  if (themeCountEl) {
    themeCountEl.textContent = themes.length.toString();
  }
  themes.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    themeSelector.appendChild(option);
  });
  themeSelector.value = hljs.currentThemeName();
}

function updateThemeAPIDemo() {
  const currentName = hljs.currentThemeName();
  if (themeSelector) {
    themeSelector.value = currentName;
  }
  const theme = hljs.getTheme(currentName);
  if (themeInfoEl && theme) {
    const parts = [
      `name: ${theme.name}`,
      `isBuiltin: ${theme.isBuiltin}`
    ];
    if (theme.path) parts.push(`path: ${theme.path}`);
    if (theme.displayName) parts.push(`displayName: ${theme.displayName}`);
    if (theme.author) parts.push(`author: ${theme.author}`);
    themeInfoEl.textContent = `{ ${parts.join(", ")} }`;
  }
  if (currentThemeLabel) {
    currentThemeLabel.textContent = currentName;
  }
}

if (setThemeBtn && themeSelector) {
  setThemeBtn.addEventListener("click", () => {
    const selectedTheme = themeSelector.value;
    try {
      const theme = hljs.setTheme(selectedTheme);

      const styleLink = document.querySelector(`.styles a[data-theme-name="${selectedTheme}"]`);
      const current = document.querySelector(".styles .current");
      if (styleLink && current) {
        current.classList.remove("current");
        styleLink.classList.add("current");
      }
      updateThemeAPIDemo();
    } catch (e) {
      console.error("Failed to set theme:", e);
    }
  });
}

populateThemeSelector();
updateThemeAPIDemo();

