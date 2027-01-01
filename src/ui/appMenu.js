/**
 * Classic File / Edit / View / About menubar for the viewer header.
 */

import { iconSvg } from "./icons.js";
import { getLocale, t } from "../i18n.js";

function menuIcon(name) {
  return iconSvg(name, { className: "ui-icon app-menu__icon" });
}

function findMenuItem(items, id) {
  for (const item of items || []) {
    if (item.id === id) return item;
    if (item.items) {
      const nested = findMenuItem(item.items, id);
      if (nested) return nested;
    }
  }
  return null;
}

export function createAppMenu({
  parent = document.querySelector("#viewer-panel .panel-header"),
  actions = {},
} = {}) {
  if (!parent) return { destroy() {}, refresh() {}, close() {} };

  const bar = document.createElement("nav");
  bar.className = "app-menu";
  bar.setAttribute("aria-label", t("menu.application"));

  function itemLabel(item) {
    if (item.label) return item.label;
    if (item.labelKey) return t(item.labelKey);
    return "";
  }

  const menus = [
    {
      id: "file",
      labelKey: "menu.file",
      items: [
        { id: "new", labelKey: "menu.new", shortcut: "⌘N", icon: "plus" },
        { id: "open", labelKey: "menu.open", shortcut: "⌘O", icon: "folder-open" },
        { id: "save", labelKey: "menu.save", shortcut: "⌘S", icon: "save" },
        { id: "saveAs", labelKey: "menu.saveAs", icon: "download" },
        { type: "separator" },
        {
          type: "submenu",
          id: "import",
          labelKey: "menu.import",
          icon: "upload",
          items: [
            { id: "importGlb", label: "GLB…", icon: "box" },
            { id: "importObj", label: "OBJ…", icon: "shapes" },
            { id: "importUsdz", label: "USDZ…", icon: "scan" },
            { id: "importStl", label: "STL…", icon: "triangle" },
          ],
        },
        {
          type: "submenu",
          id: "export",
          labelKey: "menu.export",
          icon: "share-2",
          items: [
            { id: "exportGlb", label: "GLB…", icon: "box" },
            { id: "exportObj", label: "OBJ…", icon: "shapes" },
            { id: "exportStl", label: "STL…", icon: "triangle" },
            { id: "exportJson", label: "JSON…", icon: "file-code" },
          ],
        },
        { type: "separator" },
        { id: "examples", labelKey: "menu.examples", icon: "library" },
        {
          id: "fotogrametrias",
          labelKey: "menu.fotogrametrias",
          icon: "scan-search",
        },
      ],
    },
    {
      id: "edit",
      labelKey: "menu.edit",
      items: [
        {
          id: "undo",
          labelKey: "menu.undo",
          shortcut: "⌘Z",
          icon: "undo-2",
          enabled: () => actions.canUndo?.(),
        },
        {
          id: "redo",
          labelKey: "menu.redo",
          shortcut: "⇧⌘Z",
          icon: "redo-2",
          enabled: () => actions.canRedo?.(),
        },
        { type: "separator" },
        { id: "history", labelKey: "menu.history", icon: "history" },
      ],
    },
    {
      id: "view",
      labelKey: "menu.view",
      items: [
        {
          id: "showcase",
          labelKey: "menu.showcase",
          shortcut: "⌃I",
          type: "checkbox",
          icon: "maximize",
          checked: () => actions.isShowcase?.(),
        },
        { type: "separator" },
        {
          id: "wireframe",
          labelKey: "menu.wireframe",
          type: "checkbox",
          icon: "wireframe",
          checked: () => actions.isWireframe?.(),
        },
        {
          id: "technicalDrawing",
          labelKey: "menu.technicalDrawing",
          shortcut: "T",
          type: "checkbox",
          icon: "ruler",
          visible: () => actions.isExperimental?.(),
          checked: () => actions.isTechnicalDrawing?.(),
        },
        {
          id: "grid",
          labelKey: "menu.grid",
          type: "checkbox",
          icon: "grid-3x3",
          checked: () => actions.isGrid?.(),
        },
        {
          id: "axes",
          labelKey: "menu.axes",
          type: "checkbox",
          icon: "axes",
          checked: () => actions.isAxes?.(),
        },
        {
          id: "fps",
          labelKey: "menu.fps",
          type: "checkbox",
          icon: "gauge",
          checked: () => actions.isFps?.(),
        },
        {
          id: "sculptToolbar",
          labelKey: "menu.sculptMode",
          type: "checkbox",
          icon: "paintbrush",
          checked: () => actions.isSculptToolbar?.(),
        },
        { type: "separator" },
        {
          type: "submenu",
          id: "language",
          labelKey: "menu.language",
          icon: "earth",
          items: [
            {
              id: "langEn",
              labelKey: "menu.english",
              type: "checkbox",
              checked: () => getLocale() === "en",
            },
            {
              id: "langEs",
              labelKey: "menu.spanish",
              type: "checkbox",
              checked: () => getLocale() === "es",
            },
          ],
        },
      ],
    },
    {
      id: "window",
      labelKey: "menu.window",
      items: [
        {
          id: "outputWindow",
          labelKey: "menu.outputWindow",
          type: "checkbox",
          icon: "monitor",
          checked: () => actions.isOutputWindow?.(),
        },
        { id: "externalSystems", labelKey: "menu.externalSystems", icon: "cable" },
        { type: "separator" },
        {
          id: "experimental",
          labelKey: "menu.experimental",
          type: "checkbox",
          icon: "flask-conical",
          checked: () => actions.isExperimental?.(),
        },
      ],
    },
    {
      id: "help",
      labelKey: "menu.help",
      items: [
        { id: "research", labelKey: "menu.research", icon: "library" },
        { id: "shortcuts", labelKey: "menu.shortcuts", icon: "keyboard" },
        { id: "about", labelKey: "menu.about", icon: "info" },
      ],
    },
  ];

  let openMenuId = null;
  const menuRoots = new Map();
  const actionItems = new Map();

  function closeSubmenus(scope = bar) {
    scope.querySelectorAll(".app-menu__submenu-item.is-open").forEach((el) => {
      el.classList.remove("is-open");
      el.querySelector(".app-menu__action")?.setAttribute("aria-expanded", "false");
    });
  }

  function closeAll() {
    openMenuId = null;
    closeSubmenus();
    for (const root of menuRoots.values()) {
      root.classList.remove("is-open");
      root.querySelector(".app-menu__trigger")?.setAttribute("aria-expanded", "false");
    }
  }

  function openMenu(id) {
    if (openMenuId === id) {
      closeAll();
      return;
    }
    closeAll();
    openMenuId = id;
    const root = menuRoots.get(id);
    if (!root) return;
    root.classList.add("is-open");
    root.querySelector(".app-menu__trigger")?.setAttribute("aria-expanded", "true");
    refresh();
  }

  function applyEnabled(btn, item) {
    const on = Boolean(item.enabled());
    btn.disabled = !on;
    btn.setAttribute("aria-disabled", on ? "false" : "true");
  }

  function applyVisible(el, item) {
    const on = typeof item.visible === "function" ? Boolean(item.visible()) : true;
    el.hidden = !on;
  }

  function refresh() {
    bar.querySelectorAll("[data-enabled]").forEach((el) => {
      const item = actionItems.get(el.dataset.action);
      if (item?.enabled) applyEnabled(el, item);
    });
    bar.querySelectorAll("[data-visible]").forEach((el) => {
      const item = actionItems.get(el.dataset.action);
      if (item) applyVisible(el, item);
    });
    for (const root of menuRoots.values()) refreshCheckboxes(root);
  }

  function refreshCheckboxes(root) {
    const menu = menus.find((m) => m.id === root.dataset.menu);
    root.querySelectorAll("[data-check]").forEach((el) => {
      const item = findMenuItem(menu?.items, el.dataset.action);
      const on = Boolean(item?.checked?.());
      el.classList.toggle("is-checked", on);
      el.setAttribute("aria-checked", on ? "true" : "false");
    });
  }

  async function runAction(id) {
    closeAll();
    const fn = actions[id];
    if (!fn) return;
    try {
      await fn();
    } catch (err) {
      if (err?.name === "AbortError" || err?.message === "File picker cancelled." || err?.message === "No file selected.") {
        return;
      }
      console.error(`[menu] ${id} failed`, err);
      window.alert(err?.message || t("menu.failed", { id }));
    }
  }

  function appendMenuItems(panel, items) {
    for (const item of items) {
      if (item.type === "separator") {
        const sep = document.createElement("div");
        sep.className = "app-menu__separator";
        sep.setAttribute("role", "separator");
        panel.appendChild(sep);
        continue;
      }

      if (item.type === "submenu") {
        panel.appendChild(createSubmenu(item));
        continue;
      }

      panel.appendChild(createAction(item));
    }
  }

  function createAction(item) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "app-menu__action";
    btn.setAttribute("role", "menuitem");
    btn.dataset.action = item.id;
    actionItems.set(item.id, item);
    if (typeof item.enabled === "function") {
      btn.dataset.enabled = "1";
      applyEnabled(btn, item);
    }
    if (typeof item.visible === "function") {
      btn.dataset.visible = "1";
      applyVisible(btn, item);
    }
    const iconHtml = item.icon
      ? menuIcon(item.icon)
      : `<span class="app-menu__icon" aria-hidden="true"></span>`;
    if (item.type === "checkbox") {
      btn.dataset.check = "1";
      btn.setAttribute("role", "menuitemcheckbox");
      btn.innerHTML = `${iconHtml}<span class="app-menu__label">${itemLabel(item)}</span>${
        item.shortcut ? `<span class="app-menu__shortcut">${item.shortcut}</span>` : ""
      }<span class="app-menu__check" aria-hidden="true"></span>`;
    } else {
      btn.innerHTML = `${iconHtml}<span class="app-menu__label">${itemLabel(item)}</span>${
        item.shortcut ? `<span class="app-menu__shortcut">${item.shortcut}</span>` : ""
      }`;
    }
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      runAction(item.id);
    });
    return btn;
  }

  function createSubmenu(item) {
    const wrap = document.createElement("div");
    wrap.className = "app-menu__submenu-item";
    wrap.dataset.submenu = item.id;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "app-menu__action";
    btn.setAttribute("role", "menuitem");
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-expanded", "false");
    const iconHtml = item.icon
      ? menuIcon(item.icon)
      : `<span class="app-menu__icon" aria-hidden="true"></span>`;
    btn.innerHTML = `${iconHtml}<span class="app-menu__label">${itemLabel(item)}</span>${iconSvg("chevron-right", { className: "ui-icon app-menu__icon app-menu__chevron" })}`;

    const submenu = document.createElement("div");
    submenu.className = "app-menu__submenu";
    submenu.setAttribute("role", "menu");
    appendMenuItems(submenu, item.items);

    function openSubmenu() {
      const parent = wrap.parentElement;
      if (parent) {
        parent.querySelectorAll(":scope > .app-menu__submenu-item.is-open").forEach((el) => {
          if (el === wrap) return;
          el.classList.remove("is-open");
          el.querySelector(".app-menu__action")?.setAttribute("aria-expanded", "false");
        });
      }
      wrap.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    }

    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (wrap.classList.contains("is-open")) {
        wrap.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        return;
      }
      openSubmenu();
    });

    wrap.appendChild(btn);
    wrap.appendChild(submenu);
    return wrap;
  }

  for (const menu of menus) {
    const root = document.createElement("div");
    root.className = "app-menu__item";
    root.dataset.menu = menu.id;

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "app-menu__trigger";
    trigger.textContent = itemLabel(menu);
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openMenu(menu.id);
    });
    trigger.addEventListener("mouseenter", () => {
      if (openMenuId != null && openMenuId !== menu.id) openMenu(menu.id);
    });

    const panel = document.createElement("div");
    panel.className = "app-menu__dropdown";
    panel.setAttribute("role", "menu");
    appendMenuItems(panel, menu.items);

    root.appendChild(trigger);
    root.appendChild(panel);
    bar.appendChild(root);
    menuRoots.set(menu.id, root);
  }

  function onDocClick() {
    closeAll();
  }

  function onKeyDown(ev) {
    if (ev.key === "Escape") closeAll();
  }

  document.addEventListener("click", onDocClick);
  window.addEventListener("keydown", onKeyDown);

  // Insert after the title (h1)
  const title = parent.querySelector("h1");
  if (title?.nextSibling) {
    parent.insertBefore(bar, title.nextSibling);
  } else {
    parent.appendChild(bar);
  }

  function relabel() {
    bar.setAttribute("aria-label", t("menu.application"));
    for (const menu of menus) {
      const root = menuRoots.get(menu.id);
      const trigger = root?.querySelector(".app-menu__trigger");
      if (trigger) trigger.textContent = itemLabel(menu);
    }
    bar.querySelectorAll("[data-action]").forEach((el) => {
      const item = actionItems.get(el.dataset.action);
      const labelEl = el.querySelector(".app-menu__label");
      if (item && labelEl) labelEl.textContent = itemLabel(item);
    });
    bar.querySelectorAll(".app-menu__submenu-item").forEach((wrap) => {
      const labelEl = wrap.querySelector(":scope > .app-menu__action .app-menu__label");
      if (!labelEl) return;
      const submenu = menus
        .flatMap((menu) => menu.items || [])
        .find((item) => item.type === "submenu" && item.id === wrap.dataset.submenu);
      if (submenu) labelEl.textContent = itemLabel(submenu);
    });
    refresh();
  }

  refresh();

  return {
    close: closeAll,
    refresh,
    relabel,
    destroy() {
      document.removeEventListener("click", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
      bar.remove();
    },
  };
}
