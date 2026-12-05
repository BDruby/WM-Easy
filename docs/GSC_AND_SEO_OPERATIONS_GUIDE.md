# ArmorTherm (`www.688299.xyz`) SEO Audit, B2B Keyword Architecture & External Operations Guide

## 1. Root-Cause SEO Audit Summary (Why Google Indexed Only 1 Page)

Before this upgrade, a technical audit of `www.688299.xyz` identified six root causes blocking multi-page Google indexing and diluting site authority:

1. **CRITICAL — Root Layout Canonical Inheritance (`src/app/layout.tsx`)**:
   - `RootLayout.generateMetadata()` hardcoded `alternates: { canonical: '/' }` and `openGraph.url: baseUrl`, while **none** of the child routes (`/products`, `/products/[slug]`, `/categories/[slug]`, `/news`, `/news/[slug]`, `/about`, `/contact`, `/tools/container-calculator`) defined their own `alternates.canonical`.
   - Consequently, Next.js rendered `<link rel="canonical" href="https://www.688299.xyz/" />` on every single product, category, and article page, instructing Googlebot to treat all subpages as duplicates of the homepage.
2. **Static Route Handler Build-Time Caching (`sitemap.xml`, `robots.txt`, `llms.txt`)**:
   - Without `export const dynamic = 'force-dynamic'`, Next.js 14 evaluated these handlers statically against build-time `.env` (`http://localhost:3000`) instead of live PostgreSQL catalog records and `https://www.688299.xyz`.
3. **Broken Technical Specifications Table on 35 Product Pages (`src/app/products/[slug]/page.tsx`)**:
   - Imported catalog products stored `Product.specs` as JSON objects (`{"Material Base": "..."}`), while the frontend expected an `Array`. `({}).length` evaluated to `undefined`, hiding the entire Technical Data Sheet table on product pages and stripping indexable engineering keywords.
4. **Domain & Brand Pollution**:
   - `scripts/update_all_tkd_and_geo.js` previously wrote `https://www.armortherm.com` into DB `schemaJson`, `.env` used `http://localhost:3000`, and categories contained Chinese suffixes or empty category URLs in `sitemap.xml`.
5. **Orphaned Core Categories & Missing High-Margin Flagships**:
   - Primary navigation (`Navbar`, `Footer`, `SolutionFinder`, homepage `comparisonMatrix`) omitted `rock-wool-insulation` and `xps-insulation-board`, while high-margin flagship SKUs (`custom-valve-flange-insulation-jacket`, `silica-aerogel-thermal-insulation-blanket`, `refractory-ceramic-fiber-blanket-1260-1430`) were absent from the live database.
6. **Schema.org & Media Defects**:
   - Product JSON-LD contained fabricated `AggregateRating` values (`4.9 / 128`) and non-numeric `price` strings (`"Contact for Factory Direct Quote"`), `robots.txt` blocked `/api/media`, and missing `og-cover.jpg` / `logo.png` / `.svg` fallbacks caused 404s.

---

## 2. B2B Buyer-Intent Keyword Architecture & High-Margin Product Strategy

### 2.1 High-Margin Flagship Product Selection Rationale (Tier 1 Pillars)
B2B insulation buyers searching for engineered containment and extreme-temperature materials have higher contract values, lower price sensitivity, and stronger direct-factory RFQ intent than commodity roll buyers:

| Tier | Flagship Product / Line | Slug | Target B2B Buyer-Intent Keywords | Commercial Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1 (Highest Unit Margin)** | Custom Removable Valve & Flange Insulation Jackets | `/products/custom-valve-flange-insulation-jacket` | `removable valve insulation jacket manufacturer`, `reusable thermal insulation blanket`, `steam valve flange insulation cover` | 3D CAD custom fabrication, 3–6 month ROI pitch, 40–60% gross margin, direct EPC & plant-manager RFQs |
| **Tier 1 (High Tech / High Margin)** | Hydrophobic Silica Aerogel Thermal Insulation Blanket | `/products/silica-aerogel-thermal-insulation-blanket` | `silica aerogel insulation blanket supplier`, `hydrophobic aerogel thermal blanket wholesale`, `cryogenic aerogel insulation`, `CUI prevention blanket` | Ultra-low λ (0.018 W/m·K), space-saving retrofit value, oil/gas/LNG & district energy demand |
| **Tier 1 (Industrial Furnace Core)** | Refractory Ceramic Fiber Blanket (1260°C–1430°C) | `/products/refractory-ceramic-fiber-blanket-1260-1430` | `refractory ceramic fiber blanket manufacturer`, `1260C ceramic fiber blanket`, `1430C zirconia furnace insulation` | Recurring consumable demand in metallurgy, kilns, petrochemical heaters, and power boilers |

