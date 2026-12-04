# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [4.2.0] - 2026-12-04

A new layout. The tools move from the side rail to a dock at the bottom, each tool keeps its
one main button in view, and the panel says what it is about to act on before the click.

### Added

- The header shows what the open tool will act on: the selected layer and its length, the
  number of selected layers, or the active comp. The panel reads it when the pointer comes
  back from the timeline, when a tool opens and after each action. The layer's icon identifies
  its type: footage, precomp, solid, null, adjustment, text, shape, camera or light.
- Twixtor: one click sets the speed to 10, 25, 50 or 75 %, the panel shows how long the whole
  clip runs at that speed (the layer itself keeps its length), and a link copies the layer's
  own frame rate into Source rate.
- Anchor point draws the selection's bounds with the nine handles After Effects shows in the
  viewer and marks where the anchor point is now. The selector keeps a fixed 16:9 shape, so
  changing the selection no longer changes the section's height or moves the offset fields.
- Number fields change by dragging their label, like the hot text in the timeline. The arrow
  keys step them by 1, or by 10 with Shift.
- Keys 1 to 4 switch tools while the panel has focus. Each tool's tooltip shows its key.
- Render remembers the last output module you picked. Reloading the module list tells you
  whether it changed or was already up to date.
- Custom setup swaps width and height with one button, takes the duration as a single
  `h:mm:ss` field, and lists the comps with their names and folders, grown or shrunk with a
  counter.

### Changed

- The tools sit in a dock floating at the bottom of the panel instead of a rail on the left,
  so the controls get the rail's 44 px of width back. The open tool shows its name in the
  dock, and from 480 px every tool does.
- About is a popover at the end of the dock, with the version, the update status and the
  links. It always shows the update status: checking, up to date with the check time and a
  link to check again, a newer version alongside the one you have and a download button,
  or a failed check with a link to retry. A dot on its icon says when a newer version is out.
- Each tool keeps its main button at the bottom, in view while the rest scrolls. When the
  button cannot be used, the line under it says why, for example "Select a layer in the
  timeline", instead of a warning after the click.
- Twixtor warns at the top of the tool when the plugin is missing or older than version 5,
  and the button stays off until it is fixed. The four Quality controls are always visible
  in compact rows in a docked panel and in two columns at wider sizes.
- Twixtor is unavailable for layers without frames (null, adjustment, camera and light), and
  the panel explains why it cannot be applied.
- With several layers selected, Twixtor applies to the ones with frames by default. The
  button counts those layers and the panel explains when it will skip part of the selection.
- Anchor point's Reset anchor is now Center anchor, the name of what it always did. The
  offset says which way it moves.
- Render names the comp it will queue on its button, and the module list file opens from a
  link instead of a full-width button.
- Setup: picking a shape no longer creates the project at once. The panel shows the folders
  and comps it will make, and the button below creates them.
- Custom setup opens inside the panel instead of over it. Picking a saved preset loads it
  without a separate Load step, and saving a preset asks for its name in a small popover.
- Notices appear under the tool's header instead of at the bottom, where they covered the
  main button.
- Icons are drawn with Lucide.

### Fixed

- Twixtor skips layers targeted by direct `thisComp.layer(...)` expressions in the same
  composition and names them in a warning so the references stay intact.
- The anchor selector centers each square handle on its target, so the anchor marker lines
  up with the handle when the anchor is on that point.
- The 4:3 quick setup makes 1440×1080 comps. It made 1600×1080, which is about 3:2.
- With several layers selected, Anchor point puts every layer's anchor on the box the layers
  form in the viewer at the current time, and no layer moves on screen. The box used to join
  each layer's own source rect at frame 0 and ignore position, scale, rotation and parents,
  so two 100×100 solids 400 px apart made a 100×100 box and the anchors landed in unrelated
  places. The offset now counts comp pixels in this case. For 3D layers the box leaves out
  the camera's perspective.
- Moving the anchor of a 3D layer rotated in X or Y, or with an orientation, keeps it in
  place on screen. The position was corrected for Z rotation and scale only.

## [4.1.1] - 2026-11-19

### Fixed

