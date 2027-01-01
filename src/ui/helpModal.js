/**
 * Research and sources modal (acknowledgments) and compact About modal.
 */

import { createMusgoLogo } from "../splash/musgoLogo.js";
import { iconSvg } from "./icons.js";
import { getLocale, subscribeLocale, t } from "../i18n.js";

const APP_VERSION = "0.1.0";
const REPO_URL = "https://github.com/rafaelbecks/musgo";
const ABOUT_LOGO_WIDTH = 168;
function researchMarkdownUrl() {
  return getLocale() === "es" ? "./ACKNOWLEDGMENTS.es.md" : "./ACKNOWLEDGMENTS.md";
}
const PREVIEW_LIMIT = 3;
const SITE_PREVIEWS = [
  {
    match: /dartlab\.umich\.edu\/research-project\/minimal-surfaces-through-skeletal-graphs-mssg/i,
    src: "https://dartlab.umich.edu/wp-content/uploads/2023/08/img1-07-scaled.jpg",
    alt: "Minimal Surfaces through Skeletal Graphs, DART Laboratory",
  },
];
const SKIP_WIKI_MEDIA = /logo|icon|commons-logo|edit-|question_book|oojs|symbol|padlock|ambox|wiki_letter/i;

const CLOSE_ICON_SVG = `
<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18" />
  <line x1="6" y1="6" x2="18" y2="18" />
</svg>
`.trim();

function rewriteHelpMedia(root) {
  root.querySelectorAll("img").forEach((img) => {
    const src = img.getAttribute("src");
    if (src && src.startsWith("./")) img.setAttribute("src", src.slice(2));
  });

  root.querySelectorAll("a[href]").forEach((anchor) => {
    const href = anchor.getAttribute("href") || "";
    if (!href || href.startsWith("#")) return;
    anchor.setAttribute("target", "_blank");
    anchor.setAttribute("rel", "noopener noreferrer");
    if (href.startsWith("./")) anchor.setAttribute("href", href.slice(2));
  });
}

function stripMarkdownTitle(root) {
  const heading = root.querySelector("h1");
  if (heading && heading === root.firstElementChild) heading.remove();
}

function wikiPageFromHref(href) {
  try {
    const url = new URL(href);
    if (!/\.wikipedia\.org$/i.test(url.hostname)) return null;
    const match = url.pathname.match(/^\/wiki\/([^/]+)$/);
    if (!match) return null;
    const title = decodeURIComponent(match[1]);
    if (!title || title.includes(":")) return null;
    return {
      lang: url.hostname.split(".")[0] || "en",
      title,
      href: url.origin + url.pathname,
    };
  } catch {
    return null;
  }
}

function absMediaUrl(src) {
  if (!src) return "";
  if (src.startsWith("//")) return `https:${src}`;
  return src;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) return null;
  return response.json();
}

async function wikipediaPreview(page) {
  const encoded = encodeURIComponent(page.title);
  const summary = await fetchJson(
    `https://${page.lang}.wikipedia.org/api/rest_v1/page/summary/${encoded}`
  );
  const thumb = summary?.thumbnail?.source || summary?.originalimage?.source;
  if (thumb) {
    return {
      src: absMediaUrl(thumb),
      href: summary.content_urls?.desktop?.page || page.href,
      alt: summary.title || page.title.replace(/_/g, " "),
    };
  }

  const media = await fetchJson(
    `https://${page.lang}.wikipedia.org/api/rest_v1/page/media-list/${encoded}`
  );
  for (const item of media?.items || []) {
    if (item.type !== "image") continue;
    if (SKIP_WIKI_MEDIA.test(item.title || "")) continue;
    const src = absMediaUrl(item.srcset?.[0]?.src);
    if (!src) continue;
    return {
      src,
      href: page.href,
      alt: item.caption?.text || page.title.replace(/_/g, " "),
    };
  }
  return null;
}

function sectionElements(heading) {
  const nodes = [];
  let el = heading.nextElementSibling;
  while (el && !/^H[1-3]$/.test(el.tagName)) {
    nodes.push(el);
    el = el.nextElementSibling;
  }
  return nodes;
}