### 2.2 High-Volume 40HQ Export Core Pillars (Tier 2 Pillars)
Designed to capture container-load wholesale buyers, MEP contractors, and regional building-material distributors:

| Material Series | Category Hub | Primary Commercial Keywords | Secondary Technical & Compliance Modifiers |
| :--- | :--- | :--- | :--- |
| **Centrifugal Glass Wool** | `/categories/glass-wool-insulation` | `glass wool blanket manufacturer`, `high temperature glass wool board`, `glass wool pipe insulation supplier`, `laminating glass wool foil` | `EN 13501-1 Class A1`, `vacuum compressed 40HQ`, `ASTM C518`, `HVAC duct wrap` |
| **Closed-Cell Elastomeric Rubber Foam** | `/categories/rubber-foam-insulation` | `class 0 elastomeric rubber foam manufacturer`, `closed cell rubber foam sheet wholesale`, `foil clad rubber foam HVAC`, `cryogenic rubber foam insulation`, `self-adhesive foam insulation tape` | `BS 476 Class 0`, `μ ≥ 10,000 vapor barrier`, `chilled water pipe insulation` |
| **Basalt Rock Wool** | `/categories/rock-wool-insulation` | `curtain wall fireproof rock wool panel`, `basalt mineral wool board factory`, `high strength roof rock wool board` | `1200°C firestop`, `hydrophobic ≥ 98%`, `Euroclass A1 exterior wall` |
| **Extruded Polystyrene (XPS)** | `/categories/xps-insulation-board` | `non combustible class B1 XPS board`, `double slotted XPS underfloor heating panel`, `high compressive XPS cold storage` | `250–500 kPa compressive`, `GB 8624 B1`, `closed-cell moisture barrier` |
| **Acoustic Soundproofing** | `/categories/acoustic-soundproofing-panels` | `acoustic soundproofing panels factory`, `sound absorbing foam wholesale`, `NRC 0.95 acoustic insulation` | `ASTM C423`, `studio & HVAC plant room noise damping` |

---

## 3. Technical SEO & GEO Upgrades Implemented

1. **Per-Route Self-Referencing Canonicals & OpenGraph/Twitter Parity**:
   - Removed root canonical inheritance from `src/app/layout.tsx`.
   - Added explicit `alternates.canonical`, `openGraph.url`, `openGraph.images`, and `twitter` cards to `/`, `/products`, `/products/[slug]`, `/categories/[slug]`, `/news`, `/news/[slug]`, `/about`, `/contact`, and `/tools/container-calculator`.
2. **Dynamic Crawl & Index Endpoints (`force-dynamic`)**:
   - `robots.txt`: Explicitly allows `/` and `/api/media/view`, blocks `/admin` and private `/api/*` endpoints (`/api/auth`, `/api/settings`, `/api/media/upload`, `/api/leads`, `/api/inquiries`, `/api/ai`, `/api/mail`), and points `Sitemap` to `https://www.688299.xyz/sitemap.xml`.
   - `sitemap.xml`: Uses `force-dynamic`, XML-escapes all `<loc>` and `<image:loc>` tags, includes `xmlns:image` `<image:image>` entries, excludes empty categories (`{ products: { some: { isPublished: true } } }`), and emits stable `<lastmod>` timestamps.
   - `llms.txt`: Uses `force-dynamic` and exposes all 6 core insulation categories, flagship SKUs, and engineering whitepapers on `https://www.688299.xyz`.
3. **Structured Data (JSON-LD) Compliance**:
   - `WebSite` + `SearchAction` + `Organization` (`logo.png`) in `src/app/layout.tsx`.
   - `CollectionPage` + `ItemList` on `/products`, `/categories/[slug]`, and `/news`.
   - `Product` + valid `Offer` (`InStock`, `NewCondition`, `USD`) + `BreadcrumbList` on `/products/[slug]` (removed fabricated `AggregateRating` and invalid string `price`).
   - Synchronized visible **"Technical & Procurement FAQs"** + `FAQPage` JSON-LD on `/products/[slug]`.
4. **Full Product Specs & 6-Category Internal Linking**:
   - Added `src/lib/specs.ts` (`parseProductSpecs`) so all 35+ products render full HTML Technical Data Sheet tables.
   - Exposed all 6 core categories across `Navbar.tsx`, `Footer.tsx`, `SolutionFinder.tsx`, and Homepage `comparisonMatrix` & `applications`.
5. **IndexNow Instant Indexing Automation**:
   - Key verification file published at `/armortherm-indexnow-688299.txt`.
   - `POST /api/seo/indexnow` + automatic non-blocking `notifyIndexNow()` hooks when products/articles are created, updated, batch-published, or generated by `AiSeoTask` cron.

