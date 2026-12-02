# BambuStatus for BUSY Bar

See your Bambu Lab printer's progress, remaining time and status on BUSY Bar. Press **Back** to close the app whenever you want.

![Actual BUSY Bar capture of a completed print, enlarged](screenshots/front-1@8x.png)

**An awake computer running the included companion is required.** Install the app on BUSY Bar and run the companion on your computer. The companion reads the printer's status; the app displays it. The computer must remain powered on and awake while you use the monitor.

## Requirements

| You need | Details |
| --- | --- |
| BUSY Bar | Connected to Wi-Fi; firmware supporting HTTP API 27.16.0 or newer. Tested on firmware 1.5.1. |
| Bambu Lab printer | Local MQTT status access, printer IP address, serial number and LAN access code. Tested on P2S firmware 01.03.00.00. Other models are not yet verified. |
| Computer / companion host | Node.js **24** and the included companion running continuously. Windows setup additionally requires PowerShell **7**. |
| Local network | The companion must reach the printer, and BUSY Bar must reach the companion. Putting all three on the same home LAN is the simplest setup. |
| App package and companion source | The app `.tgz` alone does not include or install the computer-side companion. |

The computer can use Ethernet while the printer and BUSY Bar use Wi-Fi. They do not need to use the same Wi-Fi band or SSID if the network allows them to communicate. Guest Wi-Fi and client isolation can block that communication.

**Not required:** a permanent USB connection, Bambu Studio running, Home Assistant, a Bambu Cloud account, or an internet connection during normal monitoring. Internet access is normally needed to download the app, Node.js and npm dependencies during setup. Do not change LAN Only or Developer Mode just to follow this guide; monitoring was validated using the owner's existing P2S configuration.

## How it works

```text
Bambu printer  ← local MQTT/TLS →  computer running companion
                                                ↑
                                                │ local HTTP status requests
                                       BUSY Bar installed app
```

The companion runs on your computer because this app cannot connect directly to the printer's MQTT service through the documented BUSY Bar JavaScript APIs. It does not open the app, control the printer or draw on the display. Exiting the app stops its requests and frees the screen.

## Install

### 1. Install the BUSY Bar app

1. Get the BambuStatus `.tgz` app package **and** the companion source package. Before catalog publication, use the files supplied with this project; after publication, the app package will be available from its catalog page.
2. Open BUSY Bar's web interface: `http://BAR_IP` over your network, or `http://10.0.4.20` with a USB connection. Sign in if prompted. Network access to the web interface must already be enabled to use the first address.
3. Open **Apps → Add app**, select the `.tgz`, upload it and confirm installation.
4. Keep BUSY Bar connected to Wi-Fi. USB can be disconnected after setup.

If you only have the source package, [build the `.tgz` first](docs/DEVELOPMENT.md).

### 2. Set up the companion on Windows

Install Node.js **24** and open **PowerShell 7** in the project folder containing this README. Extract the source archive first; do not run it from inside the ZIP.

```powershell
node --version
$PSVersionTable.PSVersion.Major
cd companion
npm.cmd ci
```

The first command should show `v24.x.x`, and the PowerShell major version should be at least `7`.

Collect the printer's **IP address**, **serial number** and **LAN access code** from its settings or Bambu Studio. Menu names vary by printer/firmware. Use the actual serial number, not the printer's friendly name. Collect the computer's LAN IP too; on Windows, run `ipconfig` and use the IPv4 address of the active Ethernet or Wi-Fi connection, not `127.0.0.1` or a disconnected adapter.

Inspect the printer certificate without sending credentials. Replace the sample address with **your printer's** IP:

```powershell
node scripts/certificate.js 192.168.1.100
```

Copy the `sha256` value. Before trusting it, confirm that you are inspecting your printer at the correct IP on your trusted LAN. The helper inspects the certificate; it does not independently prove device identity.

Run the interactive setup:

```powershell
./Setup-Monitor.ps1
```

Enter the printer details, certificate fingerprint and **this computer's LAN IP** when prompted. Setup saves `config.local.enc`, encrypted for your Windows user and computer. It prints two values for the BUSY Bar app:

- **Companion URL**, such as `http://192.168.1.101:17844`.
- **Companion access token**, generated automatically.

Keep these values for the next step. The token is neither the printer's LAN access code nor the BUSY Bar web password.

Start the companion in the background:

```powershell
./Start-Monitor.ps1 -SecretsPath ./config.local.enc -Background
```

