# Record Wall

An interactive, full-viewport living room with a collection of 44 vinyl records. Browse illustrated covers, pull a sleeve from the ledge, and play a unique synthesized groove. Built with separate HTML, CSS, and vanilla JavaScript source files, using Vite for local development and optimized production builds.

## Get started

Use Node.js 18+ (a current supported LTS release is recommended) and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5173).

```sh
npm run build
npm run preview
```

The production build is written to `dist/`. Deploy that directory to any static web host. No backend, credentials, or environment variables are needed. For deployment beneath a URL subdirectory, run `npm run build -- --base=/your-path/`.

## Controls

| Action                 | Control                                              |
| ---------------------- | ---------------------------------------------------- |
| Browse covers          | Drag horizontally, scroll, or press Left / Right     |
| Focus a cover          | Click an unfocused cover                             |
| Pull a record          | Click the focused cover, a shelf spine, or Shelf     |
| Play / pause           | Click the disc or play button, or press Space        |
| Previous / next record | Player buttons or Left / Right while a record is out |
| Put a record away      | Click the sleeve, choose Wall, or press Escape       |
| Navigate buttons       | Tab / Shift+Tab, then Enter                          |

Audio starts only after a playback gesture. Switching records, returning a sleeve, or hiding the browser tab stops playback. The Klaus profile, weather, logout label, and notification icon are decorative scene content; there is no account or weather service. The clock uses the visitor's local time and refreshes every 15 seconds.

## Scene and implementation

- A 1600 × 893 canvas scales uniformly to cover the viewport. The room image and record ledge stay aligned.
- The wall interface is constrained to the visible portion of the photograph. Narrow layouts hide weather and notifications, simplify the player, and show only the shelf spines that fit.
- The collection contains the twelve supplied illustrated albums and 32 procedurally drawn SVG sleeves. Illustrations are followed by three plain albums, or two after every third illustration.
- Sleeve motion uses the Web Animations API; vinyl, tonearm, and equalizer use CSS. Interrupted animations are cancelled so rapid record changes remain consistent.
- Web Audio generates filtered vinyl noise, a three-note triangle pad, and a six-note sine arpeggio. Each shelf position changes the root, order, and tempo. No music recordings are bundled.
- Buttons have accessible names and keyboard focus rings. A polite live region announces record changes. Reduced-motion preferences disable transitions, unfolding, and spinning.

## Source layout

```text
index.html         Scene markup and accessible controls
src/styles.css     Styles, animation, responsive layout, and reduced motion
src/main.js        Rendering, interactions, sleeve animation, and Web Audio
src/data/albums.js  Album catalog and scene image paths
public/            Local profile photos
.prettierignore    Files excluded from source formatting
package.json       Vite commands and development dependency
package-lock.json  Reproducible npm dependency versions
.gitignore         Excludes generated files and local secrets
README.md          Setup, controls, architecture, and verification
```

The exported `DATA` object in `src/data/albums.js` holds the image URLs and album metadata. In `src/main.js`, `cover()` draws plain sleeves, `layout()` computes the responsive canvas, `pull()` / `putBack()` manage animation, and `audioStart()` / `audioStop()` own audio resources. Edit these directly; there is no application framework or runtime library.

## Assets and connectivity

The room and twelve illustrated covers use the exact Higgs image URLs from the supplied brief. The Klaus avatar uses the approved white–lilac background edit, bundled locally as `public/klaus-avatar-themed.png`. The original supplied photo is retained as `public/klaus-avatar.jpg`. Manrope and JetBrains Mono load from Google Fonts with system fallbacks. These resources require internet access and depend on their external hosts. Plain sleeves and audio are generated locally. Asset rights remain with their respective owners; confirm rights before public redistribution. No analytics, persistence, or third-party application scripts are included.

## Verification

Run `npm run format` to format the source or `npm run format:check` to check formatting without changing files.

Run `npm run build` to check that Vite can parse and bundle the application. For interaction QA, check desktop and narrow portrait viewports, drag / wheel / keyboard browsing, rapid shelf changes, play / pause, Escape return, resizing with a record pulled, and reduced-motion settings. Audio requires a browser with Web Audio support and an enabled output device.

Verified during implementation: production build; live image loading; sleeve pull; play-state toggle; next-record navigation; and return control. Auditory output and the full device matrix still require manual listening/device checks.