- The text displays in Google Sans when the panel is installed for all users, in
  `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions`, which is where the aescripts ZXP
  Installer puts it. The bundle built its font URL when the panel opened, and the parentheses
  in that path made the browser drop it, so the text fell back to the system font. The styles
  now ship in their own `style.css` with relative URLs.

## [4.1.0] - 2026-09-18

Two bugs kept the panel from working at all on macOS. Tracking them down turned into a look
at everything else it was doing more often than it needed to.

### Fixed

- The panel no longer opens black in After Effects 2022 for macOS. CEP loads it from
  `file://`, and a `<script type="module">` read from there arrives with an empty MIME type,
  so the engine drops the bundle without saying anything. The build ships a classic deferred
  script now.
- Buttons, tabs and lists respond to the mouse on macOS. That runtime declares `PointerEvent`
  but never fires one from a real mouse, and in a production build `react-aria-components`
  listens for nothing else, so no click in the panel reached anything. A fallback re-emits
  `pointerdown` and `pointerup` from the mouse events and switches itself off as soon as the
  engine sends a native one, which leaves Windows untouched.
- The release zip extracts correctly on macOS. It was built with a compressor that writes
  Windows path separators, and macOS unpacked it as loose files called `CSXS\manifest.xml`.
- The zip no longer carries `.debug`, which was opening the remote debugger on port 8089 on
  every install. Diagnostic builds still get it, through `npm run package -- --with-debug`.

### Changed

- Every action used to cost two trips into the scripting engine, one for the tool and one to
  pick up the notices it had queued. After Effects stops drawing and stops responding for the
  length of each, so the second trip was a freeze nobody asked for. Moving the anchor point
  cost four, because it first sent the offsets to the host to be checked, after the panel
  had already checked them. Each action is a single trip now.
- Twixtor detection leaves much less behind. It used to create a composition and a solid,
  apply the effect and delete it all again on every visit to the tab, which added undo steps,
  left an empty Solids folder in a new project and marked the project as modified. Without
  Twixtor installed, the panel now reads the list of effects After Effects has loaded and
  creates nothing. With Twixtor the check still has to apply the effect, because that list
  does not say which version you have, but it runs once per panel session as a single undo
  step and removes the Solids folder it created. The project still shows as modified.
- Toasts stopped re-rendering the panel. One entering and leaving used to rebuild every tab,
  the modal and the hooks, three times over.
- The About tab checks GitHub once per session instead of on every visit, and gives up after
  eight seconds rather than sitting on "checking" indefinitely.

### Added

- Releases now include a signed `.zxp`. Open it with the free ZXP/UXP Installer and that is
  the whole install: no debug mode, no registry key. The zip is still published for anyone
  who would rather copy a folder, and it now carries `Add Keys.reg` beside a folder named
  after the extension id.

## [4.0.0] - 2026-08-11

A rebuild around two goals: the panel should never interrupt After Effects, and it
should read as part of it rather than as an app running inside it. Nearly
everything below follows from one or the other.

### Breaking

- **Minimum version is now After Effects 2022 (22.0).** The 3.x manifest claimed CC 2018, but the panel already relied on browser features no runtime that old provides. The declared floor now matches what the code actually needs.
- **Bundle id is now `com.donyaep.DonyTools`.** After Effects treats this as a new extension: delete the old `com.dony.tools` folder from the CEP extensions directory and restart After Effects once. Saved presets survive the change.

### Nothing the panel does can block After Effects

- Every message that used to go through the host's `alert()` and `confirm()` is shown in the panel instead. A modal raised from the scripting engine holds After Effects hostage until someone dismisses it.
- Anything the user types — preset names, output module templates, folder names — is escaped before it reaches ExtendScript. A single quote used to produce a malformed script, and After Effects answers that with exactly the kind of blocking dialog above.
- Undo groups close exactly once, even when something above them throws; one host function had six ends for two begins. Host failures are reported now, instead of leaving buttons that silently do nothing.

### It reads as part of After Effects

