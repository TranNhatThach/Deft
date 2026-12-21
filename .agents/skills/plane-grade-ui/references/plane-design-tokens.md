# DEFT Plane-Grade Design Tokens

Maps Plane's low-noise monochrome surface system onto DEFT's existing semantic domain tokens (`shared/types.ts`).

## 1. Surface & Neutral Hierarchy

| Token | Light Mode | Dark Mode (Plane-Inspired) | Purpose |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | `#0F1115` | Main app background |
| `--bg-sidebar` | `#F1F5F9` | `#14171D` | Left navigation rail |
| `--bg-surface` | `#FFFFFF` | `#181C24` | Cards, tables, peek drawers |
| `--bg-subtle` | `#F3F5FA` | `#1F2430` | Hover rows, input fills, secondary pills |
| `--border-hairline` | `#E2E8F0` | `#262B36` | `1px` crisp structural dividers |
| `--text-primary` | `#1E2233` | `#F1F5F9` | Headings, primary tabular figures |
| `--text-secondary` | `#475569` | `#A1A9B8` | Labels, metadata, nav items |
| `--text-muted` | `#7A8199` | `#6B7280` | Captions, timestamps, placeholders |

## 2. Brand & Semantic Budget Spectrum (`shared/types.ts`)

| Role | Hex | Usage Rule |
| :--- | :--- | :--- |
| Brand Primary | `#5B7FFF` (`#3E5FE0` hover) | Primary CTA, active focus rings, active nav accent |
| Safe (`< 50%`) | `#2FBF71` | Income text, safe progress indicator, subtle dot |
| Attention (`50–69%`) | `#FFC24B` | 50% threshold indicator & subtle tinted pill |
| Warning (`70–79%`) | `#FF9F40` | 70% threshold indicator |
| Critical (`80–99%`) | `#FF6B4A` | 80% burn-rate warning |
| Exceeded (`>= 100%`) | `#FF4D5E` | Over-budget alert & expense amount indicator |

> **Plane Craft Rule:** Keep 90% of pixels neutral (`--bg-canvas`, `--bg-surface`, `--border-hairline`). Reserve saturated colors strictly for primary actions and semantic budget thresholds.

## 3. Spacing, Radii & Typography

- **Web App Density:** `rounded-lg` (`8px`) for cards/panels, `rounded-md` (`6px`) for buttons/inputs/rows, `48px` top bar, `36–40px` dense table row height.
- **Mobile Touch Comfort:** `16–18px` card radius, `12px` button/input radius (`RADII` in `mobile-deft/src/constants/theme.ts`), min `44px` tap target.
- **Typography:** `Inter` / system sans-serif (`SF Pro`, `Roboto`) + `tabular-nums` on every financial figure (`1,500,000 đ`, `78.4%`).