---

## 4. External-Account Operations Checklist (Action Required by Site Owner)

> Note: The steps below require your external Google, Bing, and Cloudflare account logins and cannot be executed automatically from the server codebase.

### Step 1: Cloudflare DNS, Canonical Redirect & Caching
1. Log into **Cloudflare Dashboard** for `688299.xyz`.
2. **SSL/TLS**: Set mode to **Full (strict)** and enable **Always Use HTTPS**.
3. **Apex -> `www` 301 Redirect**: Create a **Redirect Rule** (Single Redirect):
   - When incoming request matches `Hostname equals 688299.xyz`
   - Dynamic redirect to `concat("https://www.688299.xyz", http.request.uri.path)` with status code **301** (`Preserve query string: true`).
4. **Cache Bypass for Dynamic SEO & APIs**: Ensure Cloudflare does not stale-cache `/api/*` or `/admin/*`. Set Cache Rules to respect origin `Cache-Control` for `/sitemap.xml`, `/robots.txt`, and `/llms.txt`.

### Step 2: Google Search Console (GSC) Verification & Indexing Push
1. Open [Google Search Console](https://search.google.com/search-console) and add property `https://www.688299.xyz` (or Domain property `688299.xyz`).
2. **Verify Ownership** (choose either):
   - **DNS TXT** (recommended for Domain property in Cloudflare DNS), OR
   - **HTML Meta Tag**: Copy the `content="..."` token from GSC -> paste into **Admin Console → Settings → Google SEO & GEO → Google Search Console Verification Code** (or Verification & Tags tab) -> click **Save All Settings**.
3. **Submit Sitemap**:
   - In GSC → **Sitemaps**, enter `https://www.688299.xyz/sitemap.xml` and click **Submit**.
   - Verify status shows **Success** and discovered URLs count matches `45+` URLs (6 static pages + 8 populated categories + 38 products + articles).
4. **Priority URL Inspection & Request Indexing**:
   - Use GSC **URL Inspection** → **Test Live URL** → **Request Indexing** for:
     1. `https://www.688299.xyz/`
     2. `https://www.688299.xyz/products`
     3. `https://www.688299.xyz/categories/removable-insulation-jackets`
     4. `https://www.688299.xyz/categories/aerogel-insulation-materials`
     5. `https://www.688299.xyz/categories/rubber-foam-insulation`
     6. `https://www.688299.xyz/categories/glass-wool-insulation`
     7. `https://www.688299.xyz/categories/rock-wool-insulation`
     8. `https://www.688299.xyz/categories/xps-insulation-board`
     9. `https://www.688299.xyz/products/custom-valve-flange-insulation-jacket`
     10. `https://www.688299.xyz/products/silica-aerogel-thermal-insulation-blanket`

### Step 3: Bing Webmaster Tools & IndexNow Verification
1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters) and click **Import from Google Search Console** (fastest) or add `https://www.688299.xyz` manually.
2. If verifying manually, copy the `msvalidate.01` token into **Admin Console → Settings → Verification & Tags → Bing Webmaster Tools** and save.
3. Submit `https://www.688299.xyz/sitemap.xml` in Bing Webmasters.
4. Confirm `https://www.688299.xyz/armortherm-indexnow-688299.txt` returns `200 OK` with `armortherm-indexnow-688299`, then click **"Push All URLs to IndexNow"** in **Admin Console → Settings → Google SEO & GEO**.

### Step 4: Google Analytics 4 (GA4) & Conversion Tracking
1. Create a GA4 Property & Web Data Stream for `https://www.688299.xyz` in [Google Analytics](https://analytics.google.com/).
2. Copy the Measurement ID (`G-XXXXXXXXXX`) into **Admin Console → Settings → Google SEO & GEO → Google Analytics 4 (GA4) Measurement ID** and save.
3. Verify real-time pageviews in GA4 Realtime view after submitting a test RFQ on `/contact`.

### Step 5: Ongoing Content & Off-Site Authority Routine
- Keep at least 2–3 `AiSeoTask` schedules active in `/admin/ai-seo` targeting Tier 1 & Tier 2 long-tail engineering queries (e.g., *"ASTM C1129 Steam Valve Heat Loss ROI"*, *"Class 0 Rubber Foam vs Glass Wool for Tropical HVAC Ducts"*, *"CUI Prevention with Hydrophobic Silica Aerogel"*).
- Maintain consistent brand entity (`ArmorTherm`, `https://www.688299.xyz`) across LinkedIn Company Page, Made-in-China / Alibaba / Thomasnet / Kompass supplier profiles, and YouTube factory lab walk-through videos.
