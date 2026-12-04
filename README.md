# dony Tools for Adobe After Effects

![dony Tools Preview](preview.png)

## Description

dony Tools is a comprehensive toolkit designed for Adobe After Effects, providing a suite of utilities to enhance your workflow and boost productivity. This extension includes modules for automating Twixtor Pro, managing anchor points, optimizing render settings, and setting up projects efficiently. Whether you're a beginner or an advanced user, dony Tools offers a range of features to streamline your After Effects experience.

## Current Version

**v4.2.0** - A Bottom Dock and Tools That Name What They Act On

For a detailed history of all changes, see the [Changelog](CHANGELOG.md).

## Installation

### For users: quick install (recommended)
Each [release](https://github.com/dony-aep/dony-tools-extension/releases/latest) includes a signed `.zxp`. It needs no debug mode and no registry keys.

1. Download and install the free [ZXP/UXP Installer by aescripts + aeplugins](https://aescripts.com/learn/zxp-installer/) (Windows and macOS).
2. Download `dony-tools-vX.Y.Z.zxp` from the latest release.
3. Close After Effects, then open the `.zxp` in the installer: drag it onto the window, or use **File > Open**.
4. Open After Effects and go to **Window > Extensions > dony Tools**.

> If the installer says no compatible application was found and marks After Effects as "Action required", Adobe's own installer needs the Creative Cloud desktop app running and signed in. You can still install without it: click **Install Anyway**. If that fails, open the installer's settings (gear icon), turn on **Install for current user only**, and install again.

### For users: manual install (zip)
1. Locate the Adobe After Effects CEP Extensions folder:
   - **Windows:** `%APPDATA%\Adobe\CEP\extensions` (or, system-wide: `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions`)
   - **macOS:** `~/Library/Application Support/Adobe/CEP/extensions` (or, system-wide: `/Library/Application Support/Adobe/CEP/extensions`)
2. Extract the release zip and copy the `com.donyaep.DonyTools` folder it contains into this directory.
3. Launch After Effects and open the extension via **Window > Extensions > dony Tools**.

> Install into one folder, not both. After Effects loads every extension folder it finds, and two copies of the same extension share one ExtendScript global space, which produces errors that come and go.

> Unsigned builds require enabling CEP debug mode once. On Windows, double-click `Add Keys.reg`, included in the release zip, or run:
> ```
> reg add "HKCU\Software\Adobe\CSXS.11" /v PlayerDebugMode /t REG_SZ /d 1 /f
> ```
> On macOS, in Terminal:
> ```
> defaults write com.adobe.CSXS.11 PlayerDebugMode 1 && killall cfprefsd
> ```

### For developers (build from source)
Requires **Node.js 20.19+ or 22.12+** (Vite requirement).

```bash
npm install        # install dependencies
npm run dev        # start the Vite dev server (browser preview)
npm test           # run the test suite
npm run build      # type-check + production build to dist/
npm run deploy     # build + copy to %APPDATA%\Adobe\CEP\extensions (local install)
npm run package    # build + zip dist/ into releases/ for distribution
npm run sign       # build + signed .zxp in releases/ (needs ZXPSignCmd and a certificate)
```

## Main Features

### The panel

-   The four tools sit in a dock at the bottom of the panel. The open tool shows its name; hover or focus the others to see theirs and their shortcut. From 480 px wide, every tool shows its name.
-   Keys **1** to **4** switch tools while the panel has focus.
-   The header says what the tool will act on: the selected layer and its length, how many layers are selected, or the active comp.
-   Each tool keeps its main button at the bottom, in view while the rest scrolls. When the button can't be used, the line under it says why.
-   Number fields change by dragging their label, like the hot text in the timeline. The arrow keys step them by 1, or by 10 with Shift.
-   The **i** button at the end of the dock shows the version and always reports the update status: checking, up to date with the check time, a new version alongside yours, or a failed check. You can check again or download the update, and open the website and the documentation.

### Twixtor

-   Precomposes the selected layer and applies Twixtor Pro with your speed, source frame rate and quality settings.
-   One click sets the speed to 10, 25, 50 or 75 %, and the panel shows how long the whole clip runs at that speed. The layer itself keeps its length.
-   Copies the layer's own frame rate into **Source rate** with one click.
-   The four Quality controls are always visible below Timing, with short values in the fields and full names in the menus.
-   With several layers selected, applies to all layers with frames, each in its own precomp, or only to the first selected layer if you turn that off. Shows a warning and skips layers referenced directly by `thisComp.layer(...)` expressions in the same composition.
-   Warns at the top when Twixtor Pro is missing or older than version 5.

### Anchor Point

-   Shows the selection's bounds in a fixed 16:9 box with the nine handles After Effects shows in the viewer, so the section keeps its height when the selection changes. Click a handle to move the anchor point there, or use the arrow keys and Enter.
-   With several layers, the handles use the combined bounds of all of them.
-   An X and Y offset is added to the point you pick. Positive X moves right, positive Y moves up.
-   **Center anchor** puts the anchor point back in the middle of each layer without moving it on screen.

### Render

-   Pick an output module from your templates, with search. The panel remembers the last one you picked.
-   **Queue** adds the active comp to the render queue with that module and asks where to save the file. It can start rendering right away.
-   Reload the module list from After Effects and see whether it changed or was already up to date, or open the file where it is saved.

### Setup

-   **Quick setup:** pick 16:9 (1920×1080), 1:1 (1080×1080) or 4:3 (1440×1080). The panel lists what it will create, five folders (Comps, Main Comps, Materials, Clips, Episodes) and three 1-minute comps at 30 fps, and the button below creates them. Folders that already exist are reused.
-   **Custom setup** opens inside the panel:
    -   Width and height, with a button that swaps them and a list of common resolutions.
    -   Frame rate, and the duration as `h:mm:ss`.
    -   The comps, each with its name and folder. A counter adds or removes them.
    -   The project folders, which you can rename, add or remove.
    -   Saved presets: picking one loads it, the bin deletes it, and the save button next to **Create setup** stores the current settings under a name. A link opens the presets file.

## Usage

1. Open Adobe After Effects and go to **Window > Extensions > dony Tools**.
2. Pick a tool in the dock at the bottom, or press 1 to 4.
3. Select the layers or open the comp the tool should act on. The header confirms what it found.
4. Adjust the settings and press the tool's main button at the bottom. If it is disabled, the line under it says what is missing.
5. The panel's flyout menu (the three lines at the top right) refreshes the extension or opens the documentation.

## Notes

-   The extension automatically saves output module settings and custom presets to JSON files in your user documents folder under  `Adobe/dony Tools Data`.
-   The responsive design ensures the extension works well at various panel sizes and screen resolutions.
-   All dropdown menus (presets, resolutions, FPS values, and output modules) include search functionality for quick access.

## Compatibility

This extension requires **Adobe After Effects 2022 (version 22.0) or later**, up to After Effects 2026. It runs on CEP (Common Extensibility Platform) 11 / Chromium 88.

> **Upgrading from 3.x:** version 4.0.0 raised the minimum from After Effects CC 2018 and changed the extension's bundle id to `com.donyaep.DonyTools`. Delete the old `com.dony.tools` folder from your CEP extensions directory and restart After Effects once, or you will see two dony Tools panels.

> **Note:** Adobe is gradually migrating from CEP to UXP. CEP is still fully supported in After Effects 2026, but may be retired in future versions.

## Support

If you need help or want to provide feedback, you can contact me here:

[https://donyaep.vercel.app/](https://donyaep.vercel.app/)

Enjoy using dony Tools and enhance your After Effects workflow! :>
