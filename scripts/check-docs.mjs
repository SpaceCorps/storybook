// Read-only browser smoke test for sites using the legacy SpaceCorps CLI docs theme.
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const preview = args.includes("--preview");
const sites = args.filter((arg) => arg !== "--preview");
if (!sites.length) throw new Error("Usage: node scripts/check-docs.mjs [--preview] URL ...");

function luminance(rgb) {
  const [r, g, b] = rgb.map((value) => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function assets(page) {
  return page.evaluate(async () => {
    const errors = [];
    const fonts = await document.fonts.load('16px "Albert Sans"');
    if (!fonts.length || !getComputedStyle(document.body).fontFamily.startsWith('"Albert Sans"')) {
      errors.push("Albert Sans is not the loaded body font");
    }
    const base = new URL(".", location.href);
    const font = new URL("albert-sans.woff2", base);
    if (!performance.getEntriesByName(font.href).some((entry) => entry.entryType === "resource")) {
      errors.push("Font was not requested under " + base.pathname);
    }
    const license = await fetch(new URL("albert-sans-OFL.txt", base));
    if (!license.ok || !(await license.text()).includes("SIL OPEN FONT LICENSE")) {
      errors.push("Missing Albert Sans license under " + base.pathname);
    }
    return errors;
  });
}

// Some legacy pages use navy for both themes. Recognize their unchanged
// --bg even if a site forgot its opt-in attribute, so the check can catch it.
async function fixedDarkSurface(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    if (root.dataset.docsSurface === "dark") return true;
    return ["light", "dark"].every((theme) => {
      root.dataset.theme = theme;
      root.classList.toggle("dark", theme === "dark");
      return getComputedStyle(root).getPropertyValue("--bg").trim().toLowerCase() === "#090d16";
    });
  });
}

// Render using the actual cascade, including declarations in the document after tokens.css.
async function pairs(page, theme, fixedDark) {
  return page.evaluate(
    ({ name, fixedDark }) => {
      const root = document.documentElement;
      root.dataset.theme = name;
      root.classList.toggle("dark", name === "dark");
      const probe = document.createElement("span");
      probe.style.position = "fixed";
      document.body.append(probe);
      const tokens = ["primary", "accent", "success", "destructive", "info", "warning"];
      const result = tokens.map((token) => {
        const fg = "--" + token + "-foreground";
        const bg = "--" + token;
        const style = getComputedStyle(root);
        if (!style.getPropertyValue(fg) || !style.getPropertyValue(bg)) {
          throw new Error("Missing token pair " + token);
        }
        probe.style.color = "var(" + fg + ")";
        probe.style.backgroundColor = "var(" + bg + ")";
        const computed = getComputedStyle(probe);
        return [token, computed.color, computed.backgroundColor];
      });
      if (fixedDark) {
        const canvas = new OffscreenCanvas(1, 1).getContext("2d");
        for (const token of ["text-muted", "text-dim"]) {
          for (const surface of ["bg", "bg-card", "bg-card-hover"]) {
            const style = getComputedStyle(root);
            if (!style.getPropertyValue("--" + token) || !style.getPropertyValue("--" + surface)) {
              throw new Error("Missing fixed surface token pair " + token + " on " + surface);
            }
            probe.style.color = "var(--" + token + ")";
            probe.style.backgroundColor = "var(--" + surface + ")";
            const computed = getComputedStyle(probe);
            // Both card tokens are translucent. Paint them over the actual page color.
            canvas.fillStyle = style.getPropertyValue("--bg").trim();
            canvas.fillRect(0, 0, 1, 1);
            canvas.fillStyle = computed.backgroundColor;
            canvas.fillRect(0, 0, 1, 1);
            const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
            result.push([
              token + " on " + surface,
              computed.color,
              "rgb(" + [r, g, b].join(", ") + ")",
            ]);
          }
        }
      }
      probe.remove();
      return result;
    },
    { name: theme, fixedDark },
  );
}

function rgb(value) {
  if (!/^rgb\(\d+, \d+, \d+\)$/.test(value)) throw new Error("Expected opaque RGB, got " + value);
  return value.match(/\d+/g).map(Number);
}

