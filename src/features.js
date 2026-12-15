/**
 * Experimental features gate. `features.json` is the default; a View-menu
 * checkbox stores an override in localStorage. Other same-origin windows
 * (the output surface) pick that up from the `storage` event and do not
 * write it back, so the two sides cannot ping-pong.
 */

const STORAGE_KEY = "musgo.features";

let fileDefault = false;
let experimental = false;
const listeners = new Set();

function parseStored(raw) {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (data && typeof data.experimental === "boolean") return data.experimental;
  } catch {
    return null;
  }
  return null;
}

function readStored() {
  try {
    if (typeof localStorage === "undefined") return null;
    return parseStored(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function emit() {
  for (const fn of listeners) fn(experimental);
}

export function isExperimental() {
  return experimental;
}

export function subscribeFeatures(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setExperimental(value) {
  const next = Boolean(value);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ experimental: next }));
    }
  } catch {
    // private mode / blocked storage
  }
  if (next === experimental) return;
  experimental = next;
  emit();
}

export async function loadFeatures() {
  fileDefault = false;
  try {
    const url = new URL("../features.json", import.meta.url);
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (typeof data.experimental === "boolean") fileDefault = data.experimental;
    }
  } catch (err) {
    console.warn("[features] could not read features.json", err);
  }
  const override = readStored();
  experimental = override == null ? fileDefault : override;
  return experimental;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    const override = parseStored(event.newValue);
    const next = override == null ? fileDefault : override;
    if (next === experimental) return;
    experimental = next;
    emit();
  });
}
