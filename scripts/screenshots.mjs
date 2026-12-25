#!/usr/bin/env node
// Screenshots of the key pages, phone (390 px) and desktop (1280 px), saved as nova-<name>-<viewport>.png.
//   node scripts/screenshots.mjs http://localhost:3800 ../.playwright-mcp [only-name]
// The admin shot needs an admin session: set ADMIN_EMAIL and ADMIN_PASSWORD.
import { chromium } from "@playwright/test";

const [base = "http://localhost:3800", outDir = "../.playwright-mcp", only] = process.argv.slice(2);
const VPS = { mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1280, height: 900 } } };
const GUIDE = process.env.GUIDE ?? "machine-a-laver";

const images = (p) => p.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }); })));

/** Answers every question of the finder (the second answer each time) until the result page opens. */
async function runGuide(p, prefix = "") {
  await p.goto(`${base}${prefix}/guide/${GUIDE}`, { waitUntil: "networkidle" });
  for (let i = 0; i < 8 && !p.url().includes("resultat"); i++) {
    const answers = p.locator("button.answer");
    await answers.first().waitFor();
    await answers.nth(Math.min(1, (await answers.count()) - 1)).click();
    await p.waitForTimeout(700);
  }
  await p.waitForURL(/resultat/, { timeout: 20000 });
  await p.waitForLoadState("networkidle");
  await images(p);
}

const shots = [
  { name: "home", path: "/" },
  { name: "guide-step", act: async (p) => { await p.goto(`${base}/guide/${GUIDE}`, { waitUntil: "networkidle" }); await p.locator("button.answer").first().click(); await p.waitForTimeout(800); } },
  { name: "result", act: (p) => runGuide(p), full: true },
  { name: "product", act: async (p) => { await runGuide(p); const href = await p.locator('a[href^="/produit/"]').first().getAttribute("href"); await p.goto(base + href, { waitUntil: "networkidle" }); await images(p); }, full: true },
  { name: "product-for-who", act: async (p) => { await runGuide(p); const href = await p.locator('a[href^="/produit/"]').first().getAttribute("href"); await p.goto(base + href, { waitUntil: "networkidle" }); await p.locator("#for-who-title").scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -80)); } },
  { name: "seo-guide", path: "/choisir/quel-refrigerateur-choisir", full: true },
  { name: "cart", act: async (p) => { await runGuide(p); await p.getByRole("button", { name: /Ajouter au panier/ }).first().click(); await p.waitForTimeout(800); await p.goto(base + "/panier", { waitUntil: "networkidle" }); await images(p); }, full: true },
  { name: "checkout", path: "/commande", full: true },
  { name: "arabic-home", path: "/ar" },
  { name: "arabic-result", act: (p) => runGuide(p, "/ar"), full: true },
  { name: "admin-guides-editor", path: `/admin/guides/refrigerateur`, admin: true },
];

const browser = await chromium.launch();
for (const [vp, opts] of Object.entries(VPS)) {
  const ctx = await browser.newContext({ ...opts, locale: "fr-MA" });
  const page = await ctx.newPage();
  if (process.env.ADMIN_EMAIL) {
    await page.goto(base + "/connexion", { waitUntil: "networkidle" });
    await page.getByLabel(/E-mail/).fill(process.env.ADMIN_EMAIL);
    await page.getByLabel(/Mot de passe/).fill(process.env.ADMIN_PASSWORD ?? "");
    await page.getByRole("button", { name: /Se connecter/ }).click();
    await page.waitForURL((u) => !u.pathname.includes("connexion"), { timeout: 20000 }).catch(() => {});
  }
  for (const s of shots) {
    if (only && s.name !== only) continue;
    if (s.admin && !process.env.ADMIN_EMAIL) continue;
    try {
      if (s.path) {
        await page.goto(base + s.path, { waitUntil: "networkidle", timeout: 90000 });
        await images(page);
      }
      if (s.act) await s.act(page);
      await page.waitForTimeout(500);
      const file = `${outDir}/nova-${s.name}-${vp}.png`;
      await page.screenshot({ path: file, fullPage: Boolean(s.full) });
      console.log("ok", file);
    } catch (e) {
      console.log("fail", s.name, vp, String(e.message).split("\n")[0]);
    }
  }
  await ctx.close();
}
await browser.close();