No automatic startup or firewall rule is installed. If Windows blocks the connection, allow BUSY Bar to reach this computer on TCP port **17844** on your trusted local network. See [network troubleshooting](docs/TROUBLESHOOTING.md#no-bridge--start-pc).

For **macOS or Linux**, follow the [manual companion setup](docs/SETUP-MACOS-LINUX.md). Those platform instructions are provided for the portable Node.js bridge; the complete hardware setup was validated on Windows only.

### 3. Connect the app to the companion

1. Open BUSY Bar's web interface and select **Apps → BambuStatus → Settings**.
2. Set **Companion URL** to the URL printed by setup. It must use the **computer's** LAN IP, not the printer's or BUSY Bar's IP. Use `http://COMPUTER_IP:17844`, without `/v1/status`.
3. Paste **Companion access token** from setup.
4. Leave **Refresh seconds** at `2` initially, then save.
5. On BUSY Bar, select **Apps → BambuStatus → Start**.

The app reads settings at launch. Close and reopen it after changing settings. Your printer's current status should appear once the companion receives a report.

## Controls

| Button | Action |
| --- | --- |
| Back, short press | Close the app and release the display. It stays closed until you launch it again. |
| Back, long press | Use the firmware's force-exit action. |
| Start or wheel press / OK | Refresh status. If the app is not configured, retry loading settings. |
| Wheel rotation | No action in this version. |

No button pauses, starts or cancels a print. This is a read-only monitor.

## What the display means

| Display | Meaning |
| --- | --- |
| PRINT | Printing; shows percentage and estimated remaining time. |
| PREP | Preparing the job; the printer icon is animated. |
| PAUSED | The printer reports a paused job. |
| DONE | The printer reports completion. This does not mean the plate is cool or cleared. |
| FAILED / ERROR | A failed print or nonzero print error; check the printer / Bambu Handy. |
| CANCEL | The printer explicitly reports a cancelled state. |
| IDLE | The printer reports an idle state. |
| OFFLINE | The companion cannot communicate with the printer; not proof it is powered off. |
| NO DATA | The printer connection has no fresh status reports for 30 seconds. |
| SETUP / WEB UI | Configure the app in BUSY Bar's web interface. |
| NO BRIDGE / START PC | The companion cannot be reached; check the host, URL and network. |
| BAD KEY / SETTINGS | The companion token does not match. |
| UNKNOWN | A fresh report contains an unrecognized printer state. |

The back screen shows additional details, including layers and the raw print error code. Unsupported or unavailable values appear as `--`; the app does not invent a remaining-time estimate.

## Start and stop the companion

From the `companion` folder on Windows:

```powershell
# Start it after restarting your computer.
./Start-Monitor.ps1 -SecretsPath ./config.local.enc -Background

# Stop the background companion.
./Stop-Monitor.ps1
```

To run in a terminal instead, omit `-Background`; press Ctrl+C to stop it. Starting the companion never opens the app on the bar. Stopping it while the app is open results in NO BRIDGE; Back still exits the app. Sleep, hibernation and powering off the computer interrupt monitoring.

## FAQ

**Do all three devices need to be on the same network?** That is the recommended setup. More precisely, the computer must reach the printer and BUSY Bar must reach the computer. Separate routed subnets can work with appropriate routing/firewall rules, but that setup was not tested. No internet relay is included.

**Can the computer be wired?** Yes. Ethernet on the computer and Wi-Fi on the other devices is fine when the router allows communication between them.

**Can BUSY Bar monitor the printer by itself?** Not with this version. The local companion is required for the entire monitoring session.

**Does Bambu Studio need to stay open?** No. The companion connects directly to the printer's local status service.

**Does it keep working after I close the app?** The companion can keep receiving printer reports, but it does not display anything or reopen the app. Launch BambuStatus again to see the status.

**Does it start with Windows?** No. Start the companion manually after login. Automatic startup is not included.

**Will it work with my other Bambu printer?** Only P2S firmware 01.03.00.00 has been validated on hardware. Other models and firmware may expose different data or local access behavior; do not assume compatibility.

For token errors, IP changes, unavailable printers and connection problems, see [Troubleshooting](docs/TROUBLESHOOTING.md).

## Privacy and security

Status stays between your printer, companion host and BUSY Bar on your local network. There is no analytics or third-party telemetry. The companion does not send print-control commands. Printer credentials and serial numbers are not returned by the app's status endpoint or written to its logs.

The companion checks the configured printer certificate fingerprint before authenticating. Windows configuration is encrypted with DPAPI; other platforms use a private JSON file you must protect. The companion token is stored in BUSY Bar's app settings. The local HTTP link is not encrypted, so use a trusted network and do not forward the service to the internet.

## Development and publication

[Build, test and package the app](docs/DEVELOPMENT.md) · [Validation record](VALIDATION.md) · [Catalog submission steps](catalog/SUBMISSION.md) · [Catalog listing text](docs/CATALOG.md)

Source code and documentation are hosted at [cassiodeveloper/bambu-status-busybar](https://github.com/cassiodeveloper/bambu-status-busybar). The owner has validated real-print monitoring. [Catalog submission PR #279](https://github.com/busy-app/busy-apps-catalog/pull/279) is open for checks and moderator review. The catalog manifest pins a full public source commit. The companion dependency is disclosed in the listing; catalog approval is not claimed.

## License and attribution

MIT. Original pixel artwork is included in source; dependencies retain their own licenses. Bambu Lab and BUSY are trademarks of their respective owners. This is an independent community project, not affiliated with either company.
