# ElectroNova

A Moroccan home-appliance store built around one question: **"Quel appareil pour moi ?"**
(أي جهاز يناسبني؟). The shopper picks what they are looking for (fridge, washing machine, cooker,
oven, microwave, air conditioner or heater, water heater, TV, dishwasher, small appliances), answers
3 to 5 simple questions, and gets 3 picks: **Meilleur choix**, **Moins cher** and **Haut de gamme**.
Each pick comes with 2 or 3 plain reasons taken only from the product's own data. French by default,
Arabic under `/ar` (right to left), prices in MAD, cash on delivery.

Stack: Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui, Convex
(database, functions, crons), Better Auth inside Convex, Cloudinary, Zustand, Vitest. The stack is
copied from Deco Casa / Market Electro.

## Run it locally

Everything runs on this machine. You need no account and no cloud project. The ports are chosen so
they do not clash with the other local shops: Convex on **3220/3221**, the site on **3800**.

```bash
npm install

# 1. Local Convex backend (keep it running in its own terminal)
unset CONVEX_DEPLOY_KEY
npm run dev:convex                              # backend on http://127.0.0.1:3220

# 2. First time only, in another terminal
unset CONVEX_DEPLOY_KEY
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set SITE_URL http://localhost:3800
npm run seed:demo                               # demo products + the 10 default guides
curl -s http://127.0.0.1:3221/api/auth/convex/jwks > /dev/null   # creates the auth signing key

# 3. The site
npm run dev                                     # http://localhost:3800
# or the production build: npm run build && npm start   (also port 3800)

# 4. Make yourself admin: create an account at /inscription, then
unset CONVEX_DEPLOY_KEY
npm run promote -- you@example.com              # ADMIN by default; STAFF or CUSTOMER also work
```

`.env.local` (not committed) holds `CONVEX_DEPLOYMENT=anonymous:…`,
`NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3220`, `NEXT_PUBLIC_CONVEX_SITE_URL=http://127.0.0.1:3221`
and `NEXT_PUBLIC_SITE_URL=http://localhost:3800`. `npx convex dev` writes the Convex lines itself.

Checks:

```bash
npm run typecheck   # app + convex
npm test            # spec parsing, scoring and the 3 picks for every guide, honest reasons, role guard
npm run build
node scripts/screenshots.mjs http://localhost:3800 ../.playwright-mcp   # optional screenshots
#   (set ADMIN_EMAIL and ADMIN_PASSWORD to also capture the admin guide editor)
```

### Demo products

`npm run seed:demo` reads Electro Darna's **public** catalog query (read only) and adds the products
as ACTIVE demo products (`DEMO-…` SKU, `demoSeed: true`, images loaded from Electro Darna's servers).
Spec fields (litres, kg, BTU, inches…) are read from each product name. The seed refuses to run
unless `SITE_URL` is localhost (or `ALLOW_DEMO_SEED=1`). Demo stock is 10 for products shown as
available there and 0 for the others. The storefront never shows stock numbers.

Remove every demo product in one command: `npm run seed:remove-demo`.

## How it works

- **Spec fields** (`convex/lib/specs.ts`): capacity in litres, load in kg, BTU, watts, screen size,
  burners, width, place settings, flow in L/min, energy class, cold/hot, gas/electric, resolution,
  inverter, automatic, smart, grill, fan. They are read from the product name first, then from the
  labelled spec lines. When the text does not say it clearly, the field stays empty. Admin → product
  → **Caractéristiques pour le guide** shows the fields and lets you fix them, or re-read them from
  the name. `npm run specs:reparse` re-reads products that have no fields yet (`-- '{"all":true}'`
  re-reads all of them).
- **Scoring** (`convex/lib/guide.ts`, pure TypeScript, tested): each guide has a rule table. An
  answer picks a range for a spec ("5 personnes ou plus" → 400 L and more), a weight, and a reason
  text. A product earns points for each rule it meets. A product with a missing spec gets no points
  for that rule, so it ranks lower, and the reason is never shown. The price counts too. "Ce qui
  compte le plus" changes the weights. A budget leaves out the products above it (if nothing fits, the
  page says the budget was relaxed).
- **The 3 picks**: best fit; the cheapest product that still fits; the best fit among the pricier
  ones. If one product is both best and cheapest, it is marked as both.
- **Default guides** (`convex/lib/guideDefaults.ts`): 10 guides with FR/AR questions, answers, rules
  and texts. They are saved to the database by `npm run seed:guides` (also run by the demo seed).
- **Pages**:
  - `/guide/<key>`: the finder. One question per screen, big buttons, a star-trail progress
    indicator, back without losing answers (answers are kept in the address), keyboard and
    screen-reader friendly. `noindex`.
  - `/guide/<key>/resultat?…`: the 3 picks. The address holds the answers, so it can be shared.
    `noindex`.
  - `/choisir/<slug>`, for example `/choisir/quel-refrigerateur-choisir`: the indexable buying guide.
    It is built from the same rule table: a table per question (answer → advised range → models in
    stock), plain advice, the guide itself embedded, models in stock, and a FAQ. The FAQ JSON-LD
    repeats only the questions and answers shown on the page.
  - Product page: **Pour qui ?** (who the product suits, from the same rules and its own figures)
    and **Lancer le guide**.
  - Home: "Je cherche…" with one tile per guide, plus "Je sais ce que je veux" → the full catalog
    with filters.
- Sitemaps, robots, canonical, FR/AR hreflang, JSON-LD (Organization, Product, ItemList,
  BreadcrumbList, FAQ), IndexNow ready.

