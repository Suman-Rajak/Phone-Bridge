# PhoneBridge UI

## Visual language

Use the shared React components in `apps/web/src/ui/` and the Tailwind theme in `apps/web/src/styles.css`. The look is "midnight": deep navy surfaces lit by an electric-blue horizon glow, glass bars, and pill-shaped controls. Dark is the main design; a matching light version (white with soft blue glows) follows the device setting until the visitor picks one with the sun/moon switch in the header, which is remembered on that device. The gallery can preview either theme explicitly.

| Role             | Light     | Dark      |
| ---------------- | --------- | --------- |
| Canvas           | `#f4f7ff` | `#040814` |
| Surface          | `#ffffff` | `#0b1326` |
| Subtle surface   | `#eef2fc` | `#121c36` |
| Text             | `#0a1330` | `#eef2ff` |
| Secondary text   | `#4a5677` | `#9ba8cc` |
| Border           | `#dbe2f2` | `#1e2a4d` |
| Action and focus | `#2450f0` | `#3361ff` |
| Accent text      | `#1c43d6` | `#8eacff` |
| Accent surface   | `#e7edff` | `#142352` |
| Glow             | `#4d7cff` | `#2f63ff` |
| Error text       | `#b42335` | `#ff9aa5` |
| Error surface    | `#fdecee` | `#3b1220` |

- Use the system sans stack for text and the system serif stack (`--font-serif`), in italic, only for the accent words of a display heading. Labels range from 12 to 14 px, body text from 14 to 18 px, tool headings 24 px, screen headings from 29 to 44 px, and the laptop home heading from 40 to 70 px with a soft vertical gradient.
- Lay out controls and content on a 4 px spacing grid. Buttons, tabs, chips and bars are pills; panels use 26 px radii. Primary actions are electric blue with a top highlight and a blue glow.
- Bars that float over content (the header, the phone tab bar, popovers) are glass: translucent surface with a backdrop blur. Cards stay opaque so text contrast is predictable.
- No screen scrolls as a long page on a laptop. The home page fits one screen; the paired app fills the window and each tool scrolls inside its own panel. Extra content (the demo, connection details) opens in a dialog or a header menu.
- Keep control hit targets at least 44 × 44 px. Use Lucide stroke icons with text or an accessible name. Mark redundant icons as decorative.
- Use 180 ms for small transitions and up to 340 ms for panel and tab motion. Remove decorative motion and spinner rotation when reduced motion is requested.
- Use labelled controls, visible focus, and WCAG AA contrast. Announce success and progress with status text. Explain what happened and give a next step after an error or permission denial.
- Camera overlays use shared green and amber tokens in both themes. Use a solid green outline for a page lock and a dashed amber outline for an estimated boundary. Pair each outline with written status.

## Shared components

Use Button for actions, Card for grouped content, and Status pill for short connection labels. Use Drawer for supplementary controls or Advanced connection details and Modal for actions that need a decision. Use Progress bar for measurable work, Spinner for indeterminate work, and Skeleton where a layout is known. Tabs change visible panels, while Segmented control chooses one setting. Use Empty state for a view with no content, Error state for a failed action, and Toast for brief feedback after success.

## Screens

| Screen              | Layout                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Laptop home         | One screen: a floating glass header (brand, Try the demo, Built with Codex, Browser check, status), the headline, the QR card with a soft blue glow, a three-step strip, and a privacy line. The demo opens in a dialog.                                                                                                                                                                                  |
| Laptop workspace    | A full-height app frame. The header holds pill tabs for Scan, Present and Clipboard & files, a Quick demo menu with progress, the connected-device chip with its code, and the status pill. The active tool fills the rest of the window and scrolls inside. The stage follows the tool open on the phone, and any tool can be picked on the laptop.                                                      |
| Phone shell         | A glass header, the tool heading with the verification code beside it, the workspace, and a floating glass tab bar whose active tab glows.                                                                                                                                                                                                                                                                |
| Scanner             | Camera preview and shutter on the phone. A page tray, page editor, and export controls on the laptop.                                                                                                                                                                                                                                                                                                     |
| Show on screen      | In Scanner, a switch opens a large stage above the tray. Arrow keys and thumbnails change pages. Fullscreen and Pop out isolate the displayed page. The phone offers Pause and Resume.                                                                                                                                                                                                                    |
| Presenter           | Slides, pointer and ink on the laptop. Speaker view, large previous and next buttons, and the laser control on the phone.                                                                                                                                                                                                                                                                                 |
| Drawing tablet      | The phone Draw tab (fourth in the tab bar) shows a pad shaped like the laptop surface, with the current slide behind it, four colour swatches, Fine and Bold widths, Undo and Clear. The laptop draws the ink live over the current slide, or on a white 16:9 whiteboard (from the Present card, the presenter’s Whiteboard button, or automatically when Draw opens with no slides), with Save as image. |
| Signing             | **Sign** in the scan page actions and **Sign a PDF** in the scanner header open a dialog. Capture shows a live white 3:1 preview while the phone switches itself to a “Sign here” pad. Placement shows the page with a dashed, keyboard-movable signature box, a round resize handle and the drawn-signature note. A placed signature shows on the page preview.                                          |
| Clipboard and files | Text and file actions near the incoming items. Use progress and cancel controls for transfers.                                                                                                                                                                                                                                                                                                            |
| Advanced            | A drawer opened from connection status. Connection details and a copy action stay in the drawer.                                                                                                                                                                                                                                                                                                          |
| Browser diagnostics | A capability table with display-only status pills. Show HTTPS guidance above the table and alternatives alongside unavailable features.                                                                                                                                                                                                                                                                   |
| Component gallery   | A development-only view of the shared components, with a system, light, and dark theme selector.                                                                                                                                                                                                                                                                                                          |

Review laptop and phone screenshots at 1440 × 900 and 390 × 844 before opening a UI PR. Also test the phone layout at 360 px without horizontal scrolling. Run axe on the relevant screens and overlays.

## Motion

Motion explains what changed and never blocks a task. The home page rises in with a short stagger; the QR card shows a faint scan line; switching tools glides the active tab pill to its new place (View Transitions) and rises the new panel in; menus pop open from their button; after pairing, the QR card morphs into the connection card. All of it stops under `prefers-reduced-motion`.
