---
name: B401 Robotics Laboratory
description: Blueprint editorial design system for robotics and intelligent systems research
colors:
  primary: "#18181b"
  primary-dark: "#f4f4f5"
  neutral-bg: "#f1f5f9"
  neutral-bg-dark: "#09090b"
  surface: "#ffffff"
  surface-dark: "rgba(255, 255, 255, 0.04)"
  surface-raised: "#ffffff"
  surface-raised-dark: "#18181b"
  border-hairline: "#e4e4e7"
  border-hairline-dark: "rgba(255, 255, 255, 0.1)"
  fg: "#18181b"
  fg-dark: "#f4f4f5"
  fg-muted: "#52525b"
  fg-muted-dark: "#d4d4d8"
  fg-meta: "#52525b"
  fg-meta-dark: "#a1a1aa"
  danger: "#dc2626"
  danger-dark: "#f87171"
typography:
  display:
    fontFamily: "Archivo, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 4.5rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Archivo, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Work Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.16em"
rounded:
  none: "0px"
  sm: "2px"
  md: "4px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
    padding: "12px 24px"
  button-primary-hover:
    backgroundColor: "#27272a"
  button-primary-dark:
    backgroundColor: "{colors.primary-dark}"
    textColor: "{colors.primary}"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.fg-muted}"
    rounded: "{rounded.none}"
    padding: "4px 10px"
---

# Design System: B401 Robotics Laboratory

<!-- impeccable:design-map -->
Name: B401 Robotics Laboratory
Colors: primary: primary #18181b; neutral: neutral-bg #f1f5f9; danger: danger #dc2626; neutral: surface #ffffff; neutral: border-hairline #e4e4e7
Fonts: Archivo (display, headline, title); Work Sans (body); JetBrains Mono (label)
Spacing: xs 4px, sm 8px, md 16px, lg 24px, xl 32px, 2xl 48px, 3xl 64px
Radius: none 0px, sm 2px, md 4px, full 9999px
North Star: "The Robotics Blueprint"
Rules:
- The Zero-Gradient Rule. Gradients are strictly forbidden across backgrounds, text, and buttons.
- The Functional Color Rule. Chromatic color may never be used for decoration.
- The Metadata-Only Kicker Rule. Section headings stand alone; no kicker or eyebrow may sit above a section heading (with the single sanctioned exception of the home hero banner).
- The Solid Heading Rule. Display headings remain solid high-contrast foreground color; secondary muted words are reserved only for deliberate secondary sub-phrases (`.fg-muted`).
- The Hairline Boundary Rule. Never separate flat content blocks with shadow elevation; always delineate boundaries with a 1px solid hairline border.
Elevation:
- Resting Surfaces: No box shadow (box-shadow: none).
- Interactive Hover State: Restrained translate lift (transform: translateY(-2px)) with crisp easing; no heavy diffuse glow.
- Floating Overlays (Modals & Nav): Restrained structural shadow backed by a dimmed backdrop blur (--backdrop-scrim with backdrop-filter: blur(4px)) to preserve readability over background content.
Don't:
- Don't use purple, indigo, cyan, or rainbow gradient fills on buttons, backgrounds, or text.
- Don't introduce bubbly rounded pill buttons or high-radius cards.
- Don't apply heavy diffuse drop shadows, glows, or `filter: blur(...)` entrance keyframes to cards, logos, or sections.
- Don't use functional UI text below `11px` or body prose/chips below `12px`.
- Don't gate touch controls behind non-touch `sm:` hover classes; gate hover-only reveal on `@media (hover: hover) and (pointer: fine)`.
- Don't use color decoratively; reserve chromatic red exclusively for error conditions and alerts.
- Don't omit dark mode support or WCAG AA contrast verification for any new component or view.
Map: src/react-dialog.d.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
