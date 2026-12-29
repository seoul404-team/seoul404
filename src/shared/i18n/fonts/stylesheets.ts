type Sheet = { ready: boolean; failed: boolean; pending: Promise<void> };

// This factory also runs in the production head. React reuses the same requests and decoded faces.
export function createFontDelivery() {
  const sheets = new Map<string, Sheet>();

  function prepare(href: string): Sheet {
    const cached = sheets.get(href);
    if (cached) return cached;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    const loaded = new Promise<void>((resolve, reject) => {
      link.onload = () => resolve();
      link.onerror = () => reject(new Error("Font stylesheet unavailable"));
    });
    const sheet: Sheet = { ready: false, failed: false, pending: loaded };
    sheet.pending = loaded.then(async () => {
      const rules = Array.from(link.sheet?.cssRules ?? []);
      const families = new Set(rules.filter((rule): rule is CSSFontFaceRule => rule.type === CSSRule.FONT_FACE_RULE)
        .map(rule => rule.style.fontFamily.replace(/["']/g, "")));
      const required = Array.from(document.fonts).filter(face => {
        const family = face.family.replace(/["']/g, "");
        return families.has(family) && (family.endsWith(" UI") || family.startsWith("Welcome ") || family === "Japanese Screen Title");
      });
      await Promise.all(required.map(face => face.load()));
    }).catch(() => {
      link.remove();
      sheet.failed = true;
    }).finally(() => { sheet.ready = true; });
    sheets.set(href, sheet);
    document.head.append(link);
    return sheet;
  }

  function forgetFailures() {
    for (const [href, sheet] of sheets) if (sheet.failed) sheets.delete(href);
  }
  return { prepare, forgetFailures };
}

// Activate the hinted sheets after the global cascade, reusing the preloaded bytes.
export function activateEntryFonts(create: typeof createFontDelivery) {
  const hints = document.head.querySelectorAll<HTMLLinkElement>("link[data-entry-font]");
  if (!hints.length) return;
  const delivery = window.seoulFontDelivery ??= create();
  for (const hint of hints) delivery.prepare(hint.getAttribute("href")!);
}

declare global {
  interface Window {
    seoulFontDelivery?: ReturnType<typeof createFontDelivery>;
  }
}

export function fontDelivery() {
  return window.seoulFontDelivery ??= createFontDelivery();
}
