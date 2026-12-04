# Health Management — Visual Art Direction v1

## Purpose
Every visual asset should explain a real part of the Health Management experience. Avoid unrelated stock imagery, generic AI motifs, decorative medical claims, or visual elements that imply diagnosis or continuous patient monitoring.

## Visual language
- **Palette:** deep navy for structure, teal/mint for health systems, restrained warm accents for food and movement, pale neutral backgrounds.
- **Illustration style:** custom vector artwork with rounded geometry, soft depth, clear silhouettes, restrained gradients and fine connecting lines.
- **Composition:** one obvious focal point, balanced negative space, consistent line weight, legible details at desktop and mobile sizes.
- **Motion:** slow and subtle only; respect prefers-reduced-motion.
- **Accessibility:** meaningful SVG title and desc for informative illustrations; aria-hidden=true only for decorative artwork.
- **Truthfulness:** diagrams must reflect the actual product workflow. Do not imply diagnosis, treatment, cloud storage of patient histories, continuous monitoring, or clinical AI where those capabilities are not provided.

## Visual asset map
| Page / asset | Visual purpose |
|---|---|
| Homepage hero | Human body as an integrated system, with nutrition, sleep, movement and environment as connected daily inputs |
| Marketplace hero | A balanced bowl of recognisable whole foods, communicating practical food choices |
| Fitness — Strength | Controlled resistance and stable movement form |
| Fitness — Control | Balance, coordination and body control |
| Fitness — Power | Acceleration, force and speed |
| images/how-it-works.svg | One-off information and consent, secure operator relay, general wellness summary, response returned |

## Pages intentionally without decorative hero illustrations
Login, signup, contact, assessment and legal pages are task-focused. Their priority is readable forms, clear consent and privacy information, and low distraction. Do not add imagery just to fill space.

## Implementation notes
- Prefer bespoke SVGs for diagrams and illustrations that need to remain crisp, lightweight and editable.
- Keep shared styling in assets/css/site-visual-layer.css; homepage-specific styling belongs in assets/css/home-visual-refresh.css.
- Keep the same art direction when adding new images. Product photography, if introduced later, must show the actual product and packaging rather than a generic substitute.
- Test mobile cropping, text contrast, reduced-motion behavior and browser rendering before declaring a visual change production-verified.