- The panel takes its greys from the host's own theme and follows the brightness slider live, instead of painting a fixed black. Every level is solved for a contrast ratio against the surface it sits on rather than picked by eye — and the suite now proves the ramp holds for any grey the host could report, not just the four it does.
- Strictly monochrome: state reads through icon, weight and luminance, never hue. The exception is selection, which adopts the host's own highlight colour, so a selection here matches every other selection in the app.
- Controls are flat — the fill identifies them, not an outline. This is a deliberate departure from WCAG 1.4.11, which asks 3:1 of a control boundary: unreachable for a filled control on a near-black panel without turning the whole UI mid-grey. `tokens.css` records the trade-off and the two values that restore the outlined look.

### Navigation shaped for a docked panel

- A rail of tools replaces the home screen. Everything sits one click from everything else; the hub cost two clicks to reach a tool and a third to leave it, which is the wrong shape for a panel used in short bursts beside the comp.
- The layout answers the panel's width: compact below 300px, labels beside their controls at 380px, the rail opening out to name its tools at 480px. After Effects ignores the manifest MinSize once a panel is docked, so the real range is whatever the user drags it to.

### Foundations

- A token layer and shared primitives — `Button`, `Icon`, `Section`, `Toggle`, `ValueField`, `Dropdown` — replace styles that had been copy-pasted across five tabs.
- Fonts and icons ship with the panel. Opened without a network connection, 3.x fell back to a system font and drew every icon as its literal ligature name.
- Logic that needs no screen — preset matching, setup conversions, escaping, the colour ramp — moved to `src/lib` under 84 tests.
- CEP baseline modernised: CSInterface v11, CSXS 11 manifest, `chrome88` build target.

### Fixed

- Text sat below WCAG AA throughout: section titles and captions measured 2.14:1 where 4.5:1 is required. Ink clears 4.5:1 wherever it carries text, and the suite fails if that stops being true.
- The keyboard focus indicator was a 1px outline at 40% opacity. It is a 2px ring now, on every control, and text fields carry it inside their own frame instead of floating it outside.
- The layout was calibrated against a 350px panel; docked panels are commonly 270px or narrower, where paired fields collapsed and option text ran past the panel edge.
- The host reused its namespace across loads, so functions removed in a newer version stayed callable until After Effects was restarted.
- The 4:3 quick setup claimed 1440×1080; it creates 1600×1080.
- Animations respect `prefers-reduced-motion`.

## [3.0.0] - 2026-02-14

### Added

- Full migration to React 19 + TypeScript + Vite build system, replacing the legacy JSX/HTML-based architecture.
- React Aria Components for accessible, headless UI primitives (buttons, dropdowns, modals, checkboxes).
- CSS Modules per component for scoped, collision-free styling.
- Twixtor Pro effect controls: Speed %, Input Frame Rate, Motion Vectors, Image Prep, Frame Interp, and Warping dropdowns with correct values for Twixtor v5–v8.
- Twixtor plugin detection system that verifies installation and v5+ property compatibility on tab load.
- Twixtor info bar displaying plugin status (compatible, incompatible, or not found) at the bottom of the Twixtor tab.
- Hover tooltips (`title`) and `aria-label` attributes across all interactive elements in every tab, header, and modal for improved accessibility.
- `aria-label` support in the reusable Dropdown component.
- Home dashboard with stack navigation replacing the traditional tab bar for improved discoverability.
- Batch Twixtor mode to apply the effect to all selected layers simultaneously via a checkbox toggle.
- Confirmation dialog when saving a preset with an existing name to prevent accidental overwrites.
- Interactive folder add/remove list in Custom Setup replacing the plain textarea input.
- Error Boundary component that catches React crashes and displays a fallback with Reload/Dismiss options.
- Global React Context (`AppProvider` + `useApp()` hook) for centralized extension state management.
- Dynamic version display sourced from `package.json` via Vite build-time injection.

### Changed

