# Catalog submission preparation

The source repository is [cassiodeveloper/bambu-status-busybar](https://github.com/cassiodeveloper/bambu-status-busybar). The owner confirmed real-print acceptance on December 2, 2026 and authorized catalog submission. [PR #279](https://github.com/busy-app/busy-apps-catalog/pull/279) is open and changes only `applications/io.github.cassiodeveloper.bambu/manifest.yml`. `manifest.yml` records a full published source SHA; regenerate it after any later source change intended for submission.

1. Choose the public repository under the intended owner's account. The prepared application ID is `io.github.cassiodeveloper.bambu` (31 characters), based on the connected GitHub account. Confirm ownership and the permanent ID before submitting. If changing it, update the runtime manifest, test bundle path, docs, and catalog path, then rebuild/retest.
2. Push this whole project, including `package-lock.json`, the companion lock file, LICENSE, icons and native screenshots. Exclude node_modules, dist, local configuration, logs and encrypted secrets. The app is in the repository root.
3. Use Node.js 24 and run `npm ci`, `npm run typecheck`, `npm run build`, `npm test`; run `npm ci` and `npm test` inside companion as well. The postinstall script fixes the Windows font-map path bug in the official CLI 0.6.0; it does not change firmware.
4. The screenshots in this package are actual captures, not simulated printer events. The front is exactly 72×16 and the back 160×80. They show a completed print; other printer states are not claimed as live hardware tests.
5. After pushing, obtain the full 40-character source commit SHA and run `node scripts/prepare-catalog.mjs https://github.com/OWNER/REPO.git FULL_SHA`. This fills `catalog/manifest.yml`; the template intentionally contains an unresolved SHA until the public commit exists.
6. Fork `busy-app/busy-apps-catalog`. The submission PR changes only `applications/io.github.cassiodeveloper.bambu/manifest.yml`. Do not upload the prebuilt TGZ to the catalog repository.
7. Read the current [Terms for Authors](https://github.com/busy-app/busy-apps-catalog/blob/main/TERMS.md) and [Contribution Guide](https://github.com/busy-app/busy-apps-catalog/blob/main/CONTRIBUTING.md) and complete their PR checklist yourself. Acceptance of terms and authorship declarations remain with the submitting author.

Suggested PR title: `Add BambuStatus`

Suggested description:

> BambuStatus is a read-only Bambu Lab printer monitor for BUSY Bar. The installed JavaScript app owns display/input lifecycle; a separate Node.js companion exposes authenticated local status from the printer MQTT feed. Back exits without an external process reclaiming the screen. The companion dependency is disclosed in the listing and README.
>
> AI assistance: Codex generated the application, companion refactor, original pixel icons, tests and documentation. The owner directed the implementation and confirmed the initial hardware display. Automated and device checks are documented in VALIDATION.md.

Do not claim catalog approval or a successful official validator run before those happen. A public source commit is required for the official validator to resolve build inputs, ownership and screenshots.
