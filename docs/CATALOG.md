# BambuStatus

Your Bambu Lab printer at a glance: animated status, print progress and estimated time remaining on the front screen, with layers and error details on the back.

## Requirements

- A Bambu printer with accessible local status. Tested on **P2S firmware 01.03.00.00**; other models are not yet verified.
- BUSY Bar connected to Wi-Fi, supporting **API 27.16.0 or newer**. Tested on firmware 1.5.1.
- An **awake computer running the included Node.js 24 companion**. Windows setup requires PowerShell 7.
- Network access from the computer to the printer, and from BUSY Bar to the computer. Keeping all three on the same home LAN is the simplest setup. The computer can use Ethernet.

The companion is required throughout monitoring. USB, Bambu Studio and a Bambu Cloud account are not required during normal use.

## Install

1. Install the app on BUSY Bar and download the companion source from the repository linked on this page.
2. On the computer, open the extracted source, enter **companion/** and run **npm ci**.
3. Follow the repository README to collect the printer details and inspect its certificate. On Windows, run **./Setup-Monitor.ps1**, then **./Start-Monitor.ps1 -SecretsPath ./config.local.enc -Background**.
4. In BUSY Bar's web interface, open **Apps → BambuStatus → Settings**. Copy the **Companion URL** and **Companion access token** printed by setup, save, then launch BambuStatus from Apps.

The URL points to the computer, not the printer. macOS/Linux manual setup and troubleshooting are documented in the repository. No automatic startup or firewall rule is installed.

## Controls

- **Start / wheel press:** refresh status.
- **Back:** close the app. It stays closed until you launch it again.
- Wheel rotation has no action in this version.

The app is read-only: it cannot start, pause or cancel a print.

## FAQ

**Does the computer need to stay on?** Yes, awake and connected. The companion provides printer data while the app is open.

**Can it work without the companion?** No. This version does not connect directly from BUSY Bar to the printer.

**NO BRIDGE / START PC?** Start the companion; check its URL, computer IP and firewall. Guest Wi-Fi or client isolation may block access.

**BAD KEY?** Match the companion token in the app settings, save and reopen the app. It is not the printer code or the bar's web password.

**OFFLINE?** The companion cannot communicate with the printer. Check printer power, network and local access details.

**Does it reopen after Back?** No. The companion only serves data; it never draws or launches the app. Stop any older 0.1 prototype still running.

Status stays on your local network. No cloud login or telemetry is used. Bambu Lab and BUSY are trademarks of their respective owners; this independent project is not affiliated with either company.
