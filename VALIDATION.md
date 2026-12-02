# Validation record — 0.2.0

## Exit regression

The 0.1 prototype ran an external one-second display loop at priority 100. Back could dismiss the current screen but the next HTTP draw reclaimed it. The native app now owns input and drawing; the companion only serves data and cannot launch or draw on the bar. The app uses priority 50, clears its timers and listener on Back, ignores late remote responses, and clears after any already-sent draw settles.

On the real BUSY Bar, a Back event through the documented input API returned to the Apps menu. The companion's authenticated request counter remained 7 → 7 over the subsequent observation period. After stopping and restarting only the companion, it remained at 0 requests while the bar stayed at the menu. The firmware's physical Back switch was not pressed by the agent; the owner can verify that path directly.

## Automated checks

- `npm run typecheck`: passed.
- `npm run build`: passed using official `@busy-app/cli` 0.6.0 with the documented Windows build-tool path fix. No firmware modifications.
- App tests: 6 passed against the actual bundled device script. Back during normal operation, a pending remote fetch and a pending display draw; missing settings; simulated network failure with backoff; coalescing a new state during an initial draw.
- Companion tests: 7 passed. Partial MQTT reports, job transitions, stale/disconnected states, errors and invalid metrics; authenticated LAN status API, rejected unauthenticated/wrong-token requests and rejected write methods.
- Source credentials scan and package metadata/image dimension checks: passed before packaging.

## Device checks

- Bambu P2S firmware 01.03.00.00: real local MQTT/TLS reports, FINISH, 100%, 0 minutes, 431/431 layers, error 0.
- BUSY Bar firmware 1.5.1 / API 27.16.0: official CLI build, installation and launch passed. Device updater status reported no available update at the time checked; no firmware update was performed.
- Default 128 KiB app heap; no increase required for the observed run.
- Both front and back displays captured through the actual device screen API. Native PNG files: 72×16 front, 160×80 back.
- Companion deliberately stopped while the app was open: the bar showed NO BRIDGE / START PC, remained responsive, and accepted Back. Restarting the data-only companion did not reopen the app.
- No Wi-Fi setting or printer mode was changed. Full loss of the device's Wi-Fi was simulated in the bundled-script test, not induced on hardware.
- On December 2, 2026, the owner confirmed that a real print completed with the monitor working correctly on the P2S/BUSY Bar setup. This is owner-reported acceptance of real-print monitoring; no additional layer counts, timings or error-injection results are inferred from that report.

## Remaining release boundaries

Real-print monitoring has now been accepted by the owner. Deliberate pause, print-error, cancelled-job and printer power-cycle/reconnection scenarios still need dedicated hardware acceptance; the successful print does not establish those scenarios. The companion dependency remains; the app does not directly open MQTT connections. macOS/Linux background service installation is not included.

The public source repository is `cassiodeveloper/bambu-status-busybar`. Official local manifest validation passed all 11 checks. [Catalog submission PR #279](https://github.com/busy-app/busy-apps-catalog/pull/279) pins source commit `186e2cd2eddd12106ce0e2b936d9b56822636949` and is open for official checks and moderator review following owner acceptance of real-print monitoring. Catalog approval is not claimed.
