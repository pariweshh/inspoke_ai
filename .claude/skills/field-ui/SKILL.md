---
name: field-ui
description: "Use when building or restyling ANY UI for the voice-first property inspection app — screens, components, the voice-capture flow, and the read-back confirmation screen. Enforces a professional, clean, modern, field-optimized design system (mobile-first, sunlight-readable, WCAG AA) and the exact voice/confirmation UX. Trigger on any frontend, React, or Tailwind work in this project. Repo location: .claude/skills/field-ui/SKILL.md"
---

# Field UI — design standard for the voice-first inspection copilot

Apply this whenever you create or modify any user-facing screen or component in this app.
The goal is software that looks like a considered B2B product, not a framework default — and
that actually works in the field.

## Who uses this UI

A property/facilities inspector or manager, on a phone, walking a unit — often one-handed,
sometimes outdoors in bright light, occasionally wearing gloves, sometimes on weak signal.
Optimize for that reality, not for a desktop dashboard. Every decision below serves it.

## Design system — define these as tokens once (Tailwind theme / CSS vars), reuse everywhere

Never hardcode ad-hoc colors, sizes, or spacing in components. Pull from the tokens.

- **Spacing scale (only these):** 4, 8, 12, 16, 24, 32, 48 px. Default screen padding 16; section gaps 24.
- **Type scale:** base body 16px (never below 16 — it's the field-readability floor). Scale:
  12 (caption), 14 (secondary), 16 (body), 20 (subhead), 24 (title), 30 (screen title).
  Line-height 1.4–1.5 for body. One sans-serif system/Geist/Inter family; weights 400/500/600/700.
- **Palette (restrained):**
  - One primary (a confident, accessible blue or teal — e.g. ~`#1F6FEB`), with hover/active/disabled states.
  - Neutral greys for surfaces/text: a near-white background, white cards, a clear border grey, a high-contrast text grey (`#111`-ish) and a muted secondary text grey that still passes AA.
  - Semantic colors (used consistently, never decoratively):
    - severity: low = grey/blue, medium = amber, high = red.
    - priority: low/medium/high/urgent — same family, escalating saturation; urgent = red.
    - confirm = green/primary; cancel/destructive = red; both must read clearly in sun.
- **Radius:** one card radius (e.g. 12px) and one control radius (e.g. 10px). Don't mix many.
- **Shadow:** one subtle elevation token for cards; avoid heavy drop shadows.
- **Density:** generous. Field use beats compact; whitespace prevents mis-taps.

## Layout & component rules

- **Mobile-first, responsive.** Design the 360–430px phone view first; scale up gracefully.
- **Tap targets ≥ 44×44px** with ≥ 8px between interactive elements. Primary actions are full-width
  buttons pinned where a thumb reaches (bottom of the viewport on key screens).
- **High contrast, sunlight-readable.** Body text ≥ 4.5:1; large text ≥ 3:1. Avoid low-contrast
  grey-on-grey. Don't rely on color alone — pair severity/priority color with a label or icon.
- **One clear primary action per screen.** Secondary actions are visually subordinate.
- **No default-template look.** No unstyled shadcn defaults left as-is, no rainbow palettes, no
  centered-everything landing clichés. Make intentional type, spacing, and color choices.

## The voice experience — non-negotiable structure (3 screens)

1. **Capture screen.**
   - A large, obvious mic control with a clearly distinct **idle / listening / processing** state
     (color + motion + a text label like "Listening…"; never rely on a spinner alone).
   - A **live transcript** area that updates as the person speaks, so they trust it's hearing them.
   - Quiet helper text with the spoken pattern (e.g. "Say the unit, then each finding.").

2. **Read-back confirmation screen (the safety gate).**
   - Show the **resolved unit** (property + unit). If unresolved/ambiguous, show a clear chooser —
     never auto-pick.
   - List every parsed **finding** with its **severity chip**, and every **proposed work order**
     with a **priority chip** and its location. Make it skimmable at arm's length.
   - Two unmistakable actions: **Confirm** (primary) and **Cancel / re-dictate** (secondary).
   - **Nothing commits from anywhere except this explicit Confirm.** Confirmation is all-or-nothing
     in v1 — no per-item checkboxes.
   - Make destructive/irreversible feel deliberate: Confirm is a positive, weighty action.

3. **Result screen.**
   - Confirm success in plain language ("Inspection saved. 3 work orders created.") with a path
     back to start the next unit. Spoken confirmation accompanies the on-screen result.

## Accessibility (WCAG 2.1 AA — required, not optional)

- Semantic HTML (buttons are `<button>`, headings are headings, lists are lists).
- Visible focus states on every interactive element.
- All controls labelled; the mic and each voice state expose screen-reader text
  (e.g. `aria-live` region announcing "Listening", "Processing", "Ready to confirm").
- Color contrast meets AA at every state, including disabled and hover.
- Touch and keyboard both work.

## States — design them, don't leave them blank

- **Loading:** skeletons or a calm inline indicator with context, not a bare spinner on white.
- **Empty:** a helpful first-run prompt (e.g. "Start your first inspection") — never a blank screen.
- **Error:** plain-language message + a clear retry/next step; never a raw stack trace or silent fail.
- **Offline/weak signal awareness:** if a network action can't complete, say so plainly. (Full
  offline mode is out of v1 scope, but the UI must fail gracefully, not confusingly.)

## Anti-patterns (do not do)

- Committing any state-changing action without the explicit Confirm tap.
- Tiny tap targets, low-contrast text, or body type below 16px.
- Color-only severity/priority signalling.
- Framework-default styling shipped as-is; inconsistent radii/spacing/colors across screens.
- Spinners with no label as the only indication of voice state.
- Decorative use of the semantic colors (red/amber/green) outside their defined meaning.
