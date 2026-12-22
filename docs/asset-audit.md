# Image and Icon Audit

Audit of static image and icon assets under `public/` and `src/app/`.

## Findings

- `public/file.svg`, `public/globe.svg`, and `public/window.svg` were unused
  Next.js starter icons. No route, component, manifest, or test referenced
  them, so they were removed.
- The app icon and Apple icon are served by the App Router from
  `src/app/icon.svg` and `src/app/apple-icon.svg`. Both are small vector files
  and are declared in the root metadata and web manifest.
- There are no raster images in `public/`. No image optimizer configuration is
  needed.
- `public/sw.js` and `public/session-worker.js` are scripts, not image assets,
  and are out of scope for this audit.

## Manual verification

1. Check `public/` contains only the service-worker scripts.
2. Confirm `grep -R "file.svg\|globe.svg\|window.svg" src docs tests` returns
   no matches.
3. Open the app and confirm `/icon.svg` and `/apple-icon.svg` load from the
   root metadata and manifest.
