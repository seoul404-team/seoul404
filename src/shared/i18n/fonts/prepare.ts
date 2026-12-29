// Runs in the document head. Each of these faces already arrived inside its stylesheet.
export function prepareEmbeddedFonts() {
  if (!document.fonts) return;
  function decode() {
    for (const face of document.fonts) {
      if (face.status !== "unloaded") continue;
      const family = face.family.replace(/["']/g, "");
      if (family.endsWith(" UI") || family.startsWith("Welcome ") || family.endsWith(" Welcome") || family === "Japanese Screen Title") {
        void face.load().catch(() => {});
      }
    }
  }
  document.addEventListener("load", event => {
    if (event.target instanceof HTMLLinkElement && event.target.rel === "stylesheet") decode();
  }, true);
  document.addEventListener("DOMContentLoaded", decode, { once: true });
}
