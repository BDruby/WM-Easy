# Design System: ArmorTherm Nordic Precision

## 1. Visual Theme & Atmosphere
A refined Nordic architectural and industrial-engineering interface for **ArmorTherm**, a global B2B manufacturer of high-performance thermal and acoustic insulation materials (Glass Wool, Closed-Cell Rubber Foam, Acoustic Panels, and Removable Valve Jackets).
- **Density:** Balanced gallery-airy (5/10) for the public storefront; crisp, calm, high-clarity operational workspace (7/10) for the `/admin` console.
- **Variance:** Confident asymmetric editorial structure with architectural 1px structural grids, disciplined whitespace, and strict visual hierarchy.
- **Mood:** Scandinavian precision engineering laboratory — trustworthy, technical, low-carbon, and understated. Completely replaces dark-navy glassmorphism and neon glows with tactile light surfaces, crisp typography, and calm deep mineral teal accents.

## 2. Color Palette & Roles
- **Alabaster Canvas** (`#FAFAFA`) — Primary page background across public storefront and admin workspace canvas
- **Pure Surface** (`#FFFFFF`) — Primary container, sidebar, sticky header, datasheet cards, and table surfaces
- **Cool Mist** (`#F2F4F7`) — Subtle alternating section bands, table column headers, muted input wells, and hover row surfaces
- **Nordic Ink** (`#111827`) — Primary display headlines, key technical specifications, and primary body text (never pure `#000000`)
- **Graphite Muted** (`#525B6B`) — Secondary descriptions, technical footnotes, and navigation labels
- **Structural Hairline** (`#E4E7EC`) — 1px architectural grid lines, card outlines, and section dividers
- **Deep Mineral Teal** (`#0F5257`) — Singular primary brand accent for primary CTAs, active navigation indicators, selected filters, focus rings, and key certification highlights (saturation < 70%, strictly zero outer glow)
- **Mineral Deep** (`#0A3B3F`) — Primary button hover and active pressed state
- **Mineral Tint** (`#ECF5F5`) — Subtle badge fills, active sidebar item background, and technical icon containers
- **Semantic Status (Muted, Admin Only):** Verified Green (`#157F5E` on `#ECFDF5`), Amber Notice (`#B45309` on `#FFFBEB`), Critical Slate-Red (`#B91C1C` on `#FEF2F2`)

## 3. Typography Rules
- **Display & Headings:** `Manrope` (ExtraBold 800 / Bold 700) — Tight tracking (`-0.025em`), controlled editorial scale (`clamp(2.25rem, 4vw, 3.75rem)` for hero H1), hierarchy built through weight, spacing, and alignment.
- **Body Copy:** `Manrope` (Regular 400 / Medium 500) — Relaxed `1.6` line-height, maximum `65ch` measure for engineering specifications and articles.
- **Technical & Numeric Mono:** `JetBrains Mono` (Medium 500 / SemiBold 600) — Strictly applied to thermal conductivity values (W/m·K), temperature ratings, fire safety classes (`EN 13501-1 A1`, `CLASS 0`), SKUs, ROI figures, KPI counts, and timestamps with `tabular-nums`.
- **Banned:** `Inter`, generic serif fonts, gradient text overlays, and all-caps screaming headers.

## 4. Component Stylings
- **Buttons:** Clean `8px` (`ROUND_EIGHT`) corners. Primary CTA uses solid Deep Mineral Teal (`#0F5257`) with Pure White text and subtle hover darkening to `#0A3B3F` (no drop-shadow glow, no gradient). Secondary CTA uses `#FFFFFF` fill with 1px `#D0D5DD` border and `#111827` text. Minimum `44px` tap target height.
- **Cards & Modular Surfaces:** Pure Surface (`#FFFFFF`) with crisp `1px solid #E4E7EC` border and `8px` corner radius. Minimal whisper shadow (`0 1px 2px rgba(17, 24, 39, 0.04)`). Hover shifts border to `#0F5257` / `#CBD5E1` with gentle elevation. In dense admin views, prefer 1px horizontal dividers over nested card boxes.
- **Inputs & Sliders:** Clear label above input, optional helper or inline validation below. `8px` radius, `#FFFFFF` fill, `1px solid #D0D5DD`, focused `2px` ring in `#0F5257`. Interactive Energy Calculator sliders use clean architectural tracks with Deep Mineral Teal thumbs and JetBrains Mono live readouts.
- **Badges & Technical Tags:** Compact `4px–6px` rounded tags in `#ECF5F5` with `#0F5257` JetBrains Mono uppercase text for engineering certifications and product specs.
- **Admin Shell:** Fixed `240px` Pure Surface (`#FFFFFF`) left sidebar with `1px` right hairline divider; active nav item uses `#ECF5F5` fill, `#0F5257` icon/text, and a `3px` left accent bar. Sticky `60px` topbar with breadcrumb title, clean segmented `中文 / EN` switcher, and Live Site link.

## 5. Layout Principles
- **Storefront Grid:** `1360px` max-width centered container, CSS Grid architecture, generous vertical section rhythm (`96px–120px`).
- **Hero Architecture:** Asymmetric 12-column split (7-col editorial copy, certification line, single primary CTA + secondary catalog link; 5-col clean architectural product/facility photography with crisp technical metadata caption below — zero text overlapping photography).
- **Applications & Catalog:** Avoid generic 3-equal-card clichés; use architectural 2x2 bordered engineering matrices and structured specification cards displaying clear technical metrics.
- **Admin Cockpit:** 12-column responsive grid inside light `#FAFAFA` workspace; crisp 5-metric KPI strip with 1px dividers (no rainbow icon tiles), followed by an 8/4 split for Recent RFQ Pipeline Table and Quick Operations Panel.

## 6. Motion & Interaction
- Smooth hardware-accelerated transitions (`transform`, `opacity`, `border-color`) with `220ms` cubic-bezier / spring physics (`stiffness: 120, damping: 22`).
- Subtle image scale (`1.03`) on product card hover; clean skeletal shimmer loaders matching layout geometry instead of circular spinners.

## 7. Anti-Patterns (Strictly Banned)
- No dark navy backgrounds, no glassmorphism blur cards, no orange/neon button glows, no multi-color rainbow icon backgrounds.
- No emojis anywhere in UI labels or navigation.
- No pure black (`#000000`), no `Inter` font, no overlapping text over photos.
- No "Scroll to explore" prompts or bouncing scroll arrows.
- No fabricated vanity statistics or AI marketing clichés ("Elevate", "Next-Gen", "Unleash", "Seamless").
