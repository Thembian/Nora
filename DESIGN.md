---
name: NORA
description: Northbridge disputes and decision platform mockup
colors:
  navy: "#072462"
  navy-deep: "#04163d"
  accent: "#f6a64c"
  accent-ink: "#9a4a00"
  accent-soft: "#fff8eb"
  bg: "#f3f5f9"
  surface: "#ffffff"
  surface-2: "#f8fafc"
  border: "#dde3ed"
  border-strong: "#c0cad9"
  ink: "#0f172a"
  muted: "#526075"
typography:
  workspace-heading:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "19px"
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
  small:
    fontSize: "0.8125rem"
  label:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.surface}"
    padding: "7px 14px"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.navy-deep}"
    padding: "7px 14px"
  status-tag:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-ink}"
    padding: "2px 7px"
  card:
    backgroundColor: "{colors.surface}"
    padding: "18px 20px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "8px 10px"
---

# NORA design system

## Overview

Dark navigation and workflow panels frame light cards and tables. Keep the NORA mark, sign-in photograph, and workflow traces.

## Colors

Sign-in tokens live in `components/login/styles/base.css` and workspace tokens in `prototype/styles/tokens.css`. Use navy for primary actions and amber for active stages.

## Typography

Use IBM Plex Sans for copy, IBM Plex Mono for IDs, rules, and metrics, and Newsreader for workspace headings.

## Layout

The desktop layout starts at 1100 CSS pixels. A vertical navigation rail frames the workspace, and the sign-in screen uses two columns.

## Elevation & Depth

Use shared shadows for cards, dialogs, and toasts.

## Shapes

Use square corners, crisp borders, and navy or amber card accents.

## Components

Use `components/login/styles/components.css` for sign-in controls and `prototype/styles/components.css` for workspace controls. Preserve focus, selected, disabled, and reduced-motion states.
