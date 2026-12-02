# Companion setup on macOS and Linux

The companion is portable Node.js code. The complete printer-to-device setup was tested on Windows; macOS/Linux service management and hardware behavior have not been independently verified. No system service or automatic startup is installed by these steps.

## Before you start

Install **Node.js 24**, extract the project source and open a terminal in the project root. Your computer must reach the printer, and BUSY Bar must reach your computer's LAN address. Keep the computer powered on and awake.

You need the printer's IP, serial number, LAN access code and verified certificate SHA-256 fingerprint. The BUSY Bar app also needs a random companion token; this is separate from the printer code and the bar's web password.

## 1. Install dependencies

```sh
node --version
cd companion
npm ci
```

The Node version should be `v24.x.x`.

## 2. Create a private configuration

```sh
cp config.example.json config.local.json
chmod 600 config.local.json
node scripts/certificate.js 192.168.1.100
```

Replace the sample IP with your printer's IP. Check that you are inspecting the correct printer on your trusted LAN, then copy `sha256` from the output. Inspection alone does not establish device identity.

Generate a random companion token:

```sh
node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))'
```

Edit `config.local.json` in a text editor. Replace every placeholder:

| Field | What to enter |
| --- | --- |
| `printerHost` | Printer's LAN IP. |
| `printerSerial` | Actual printer serial number. |
| `printerAccessCode` | Printer's LAN access code. |
| `printerFingerprint` | Verified 64-character SHA-256 value, without colons. |
| `printerName` | Short ASCII display name, for example `P2S`. |
| `bridgeHost` | This computer's LAN IPv4 address. Do not use loopback for the bar's connection. |
| `bridgePort` | Leave `17844` unless you need another port. |
| `bridgeToken` | The random token you generated; at least 32 characters. |
| `healthPort` | Leave `17843`; diagnostic access is loopback-only. |
| `staleSeconds` | Leave `30` initially. |

This file is plaintext and contains printer credentials. Keep it private and out of shared archives and repositories. Unlike the Windows helpers, this path does not use DPAPI.

## 3. Run the companion

From `companion/`:

```sh
node src/main.js ./config.local.json
```

Leave the terminal open. Ctrl+C stops the process. Use your own operating system's service manager if you later choose to run it unattended; no service configuration is supplied here.

Allow inbound TCP on `bridgePort` from the BUSY Bar's IP if the host firewall blocks it. Do not forward the port from the internet. Use stable LAN addresses or update configuration when addresses change.

## 4. Configure BUSY Bar

In **Apps → BambuStatus → Settings** in the bar's web interface:

- **Companion URL:** `http://COMPUTER_LAN_IP:17844`, matching `bridgeHost` and `bridgePort`.
- **Companion access token:** exactly the `bridgeToken` value.
- **Refresh seconds:** `2` initially.

Save, then launch BambuStatus from the physical Apps menu. Restart the app after editing settings. USB is not required for normal monitoring, but BUSY Bar must remain connected to Wi-Fi.

Return to the [README](../README.md) for controls and display states, or see [Troubleshooting](TROUBLESHOOTING.md).
