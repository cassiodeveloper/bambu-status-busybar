# Build, test and package BambuStatus

## Prerequisites

Use **Node.js 24** and npm. Node 26 is not a supported target for the official template used here. On Windows, use PowerShell rather than Git Bash so the CLI's archive step handles Windows paths correctly.

Work from the project root containing `package.json`, `src/` and `companion/`.

## Build the device app

```sh
npm ci
npm run typecheck
npm run build
npm test
node scripts/check-package.mjs
```

The install runs a small postinstall script that fixes the official CLI 0.6.0 Windows font-map path escaping issue. It only adjusts a local build-tool file; no firmware is changed. The lock file makes dependency installation reproducible.

Vite is pinned to 8.1.6 to address the five Dependabot advisories affecting 8.1.4. The official CLI 0.6.0 also pins Vite 8.1.4 internally, so an npm override makes that dependency use the same patched version as the project. Updating only the direct dependency leaves a vulnerable nested copy. Keep the override until a compatible official CLI release uses a patched Vite version; verify a clean install, build and tests before removing it.

Build outputs:

```text
dist/io.github.cassiodeveloper.bambu.tgz
dist/io.github.cassiodeveloper.bambu/scripts/main.js
```

The `.tgz` is the device app. The emitted bundle is also used by the lifecycle regression tests, so build before running `npm test`. The companion source and dependencies are not included in the device package.

## Install and run on a device

Over USB, with BUSY Bar answering at `10.0.4.20`:

```sh
npm run app:install
npm run app:run
npm run app:stop
```

Over Wi-Fi:

```sh
npm run app:install -- --addr BAR_IP --password LOCAL_HTTP_PASSWORD
npm run app:run -- --addr BAR_IP --password LOCAL_HTTP_PASSWORD
npm run app:stop -- --addr BAR_IP --password LOCAL_HTTP_PASSWORD
```

Replace the placeholders before running. The password is the bar's local HTTP/web password, not a Bambu printer code or companion token. Do not include real credentials in documentation, commits or shared terminal recordings.

Do not pass an address to `npm run build`: the installed app must use `localhost` to access its own display/settings APIs. Only install/run commands target a remote physical device.

## Companion tests

From `companion/`:

```sh
npm ci
npm test
```

These are separate from the on-device bundle tests. They cover printer report state handling and the authenticated HTTP endpoint. No test sends printer-control commands.

## Project layout

```text
src/main.ts                 Device app lifecycle, settings and polling
src/appmeta/                Manifest, settings schema and native menu icons
shared/                     Display and formatting helpers
companion/                  Data-only Node.js bridge, scripts and tests
test/                       Bundled device-script lifecycle regression tests
screenshots/                Real native device screenshots for the catalog
docs/                       User setup, troubleshooting and catalog text
catalog/                    Listing template and submission preparation
scripts/                    Build workaround, asset and publication helpers
```

## Icons and screenshots

Regenerate the original menu icons:

```sh
node scripts/generate-icons.mjs
```

Icons are 8×8 front and 11×11 back, with an 8-bit PNG channel depth. The screenshots must be actual device/emulator captures, not rendered mockups of printer events that never occurred.

With BambuStatus visible on the real device, set `BUSY_BAR_TOKEN` in your process environment and run:

```sh
node scripts/capture-screens.mjs http://BAR_IP
```

The helper captures the front as **72×16 PNG** and the back as **160×80 PNG** in `screenshots/`. It does not print the token. Do not capture the app's settings while credentials are visible.

Run `node scripts/check-package.mjs` after changing app metadata or screenshots. It performs local checks, not the official remote catalog review.

## Prepare a source release

Include app and companion source, both lock files, LICENSE, docs, icons and native screenshots. Exclude `node_modules/`, `dist/`, logs, `.env`, private configuration and encrypted `.enc` files. Supply the `.tgz` separately for installation. Do not publish a personal companion token, printer serial/access code or local network configuration.

See [catalog/SUBMISSION.md](../catalog/SUBMISSION.md) for the public repository, source SHA and catalog PR steps. Keep the companion dependency visible in the catalog description. Review [VALIDATION.md](../VALIDATION.md) before making hardware-compatibility claims.