function previewCard(preview) {
  const link = document.createElement("a");
  link.href = preview.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.title = preview.alt;
  const img = document.createElement("img");
  img.src = preview.src;
  img.alt = preview.alt;
  img.loading = "lazy";
  img.addEventListener("error", () => link.remove());
  link.appendChild(img);
  return link;
}

async function attachSourcePreviews(root) {
  const headings = [...root.querySelectorAll("h2, h3")];
  await Promise.all(
    headings.map(async (heading) => {
      const nodes = sectionElements(heading);
      const hrefs = nodes.flatMap((node) =>
        [...node.querySelectorAll("a[href]")].map((anchor) => anchor.href)
      );
      if (!hrefs.length) return;

      const previews = [];
      const seen = new Set();

      for (const href of hrefs) {
        const site = SITE_PREVIEWS.find((entry) => entry.match.test(href));
        if (!site || seen.has(site.src)) continue;
        seen.add(site.src);
        previews.push({ src: site.src, href, alt: site.alt });
        if (previews.length >= PREVIEW_LIMIT) break;
      }

      if (previews.length < PREVIEW_LIMIT) {
        const wikiPages = [];
        const wikiSeen = new Set();
        for (const href of hrefs) {
          const page = wikiPageFromHref(href);
          if (!page) continue;
          const key = `${page.lang}:${page.title}`;
          if (wikiSeen.has(key)) continue;
          wikiSeen.add(key);
          wikiPages.push(page);
        }
        const wikiPreviews = await Promise.all(wikiPages.map((page) => wikipediaPreview(page)));
        for (const preview of wikiPreviews) {
          if (!preview || seen.has(preview.src)) continue;
          seen.add(preview.src);
          previews.push(preview);
          if (previews.length >= PREVIEW_LIMIT) break;
        }
      }

      if (!previews.length || heading.nextElementSibling?.classList?.contains("research-previews")) {
        return;
      }

      const row = document.createElement("p");
      row.className = "research-previews";
      previews.forEach((preview) => row.appendChild(previewCard(preview)));
      heading.insertAdjacentElement("afterend", row);
    })
  );
}

