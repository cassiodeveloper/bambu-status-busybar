# Troubleshooting

## SETUP / WEB UI

Open the BUSY Bar web interface, then **Apps → BambuStatus → Settings**. Set the companion URL and companion token, save, close the app and launch it again. The URL must use the computer's LAN IP and include a port, for example `http://192.168.1.101:17844`. Do not add `/v1/status`. The current app accepts HTTP hostnames or IPv4 addresses with an explicit port; IPv6 URL literals are not supported.

## NO BRIDGE / START PC

1. Check that the companion computer is powered on and awake, and that the companion process is running.
2. Confirm that the app's URL points to the **computer**, not the printer or BUSY Bar. `localhost` and `127.0.0.1` on the bar refer to the bar itself.
3. Check that `bridgeHost` in the companion config matches the computer's current LAN interface address. In the Windows setup helper, enter the active Ethernet/Wi-Fi IPv4 address from `ipconfig`.
4. Keep the devices on a network that permits communication. Guest networks, client isolation, VPN routing and firewall rules can block access even when devices share a router.
5. Allow inbound TCP on the companion port, `17844` by default, from the BUSY Bar's IP on the trusted local network. The software does not create firewall rules. Do not open the service to the internet.
6. After fixing the problem, allow up to 30 seconds for retry backoff or press Start / OK to refresh when no request is pending.

A local companion check on its own computer:

```powershell
Invoke-RestMethod http://127.0.0.1:17843/status
```

On macOS/Linux:

```sh
curl http://127.0.0.1:17843/status
```

This checks the local diagnostic server, not whether BUSY Bar can reach the LAN endpoint. A browser request to `http://COMPUTER_IP:17844/v1/status` returning **401 Unauthorized** is expected without the companion token: the endpoint is reachable but protected. Do not paste tokens into URLs.

The companion's LAN endpoint exposes only `/v1/status`. Its diagnostic `/status` and `/health` paths are available only on loopback port `17843`.

## BAD KEY / SETTINGS

The companion token and the token saved in the app do not match. Copy the full generated token without extra spaces. It is not the printer LAN access code and not the BUSY Bar web password. Save the settings and restart the app.

If you lost the token and cannot retrieve it from your private configuration or app settings, stop the companion, rerun setup and replace both the configuration and the app's token. Do not rerun setup over a running instance: the process keeps its old configuration until restarted.

## OFFLINE

The app reached the companion, but the companion cannot communicate with the printer. Check the printer's power, network connection, IP, actual serial number, LAN access code and configured certificate fingerprint. The companion must reach TCP **8883** on the printer. A changed access code, IP or certificate requires updating the private companion configuration and restarting it.

OFFLINE does not prove that the printer is powered off. Do not switch LAN Only or Developer Mode on blindly: local access behavior varies by model and firmware, and changing printer modes can affect other apps. This version was validated with a P2S using the owner's existing configuration.

## NO DATA, WAIT or missing values

The companion may be connected but still waiting for a useful report. NO DATA means reports have become stale for 30 seconds. Confirm the printer serial number and local status availability. Values not reported by the printer show as `--`; unknown printer states show UNKNOWN. The monitor does not issue repeated full-status requests or fabricate an ETA.

If you report an issue, include the printer model/firmware, BUSY Bar firmware, app version, visible message and redacted diagnostic output. Never include the printer access code, companion token, private config, full serial number or screenshots of credential settings.

## The computer or printer changed IP

Reserve stable addresses in your router if possible. When the computer IP changes, update the companion's `bridgeHost` and the app's Companion URL, then restart both. When the printer IP changes, update `printerHost` and restart the companion. The app does not need to know the printer IP.

## Windows scripts will not run

Use **PowerShell 7**, not Windows PowerShell 5.1, and extract the archive first. If execution policy blocks a script you have reviewed and trust, run that individual script in a separate process:

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File ./Setup-Monitor.ps1
pwsh -NoProfile -ExecutionPolicy Bypass -File ./Start-Monitor.ps1 -SecretsPath ./config.local.enc -Background
```

These commands do not change the machine-wide execution policy. If the error says dependencies are missing, run `npm.cmd ci` inside `companion/` first.

The encrypted config is tied to the same Windows account and computer. If you move to another machine/user, run setup there instead of copying `config.local.enc`.

## The app reappears after Back

The installed app in version 0.2 exits on Back; the included companion never draws or launches it. Stop any **older 0.1 prototype** or other external script still sending display commands. Do not run that prototype alongside this version. Long Back is the firmware's force-exit action.

The diagnostic `appRequests` counter should stop increasing after pending requests settle. One request already in flight may finish after Back; it must not redraw or schedule another request.

## Logs and health

On Windows, background logs are in `logs.local/` next to the companion scripts unless `-LogDirectory` was supplied. Foreground logs appear in the terminal. The project's already-configured local convenience launcher can use a separate private log directory.

`GET http://127.0.0.1:17843/health` returns 200 while the companion has a printer connection and fresh reports, otherwise 503. It does not certify that the app is open or that BUSY Bar can reach the companion. Use `/status` for the diagnostic state even when health is 503.
