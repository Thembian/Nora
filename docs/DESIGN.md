---
name: Thembian
description: Thembian brand and UI design system for NORA
---


# Thembian Design System

**Built on trust. Measured on impact.**

Layout and content reference: [lunar.app](https://lunar.app). Colour, type and logo: Thembian.
Take Lunar's structure and calm. Never copy its colours, logo, imagery or wording.
The Lunar patterns below are an interpretation. Confirm spacing and type sizes against live screenshots.

## 1. Rules for the agent

- Use these tokens for all UI. Never hardcode other colours.
- Use semantic tokens in components, not raw scale values.
- Balance: about 60% neutral, 30% navy, 10% orange.
- Orange is for primary actions and highlights. Text on orange is navy, never white.
- Never use `#FFAB4C` as text on a light background. Use `--color-accent-text`.
- Status colours always come with an icon or label.
- Do not redraw or recolour the logo. Use the supplied file.

## 2. What we take from Lunar

| Pattern | How Thembian applies it |
|---|---|
| One idea per section | A short headline, one supporting line, at most 3 points |
| Short, plain headlines | "Stay on top of your money" style: direct, sentence case |
| Product shown, not described | Real app screens or product photos next to the copy |
| Easy entry | One clear action in the hero, repeated near the end |
| Benefit lists | 3 short bullets that start with a verb |
| Plan comparison | Side-by-side cards, price first, "Everything in X, plus" |
| Trust block | Verifiable facts: certifications, security, customer numbers |
| Social proof, then FAQ | Real quotes, then collapsible questions |

## 3. Tokens

```css
:root {
  /* Brand */
  --navy-900: #01143F;
  --navy-700: #022169;
  --navy-500: #2F4FA3;
  --navy-300: #9AACE0;
  --navy-100: #E3E8F6;
  --orange-800: #8A4B00;
  --orange-700: #A35A00;
  --orange-500: #FFAB4C;
  --orange-300: #FFCB8F;
  --orange-100: #FFF0DE;

  /* Semantic, light */
  --color-bg: #F7F8FB;
  --color-surface: #FFFFFF;
  --color-border: #D9DDE8;
  --color-border-input: #7C859F;
  --color-text: #0B132B;
  --color-text-muted: #4A5575;
  --color-primary: var(--navy-700);
  --color-primary-hover: var(--navy-900);
  --color-on-primary: #FFFFFF;
  --color-accent: var(--orange-500);
  --color-accent-hover: var(--orange-300);
  --color-on-accent: var(--navy-700);
  --color-accent-text: var(--orange-700);
  --color-link: var(--navy-500);
  --color-focus: var(--navy-500);
  --color-header-bg: var(--navy-700);
  --color-on-header: #FFFFFF;

  /* Status */
  --color-success: #1E7F5C;
  --color-warning: #B7791F;
  --color-error: #C0392B;
  --color-info: #2563C9;
  --color-on-success: #FFFFFF;
  --color-on-warning: #0B132B;
  --color-on-error: #FFFFFF;
  --color-on-info: #FFFFFF;

  /* Shape and spacing */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-section: clamp(64px, 10vw, 128px);

  /* Type */
  --font-heading: "Jost", "Century Gothic", sans-serif;
  --font-body: "Inter", system-ui, sans-serif;
}

[data-theme="dark"] {
  --color-bg: #01143F;
  --color-surface: #022169;
  --color-border: #2F4FA3;
  --color-text: #F7F8FB;
  --color-text-muted: #9AACE0;
  --color-primary: var(--orange-500);
  --color-primary-hover: var(--orange-300);
  --color-on-primary: var(--navy-700);
  --color-accent-text: var(--orange-500);
  --color-link: var(--orange-300);
  --color-focus: var(--orange-500);

  /* Lighter status colours: the light-theme ones are hard to read on navy */
  --color-success: #5FCFA4;
  --color-warning: #F0B85A;
  --color-error: #FF8A7A;
  --color-info: #8AB4FF;
  --color-on-success: #0B132B;
  --color-on-warning: #0B132B;
  --color-on-error: #0B132B;
  --color-on-info: #0B132B;
}
```

## 4. Type

| Role | Font | Size | Weight | Line height |
|---|---|---|---|---|
| Display | heading | `clamp(2.5rem, 6vw, 4.5rem)` | 600 | 1.05 |
| H2 | heading | `clamp(2rem, 4vw, 3rem)` | 600 | 1.1 |
| H3 | heading | `1.5rem` | 500 | 1.25 |
| Lead | body | `1.25rem` | 400 | 1.5 |
| Body | body | `1rem` | 400 | 1.6 |
| Small | body | `0.875rem` | 400 | 1.5 |

Sentence case everywhere. Keep lines under 70 characters.

## 5. Layout

- Container: 1200px maximum, side padding `--space-6`.
- Section spacing: `--space-section`.
- Feature rows: two columns (copy and visual), alternating sides. Stack below 768px, copy first.
- Hero and closing section may be centred. Everything else is left aligned.
- Let whitespace separate sections. Use cards only for items people compare or choose.

```
Header        navy, logo left, links, one action right
Hero          headline, one line, button | product visual
Feature rows  copy | visual, then visual | copy
Statement     full-width navy band with one bold message
Trust         3 facts
Plans         comparison cards
Proof + FAQ   quotes, then accordion
Closing CTA   headline and button
Footer        navy
```

## 6. Components

| Component | Spec |
|---|---|
| Primary button | `--color-primary` bg, `--color-on-primary` text, `--radius-md`, 48px tall |
| Accent button | `--color-accent` bg, `--color-on-accent` text. One per screen |
| Secondary button | Transparent, 1px `--color-primary` border and text |
| Card | `--color-surface`, 1px `--color-border`, `--radius-lg`, `--space-6` padding |
| Input | `--color-surface`, 1px `--color-border-input`, 2px `--color-focus` outline on focus |
| Header | `--color-header-bg`, `--color-on-header` text, `--color-accent` active item |
| Highlighted plan | Card with 2px `--color-accent` border and a "Most popular" label |

In dark theme, primary and accent buttons look the same, so use only one of them per screen.
The header and footer stay navy in both themes.

## 7. Motion and accessibility

- Motion only in response to a user action, 150 to 250ms. Respect `prefers-reduced-motion`.
- Visible focus ring on every interactive element.
- Touch targets at least 44px.
- Text contrast at least 4.5:1.

## 8. Writing

- Say what the user gets, in plain words.
- Buttons name the action: "Get started", "Book a demo".
- Use only claims, numbers and quotes that are true and supplied.

## 9. Applying the system to NORA

This file is the source of truth for NORA visual design. Read it alongside [PRODUCT.md](PRODUCT.md) before changing a screen, writing interface copy, or making visual assets. The Lunar-inspired page sequence applies to marketing pages. For staff sign-in and the workspace, apply the principles for hierarchy, layout, copy, and accessibility to the existing workflows.

- Use the supplied [NORA mark](assets/nora-mark.png). Use original artwork or approved NORA product screens for illustrations. Keep real customer details and core banking data out of all imagery and screenshots.
- Use the semantic tokens in section 3 for new or revised UI. The current prototype styles still contain legacy values. When updating a screen, introduce any needed semantic tokens in its shared token stylesheet and reference them from components. Use [login base styles](components/login/styles/base.css) for sign-in and [workspace tokens](prototype/styles/tokens.css) for the workspace.
- Use navy for standard primary actions in light UI. Reserve the orange accent for one featured action per screen or for highlights. In dark UI, the primary action uses orange with navy text.
- Keep the existing desktop workspace rail and two-column sign-in layout. Verify UI changes at 1100 CSS pixels or wider, and check responsive layouts where the screen supports them.
- Use [sign-in components](components/login/styles/components.css) and [workspace components](prototype/styles/components.css) for shared controls. Preserve keyboard focus, selected and disabled states, and reduced-motion behavior.
- Keep staff workflows and demo behavior accurate in copy. Describe authentication, email delivery, and dispute handling as prototype behavior where those services are simulated.

### Review before handing off

Check semantic color use, typography, spacing, contrast, keyboard focus, status labels, logo use, and the accuracy of interface copy. For artwork, verify that it uses Thembian’s visual direction and contains no customer information.
