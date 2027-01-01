/**
 * UI language: English and Spanish. Technical terms that already read
 * clearly in this 3D context stay in English in the Spanish catalog.
 */

import { en } from "./i18n/en.js";
import { es } from "./i18n/es.js";

const STORAGE_KEY = "musgo.locale";
const CATALOGS = { en, es };
const listeners = new Set();

function detectLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "es") return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = String(navigator.language || navigator.userLanguage || "en").toLowerCase();
  return nav.startsWith("es") ? "es" : "en";
}

let locale = detectLocale();

function catalog() {
  return CATALOGS[locale] || CATALOGS.en;
}

export function getLocale() {
  return locale;
}

export function t(key, vars) {
  const table = catalog();
  let text = table[key] ?? CATALOGS.en[key] ?? key;
  if (vars && typeof vars === "object") {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function applyDomI18n(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.setAttribute("title", t(el.getAttribute("data-i18n-title")));
  });
  root.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
  });
}

function applyDocumentLocale() {
  document.documentElement.lang = locale;
  applyDomI18n(document);
}

export function setLocale(next) {
  const resolved = next === "es" ? "es" : "en";
  if (resolved === locale) {
    applyDocumentLocale();
    return locale;
  }
  locale = resolved;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* storage unavailable */
  }
  applyDocumentLocale();
  for (const fn of listeners) fn(locale);
  return locale;
}

export function subscribeLocale(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function initI18n() {
  applyDocumentLocale();
  if (typeof window !== "undefined") {
    window.MUSGO_I18N = { getLocale, setLocale, t };
  }
  return locale;
}
