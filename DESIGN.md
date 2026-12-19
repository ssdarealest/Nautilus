---
name: Nautilus
description: Responsive design tokens for the Vietnamese ledger
colors:
  background: "#F6F7F9"
  surface: "#FFFFFF"
  ink: "#131619"
  muted: "#555E69"
  primary: "#174DC1"
  selected: "#E7EFFF"
  on-selected: "#1241AA"
  income: "#077250"
  expense: "#B23142"
  dark-background: "#0C0D10"
  dark-surface: "#151619"
  dark-ink: "#F6F7F9"
  dark-muted: "#ACB2BC"
  dark-primary: "#9BBBFF"
  dark-on-primary: "#0E1A32"
  dark-selected: "#1C2A46"
  dark-on-selected: "#BFD4FF"
  dark-income: "#64DAB0"
  dark-expense: "#FF99A5"
typography:
  body:
    fontFamily: "Inter Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  balance:
    fontFamily: "Inter Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "clamp(1.875rem, 3cqw, 2.5rem)"
    fontWeight: 650
    lineHeight: 1.2
  section:
    fontFamily: "Inter Variable, Segoe UI, -apple-system, BlinkMacSystemFont, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 630
    lineHeight: 1.25
rounded:
  control: "8px"
  panel: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  nav-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.on-selected}"
    rounded: "{rounded.control}"
---

# Interface guidelines

The balance is the first number to read. Keep income, spending and goal reserves nearby, with short labels. Use the blue spiral for brand recognition. Give interactive controls a visible focus state and leave transaction text on the row surface.

## Layout

- Share the same rail width between navigation and the desktop workspace. Preserve equal gutters when the rail collapses. In the default layout, align the chart panels and the start of the lists below them.
- On phones, place quick actions below the balance. Keep the bottom navigation clear of safe areas. A long amount may wrap onto a separate line. Never shorten its digits to make a row fit.
- Keep the dialog heading and save action outside a long form's scrollable fields. Reserve space for the formatted amount before a preset is pressed. Check the expanded split editor with the keyboard open.
- Keep the settings frame steady across sections. Scroll the section body independently and reset its position on navigation.

## Type and interaction

Use Inter with tabular figures. Keep editable fields at least 16 px on phones. Target 44 px touch controls. Preserve keyboard focus through navigation and error recovery. Respect reduced motion and system appearance. Use a concise Vietnamese verb on actions.

Use an explicit sign and a label in addition to color. Distinguish comparison series with dashed lines or hatching. Provide exact values in a table, allow wide tables to scroll, and distinguish a missing date from a recorded zero.

The component layer lives in `apps/web/components/ui`. Keep the shadcn/ui primitives and their upstream license together. Use the shared semantic colors in `apps/web/src/style.css` and form metrics in `controls.css` before introducing a local override.

## Layout regression reference

These historical measurements compare beta snapshots in Chromium at 1845 × 956, in dark mode with the navigation expanded. They document the sample dashboard on December 18, 2026, in Vietnam time. Treat them as a regression reference, not fixed heights for other text sizes.

| Measurement | v0.10.0 | v0.11.0 |
| --- | ---: | ---: |
| Rail to workspace gap | 107 px | 0 px |
| Left and right balance gutters | 155 / 167 px | 40 / 40 px |
| Balance panel height | 264 px | 146 px |
| Chart bottom mismatch | 42 px | 0 px |
| Recent activity top | 903 px | 674 px |
| Budget list top | 945 px | 674 px |

Run the [browser checks](CONTRIBUTING.md) at mobile, tablet and desktop sizes. Check both orientations, dark and light appearance, large amounts, hidden balances, empty states and system font scaling. Capture only sample data. Test real keyboards and safe areas separately from browser emulation.