- Complete UI redesign with monochrome "Darkroom" aesthetic: #0c0c0c backgrounds, muted text, subtle borders, Google Sans typography.
- Flat, borderless section layouts with divider-based visual separation replacing card-style panels.
- Tab bar replaced with Home dashboard + stack navigation pattern (Home → Feature → Back button).
- Responsive panel-first layout system using flex/container queries instead of `@media` breakpoints.
- CustomSetupModal fully redesigned with improved layout, preset management, and comp name customization.
- Dropdown component upgraded with search functionality, popover positioning, and keyboard navigation.
- All components restructured into modular folder architecture (`components/tabs/`, `components/ui/`, `components/modals/`).
- Build target set to Chrome 57 for CEP 8 / After Effects CC 2018+ compatibility.
- All PNG icons replaced with Google Material Symbols Outlined (weight 200, FILL 0) for a unified icon system.
- Anchor Point tab icons changed from static PNG images to Material Symbols directional arrows.
- Increased border-radius design tokens for a softer, more modern look (`--radius-sm: 8px`, `--radius-md: 12px`, `--radius-lg: 16px`).
- Refined button and control sizing in Custom Setup modal for consistent visual alignment.

### Fixed

- Fixed `__detect__` solid orphan left in After Effects project after Twixtor plugin detection (added cleanup in `finally` block).
- Fixed misaligned button sizing in Custom Setup modal for composition and folder row controls.

## [2.0.1] - 2025-04-09

### Added

- JSON polyfill for improved stability and compatibility with different AE environments.
- Refresh button in the Custom Setup modal's "Load Preset" section to manually reload presets from the JSON file.
- Panel Flyout Menu with options to refresh the extension window and open the documentation website.
- Visual feedback (check icon and "Loaded" text) to the "Load Preset" button for 2 seconds upon successful loading.

## [2.0.0] - 2025-03-20

### Added

- Modern responsive interface with dark theme and custom tooltips.
- Tabbed interface for better organization of tools.
- Improved dropdown menus with search functionality for presets, resolutions, FPS values, and output modules.
- Custom project setup with ability to name compositions and assign to folders.
- Responsive design for various panel sizes.

### Changed

- Complete migration from JSX script to a full-featured CEP extension.
- Enhanced user experience with intuitive controls.
- Maintained all functionality from previous versions with significant UI improvements.

## [1.2.0] - 2025-02-20

### Added

- Render Settings Tab: Button to easily access output modules settings location.
- Setup Tab: Button to access project presets location.

### Changed

- All Tabs: Improved responsive design for better window resizing.
- Anchor Point Tab: Reorganized controls into a vertical layout with titled sections.
- About Tab: Enhanced information panel organization.

## [1.1.0] - 2025-01-31

### Changed

- Setup Tab: Replaced text buttons with icon buttons for 16:9, 1:1, and 4:3 preset setups.
- Setup Tab: Adjusted button sizes for better visual consistency.
- About Tab: Improved UI for better readability and user experience.
- Twixtor Pro Tab: Improved the efficiency of keyframe placement for the "Speed %" property.

## [1.0.1] - 2025-01-08

### Fixed

- Issue where output modules wouldn't load correctly after restarting After Effects.

### Changed

- Improved JSON formatting for better reliability.

### Removed

- Unnecessary JSON sanitization.

## [1.0.0]

### Added

- Initial release with a full suite of tools.
- Twixtor Pro automation for speed adjustments.
- Anchor point management with quick positioning and offset controls.
- Render queue optimization with output module selection and auto render.
- Project setup utilities with preset and custom configurations.

[Unreleased]: https://github.com/dony-aep/dony-tools-extension/compare/v4.2.0...HEAD
[4.2.0]: https://github.com/dony-aep/dony-tools-extension/compare/v4.1.1...v4.2.0
[4.1.1]: https://github.com/dony-aep/dony-tools-extension/compare/v4.1.0...v4.1.1
[4.1.0]: https://github.com/dony-aep/dony-tools-extension/compare/v4.0.0...v4.1.0
[4.0.0]: https://github.com/dony-aep/dony-tools-extension/compare/v3.0.0...v4.0.0
[3.0.0]: https://github.com/dony-aep/dony-tools-extension/compare/v2.0.1...v3.0.0
[2.0.1]: https://github.com/dony-aep/dony-tools-extension/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/dony-aep/dony-tools-extension/compare/v1.2.0...v2.0.0
[1.2.0]: https://github.com/dony-aep/dony-tools-extension/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/dony-aep/dony-tools-extension/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/dony-aep/dony-tools-extension/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/dony-aep/dony-tools-extension/releases/tag/v1.0.0