## Admin

- **Guides (Quel appareil ?)**: for each guide, turn it on or off, edit the names, page title and
  intro, the categories it searches, every question (text, help, on or off), every answer (text,
  phrase, budget amount, priority weights), every rule (on or off, weight 0–10, ranges or wanted
  values, the reason text, the buying-guide question and advice), all in French and Arabic. "Revenir
  au défaut" restores the built-in guide.
- Products (with the spec fields), categories, brands, stock, orders with statuses, delivery and
  payment, FAQ, SEO texts, customers, settings, and the Electro Darna import.

## Security

- The user role can never be set by the browser. Better Auth has `role` set to `input: false`, and a
  before-hook (`convex/lib/roleGuard.ts`) refuses `role`, `emailVerified` and `banned` on sign-up and
  on profile updates (403).
- Every admin Convex function calls `requireAdmin` / `requireStaff`, and every admin server action
  checks the session again.
- Trusted origins are built from `SITE_URL` plus `EXTRA_TRUSTED_ORIGINS`. **In production
  `SITE_URL` must be the real public domain**, or every sign-up and sign-in will be refused.
- Rate limits: 10 sign-in attempts per email per 15 minutes and 30 sign-ups per hour, stored in the
  database.
- The only way to promote a user is the terminal script `npm run promote`, which uses an internal
  Convex function.

## Electro Darna import (real products)

With `ELECTRODARNA_API_URL` and `ELECTRODARNA_API_KEY` set in the Convex env, Admin → **Electro Darna**
lists the remote catalog.

- Imported products always arrive as **DRAFT**, with the spec fields pre-filled from the name and
  specs. You check them and publish them yourself.
- The import never creates categories. It matches existing ones through `convex/lib/categoryRules.ts`.
- A cron syncs stock every 15 minutes and never changes your prices.

## Orders sent to Electro Darna

With `ELECTRODARNA_ORDERS_URL` and `ELECTRODARNA_ORDERS_KEY` set in the Convex env, each new order is also
sent to the Electro Darna admin (`convex/darnaOrders.ts`), with new tries for about 39 hours if it does not answer.
Without them the shop works the same and nothing is sent. To send again every order placed since a date
(in ms): `npx convex run --prod darnaOrders:resend '{"since": 1798250000000}'`.

## Production environment variables

Next.js side (hosting provider):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | the real https domain, e.g. `https://www.electronova.ma` |
| `NEXT_PUBLIC_CONVEX_URL` / `NEXT_PUBLIC_CONVEX_SITE_URL` | from your production Convex deployment |
| `CONVEX_DEPLOY_KEY` | only for the build step that runs `convex deploy` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary account (product images) |
| `INDEXNOW_KEY` | optional, 8–128 letters, digits or dashes |

`vercel.json` already sets `"framework": "nextjs"` and the build command
`npx convex deploy --cmd 'npm run build'`.

Convex side (`npx convex env set --prod NAME value`):

| Name | Value |
| --- | --- |
| `BETTER_AUTH_SECRET` | a new random secret (`openssl rand -base64 32`), never the local one |
| `SITE_URL` | the real public origin, same as `NEXT_PUBLIC_SITE_URL` |
| `EXTRA_TRUSTED_ORIGINS` | optional, comma-separated (e.g. the domain without `www`) |
| `ELECTRODARNA_API_URL` | Electro Darna's `https://<deployment>.convex.site` |
| `ELECTRODARNA_API_KEY` | the catalog share key, from the Electro Darna owner |
| `ELECTRODARNA_ORDERS_URL` | full URL that receives new orders, `https://<deployment>.convex.site/api/site-orders` |
| `ELECTRODARNA_ORDERS_KEY` | this shop's own orders key, from the Electro Darna admin |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | same as above |

Never set `ALLOW_DEMO_SEED` in production.

## Go-live checklist

1. Create the production Convex deployment and the hosting project. This was not done: this repo is
   local only and has no remote.
2. Set every variable above. **Check that `SITE_URL` and `NEXT_PUBLIC_SITE_URL` are the exact
   domain people will type (with or without `www`, the one you redirect to).** A wrong value breaks
   sign-in (untrusted origin) and points canonicals, hreflang and the sitemap at the wrong site. If
   both `electronova.ma` and `www.electronova.ma` answer, put the other one in
   `EXTRA_TRUSTED_ORIGINS`.
3. Do not run the demo seed in production. If data was copied from a demo, run
   `npx convex run --prod catalogImport:removeDemo`.
4. Run `npx convex run --prod guides:seedDefaults` once to save the default guides.
5. Import real products from Electro Darna (they arrive as drafts). Check prices, photos and the
   spec fields (litres, kg, BTU…), then publish them. The guide is only as good as these figures.
6. Admin → **Guides**: read each guide in French and Arabic and adjust the ranges to what you sell.
7. Admin → **Livraison & paiement**: set delivery zones and fees per city if you want them shown.
   Until a fee is set, the checkout says the delivery fee is confirmed by phone.
8. Admin → **Paramètres**: the shop's phone, WhatsApp, email and address.
9. Fill in the legal identity (company name, ICE/RC, address) in `src/lib/content/pages.ts` (CGV,
   privacy, about). Check the return and warranty texts against what the shop really offers.
10. Admin → **SEO**: turn on the shipping or return policy in structured data only if the shop
    really offers it (both are off by default).
11. Create the owner account on the live site, then run `npm run promote -- owner@email --prod`.
12. Add the site to Google Search Console and submit `/sitemap.xml`.