// Hide only the glyphs. Sample the composited backdrop behind the label, so that
// translucent tabs and badges are checked against what the browser actually paints.
async function backdrop(item) {
  const png = await item.screenshot({
    style: "* { -webkit-text-fill-color: transparent !important; text-shadow: none !important }",
    scale: "css",
  });
  return item.evaluate(async (_, data) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type: "image/png" }));
    const { width, height } = bitmap;
    const context = new OffscreenCanvas(width, height).getContext("2d");
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return [0.2, 0.5, 0.8].map((x) => {
      const [r, g, b] = context.getImageData(width * x, height / 2, 1, 1).data;
      return "rgb(" + [r, g, b].join(", ") + ")";
    });
  }, Array.from(png));
}

async function inspect(page, url) {
  const response = await page.goto(url, { waitUntil: "load" });
  if (!response?.ok()) throw new Error("Page returned " + response?.status());
  const fixedDark = await fixedDarkSurface(page);
  if (preview) {
    if (fixedDark)
      await page.locator("html").evaluate((root) => {
        root.dataset.docsSurface = "dark";
      });
    await page.locator(".logo-badge").evaluateAll((badges) => {
      for (const badge of badges) {
        if (getComputedStyle(badge).backgroundImage.startsWith("linear-gradient(")) {
          badge.setAttribute("data-docs-gradient", "");
        }
      }
    });
    await page.addStyleTag({
      path: fileURLToPath(new URL("../src/styles/docs-contrast.css", import.meta.url)),
    });
  }
  await page.addStyleTag({
    content: "* { transition: none !important; animation: none !important }",
  });
  const errors = await assets(page);
  const ratios = [];
  function check(label, color, background) {
    const ratio = contrast(rgb(color), rgb(background));
    ratios.push(ratio);
    if (ratio < 4.5) errors.push(label + " " + ratio.toFixed(2) + ":1");
  }
  let labels = 0;
  let focused = 0;
  for (const theme of ["light", "dark"]) {
    for (const [token, fg, bg] of await pairs(page, theme, fixedDark)) {
      check(theme + " token " + token, fg, bg);
    }
    if (fixedDark) {
      for (const selector of [".hero p:visible", ".terminal-title:visible, .metric-lbl:visible"]) {
        const item = page.locator(selector).first();
        if (!(await item.count())) continue;
        const color = await item.evaluate((el) => getComputedStyle(el).color);
        for (const bg of await backdrop(item)) check(theme + " " + selector, color, bg);
        labels++;
      }
    }
    const controls = page.locator(
      ".btn-primary:visible, .logo-badge:visible, .tab-btn.active:visible",
    );
    for (const item of await controls.all()) {
      const label = theme + " " + (await item.innerText()).trim().slice(0, 50);
      if (!(await item.innerText()).trim()) continue;
      const interactive = await item.evaluate((el) => el.matches("a[href],button,[tabindex]"));
      for (const state of interactive ? ["normal", "hover", "focus"] : ["normal"]) {
        await page.mouse.move(0, 0);
        if (state === "hover") await item.hover();
        if (state === "focus") {
          await page.keyboard.press("Tab");
          await item.focus();
          focused++;
        }
        const style = await item.evaluate((el) => {
          const s = getComputedStyle(el);
          return {
            color: s.color,
            fill: s.backgroundColor,
            image: s.backgroundImage,
            ring:
              el.matches(":focus-visible") &&
              s.outlineStyle !== "none" &&
              parseFloat(s.outlineWidth) >= 2,
          };
        });
        if (state === "focus" && !style.ring) errors.push(label + " missing focus outline");
        const stops =
          style.image !== "none"
            ? style.image.match(/rgba?\([^)]+\)/g)
            : style.fill.startsWith("rgba")
              ? await backdrop(item)
              : [style.fill];
        if (!stops?.length) throw new Error("Unsupported background for " + label);
        for (const bg of stops) check(label + " " + state, style.color, bg);
        labels++;
        if (state === "focus") await item.blur();
      }
    }
  }
  const min = Math.min(...ratios).toFixed(2);
  console.log(url, preview ? "preview" : "live", { min, labels, focused, errors });
  if (errors.length) process.exitCode = 1;
}

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
try {
  for (const site of sites) {
    const page = await browser.newPage();
    try {
      await inspect(page, site);
    } catch (error) {
      console.error(site, error.message);
      process.exitCode = 1;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