export function createHelpModal() {
  const modal = document.createElement("div");
  modal.id = "research-modal";
  modal.className = "help-modal research-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "research-modal-title");
  modal.hidden = true;
  modal.innerHTML = `
    <div class="help-modal__content">
      <header class="help-modal__header">
        <h2 id="research-modal-title">${t("research.title")}</h2>
        <button type="button" class="help-modal__close" title="${t("close")}" aria-label="${t("close")}">
          ${CLOSE_ICON_SVG}
        </button>
      </header>
      <div class="help-modal__body" id="research-modal-body">
        <p class="help-modal__loading">${t("loadingEllipsis")}</p>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const bodyEl = modal.querySelector("#research-modal-body");
  const closeBtn = modal.querySelector(".help-modal__close");
  let loaded = false;
  let open = false;

  async function loadContent() {
    if (loaded) return;
    const markdownUrl = researchMarkdownUrl();
    const markdownName = markdownUrl.replace("./", "");
    bodyEl.innerHTML = `<p class="help-modal__loading">${t("loadingEllipsis")}</p>`;
    try {
      const [{ marked }, response] = await Promise.all([
        import("https://esm.sh/marked@15.0.7"),
        fetch(markdownUrl),
      ]);
      if (!response.ok) throw new Error(`ACKNOWLEDGMENTS HTTP ${response.status}`);
      bodyEl.innerHTML = marked.parse(await response.text());
      stripMarkdownTitle(bodyEl);
      rewriteHelpMedia(bodyEl);
      loaded = true;
      attachSourcePreviews(bodyEl).catch((err) => {
        console.error("[research] source previews failed", err);
      });
    } catch (err) {
      console.error("[research] failed to load acknowledgments", err);
      bodyEl.innerHTML = `<p>${t("research.loadError").replace("ACKNOWLEDGMENTS.md", `<a href="${markdownUrl}" target="_blank" rel="noreferrer">${markdownName}</a>`)}</p>`;
    }
  }

  function show() {
    open = true;
    modal.hidden = false;
    modal.classList.add("is-open");
    document.body.classList.add("help-modal-open");
    loadContent();
    closeBtn.focus();
  }

  function hide() {
    open = false;
    modal.classList.remove("is-open");
    modal.hidden = true;
    document.body.classList.remove("help-modal-open");
  }

  function onKeyDown(ev) {
    if (!open) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      hide();
    }
  }

  closeBtn.addEventListener("click", hide);
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal) hide();
  });
  window.addEventListener("keydown", onKeyDown);

  function relabel() {
    const title = modal.querySelector("#research-modal-title");
    if (title) title.textContent = t("research.title");
    closeBtn.title = t("close");
    closeBtn.setAttribute("aria-label", t("close"));
    loaded = false;
    if (open) loadContent();
  }

  const unsubscribe = subscribeLocale(relabel);

  return {
    open: show,
    close: hide,
    destroy() {
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown);
      modal.remove();
      document.body.classList.remove("help-modal-open");
    },
  };
}

export function createAboutModal({
  buttonParent = document.querySelector("#tools-panel .panel-header"),
  showButton = false,
} = {}) {
  const hasButton = showButton && buttonParent;
  let btn = null;

  if (hasButton) {
    btn = document.createElement("button");
    btn.type = "button";
    btn.id = "about-btn";
    btn.className = "help-btn";
    btn.title = t("about.title");
    btn.setAttribute("aria-label", t("about.title"));
    btn.innerHTML = iconSvg("info");
    buttonParent.appendChild(btn);
  }

  const year = new Date().getFullYear();
  const modal = document.createElement("div");
  modal.id = "about-modal";
  modal.className = "help-modal about-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "about-modal-title");
  modal.hidden = true;
  modal.innerHTML = `
    <div class="help-modal__content about-modal__content">
      <button type="button" class="help-modal__close about-modal__close" title="${t("close")}" aria-label="${t("close")}">
        ${CLOSE_ICON_SVG}
      </button>
      <div class="about-modal__body">
        <h2 id="about-modal-title" class="about-modal__title visually-hidden">MUSGO</h2>
        <canvas class="about-modal__logo" aria-hidden="true"></canvas>
        <p class="about-modal__meta">v${APP_VERSION} · ${year}</p>
        <a
          class="about-modal__repo"
          href="${REPO_URL}"
          target="_blank"
          rel="noopener noreferrer"
        >github.com/rafaelbecks/musgo</a>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const closeBtn = modal.querySelector(".help-modal__close");
  const logoCanvas = modal.querySelector(".about-modal__logo");
  const logo = createMusgoLogo(logoCanvas);
  logo.state.fitWidth = ABOUT_LOGO_WIDTH;
  let open = false;

  async function ensureLogo() {
    try {
      await logo.start();
    } catch (err) {
      console.error("[about] logo failed", err);
    }
  }

  function show() {
    open = true;
    modal.hidden = false;
    modal.classList.add("is-open");
    document.body.classList.add("help-modal-open");
    ensureLogo();
    closeBtn.focus();
  }

  function hide() {
    open = false;
    modal.classList.remove("is-open");
    modal.hidden = true;
    document.body.classList.remove("help-modal-open");
    logo.stop();
  }

  function onKeyDown(ev) {
    if (!open) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      hide();
    }
  }

  btn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    show();
  });
  closeBtn.addEventListener("click", hide);
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal) hide();
  });
  window.addEventListener("keydown", onKeyDown);

  function relabel() {
    closeBtn.title = t("close");
    closeBtn.setAttribute("aria-label", t("close"));
    if (btn) {
      btn.title = t("about.title");
      btn.setAttribute("aria-label", t("about.title"));
    }
  }

  const unsubscribe = subscribeLocale(relabel);

  return {
    open: show,
    close: hide,
    destroy() {
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown);
      logo.destroy();
      btn?.remove();
      modal.remove();
      document.body.classList.remove("help-modal-open");
    },
  };
}
