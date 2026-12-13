<h1 align="center">PhoneBridge</h1>

<p align="center">
  <strong>Your phone becomes your laptop’s scanner, slide clicker, laser pointer, drawing pad, signature pad and clipboard.</strong><br>
  One QR scan. No app, no account, no cloud storage.
</p>

<p align="center">
  <a href="https://phonebridge.dpdns.org/"><strong>Try it live</strong></a> ·
  <a href="https://raw.githubusercontent.com/Suman-Rajak/Phone-Bridge/main/docs/evidence/screenshots/phonebridge-3min.mp4">Watch the narrated demo (3 min)</a> ·
  <a href="docs/evidence/screenshots/phonebridge-demo.mp4">Quick tour (48 sec)</a> ·
  <a href="docs/user-guide.md">User guide</a> ·
  <a href="docs/troubleshooting.md">Troubleshooting</a>
</p>

<p align="center">
  <img src="docs/evidence/screenshots/demo.webp" width="900" alt="A phone scans the QR code on the laptop, both show the same code, then the tour runs through Scan, Export PDF, Sign, Present, the laser pointer, Draw, and Clipboard and files">
</p>

## Get started in 30 seconds

1. Open [phonebridge.dpdns.org](https://phonebridge.dpdns.org/) on your laptop and keep the tab open.
2. Scan the QR code with your phone’s camera and open the link.
3. Check that both screens show the same four digits, then pick a tool on your phone.

Keep both tabs open. Your scans, slides and clipboard stay on your devices. Save anything you need before refreshing.

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/evidence/screenshots/features/scan.jpg" alt="Scanned pages on the laptop with the PDF export panel, and the phone camera finding a page">
      <h3>Scan and export PDF</h3>
      Point your phone at paper. PhoneBridge finds the page edges, straightens each page and sends it to your laptop. Fix corners, reorder pages and export a PDF to a target file size.
    </td>
    <td width="50%" valign="top">
      <img src="docs/evidence/screenshots/features/show-on-screen.jpg" alt="A scanned page shown full size on the laptop while the phone keeps scanning">
      <h3>Show on screen</h3>
      Each new scan appears on the laptop at full size, ready to share in a meeting. Use the arrow keys to revisit earlier pages, go fullscreen or pop a page out for a video call.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/evidence/screenshots/features/present.jpg" alt="The laser dot on a laptop slide while the phone, held to point, shows the next slide and a timer">
      <h3>Present and point</h3>
      Open a PDF from either device and change slides from your phone, with a preview of the next slide and a timer. Hold the laser button and aim your phone to put a red dot on the slide.
    </td>
    <td width="50%" valign="top">
      <img src="docs/evidence/screenshots/features/draw.jpg" alt="Red ink drawn on the phone appearing on the laptop slide">
      <h3>Draw</h3>
      Circle, underline and sketch on the current slide or a blank whiteboard with your finger or a stylus. Strokes appear on the laptop as you draw, and the whiteboard saves as an image.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/evidence/screenshots/features/sign.jpg" alt="A signature drawn on the phone being placed on a scanned agreement">
      <h3>Sign</h3>
      Sign a scanned page or any PDF with your finger on the phone, then drag the signature into place on the laptop. It is a picture of your signature, not a certified digital signature.
    </td>
    <td width="50%" valign="top">
      <img src="docs/evidence/screenshots/features/clipboard.jpg" alt="Text sent from the phone arriving in the laptop clipboard panel">
      <h3>Clipboard</h3>
      Send text and images in either direction. A focused laptop copies what arrives straight to its clipboard.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/evidence/screenshots/features/files.jpg" alt="A file sent from the phone ready to save on the laptop">
      <h3>Files</h3>
      Send documents between the devices. Each file is checked after it arrives, before you save it, and large files ask for confirmation first.
    </td>
    <td width="50%" valign="top">
      <h3>Private by design</h3>
      <ul>
        <li>The devices use an encrypted WebRTC link, directly or through a relay.</li>
        <li>The matching four-digit code shows you paired with your own laptop.</li>
        <li>The relay forwards encrypted traffic and cannot read your content.</li>
        <li>No accounts, analytics or cloud storage. Pairing rooms expire after 10 minutes.</li>
      </ul>
    </td>
  </tr>
</table>

## How it works

A short-lived signaling room introduces the two browsers. They try a direct connection first. If the network requires a relay, the browsers still encrypt your content end to end. The signaling service only handles connection setup and recovery.

<p align="center">
  <img src="docs/design/architecture.svg" width="760" alt="The pairing service connects the two browsers, which exchange content directly">
</p>

The laptop puts its connection fingerprint in the QR code’s URL fragment, which browsers never send to a server. The phone refuses any connection that doesn’t match it. See the [architecture](docs/design/architecture.md), [protocol](docs/design/protocol.md) and [threat model](docs/design/threat-model.md).

## Results

| Measure                     | Result                                                    |
| --------------------------- | --------------------------------------------------------- |
| QR code ready on the laptop | **837 ms** median over three runs on one Windows laptop   |
| Phone and laptop connected  | **3.65 s** median over the same runs                      |
| Page detection overlap      | **0.960** across nine annotated sample frames (goal 0.90) |
| Show on screen              | **About 3 s** from paper in view to the laptop display    |
| Slides from phone           | **About 3 s** to open an 11 MB PDF                        |
| Laser pointer               | **0.123 px** RMS jitter and **18.30 ms** p95 latency      |

The last three rows use Brave on an iPhone 16 and a Windows 11 laptop. [Physical measurements](docs/test/results/device-timings.md)

[View measured results and test methods](https://phonebridge.dpdns.org/results) · [Pairing measurements](docs/test/results/pairing-moment.md) · [Detection results](docs/evidence/sessions/T39.md)

## Browser support

- **Laptop:** a current Chrome or Edge works best.
- **iPhone:** tap **Turn on laser pointer** once to allow motion.
- **Clipboard:** access varies by browser. When automatic copying is unavailable, use **Copy** or download the file.
- **Networks:** even on the same Wi-Fi, some networks need a relay. Open the connection status and select **Advanced** to see the route.
- **Reloading:** the original laptop tab can reconnect for up to 10 minutes after the QR code appears. Refreshing the phone requires a new code. [Tested combinations](docs/test/device-matrix.md)

[Check what your browser supports](https://phonebridge.dpdns.org/diagnostics)

## Built with Codex

PhoneBridge is an entry to a Codex build challenge. The design decisions, tests, screenshots and commit records are collected in the [Codex Evidence Pack](docs/evidence/EVIDENCE.md).

## Run it yourself

Install Git, Node.js 24 and pnpm 11.25.0, then run:

```sh
git clone https://github.com/Suman-Rajak/Phone-Bridge.git
cd Phone-Bridge
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints, normally `http://localhost:5173`. The same command starts the local signaling Worker on port 8787. Open **Open pairing link** in another tab to try both roles. To use a real phone, follow the [HTTPS guide](docs/ship/dev-https.md) for both services. The component gallery is at `/ui` in development.

Stop the development servers before checking the build:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm --filter @phonebridge/web build
```

- **Vision gate:** install FFmpeg and tar, then run `pnpm data:smartdoc` and `pnpm bench:vision --check`. See [dataset setup](docs/understand/datasets.md).
- **Pointer measurements:** append `?debug=1` to the laptop URL, present a PDF and hold the laser. Select **Record pointer trace**, hold still for ten seconds, then run `pnpm bench:rt pointer-trace.json` on the downloaded trace.
- **Deploy:** create a Cloudflare Pages project, allow its origin on the signaling Worker, and set `VITE_SIGNAL_URL` to the Worker URL before building. Follow the [deployment and rollback runbook](docs/ship/runbook.md).
- **Evidence:** run `pnpm evidence:screenshots` with Chromium installed and public GitHub access. The [automation guide](docs/automate/automations.md) covers screenshot and ledger refreshes.

## Project layout

| Path                | What it holds                                                        |
| ------------------- | -------------------------------------------------------------------- |
| `apps/web`          | The Vite and React app: the laptop and phone pages, file transfer    |
| `apps/signal`       | The Cloudflare Worker and Durable Object that relay pairing messages |
| `packages/protocol` | Typed message schemas, binary framing and the verification code      |
| `packages/rtc`      | Pairing, the peer connection, its data channels and clock sync       |
| `packages/vision`   | Page detection, straightening and enhancement in a Web Worker        |
| `packages/sensors`  | Motion input and smoothing for the laser pointer                     |
| `packages/ink`      | Stroke smoothing and rendering for drawing and signatures            |
| `packages/pdf`      | PDF assembly, size targeting and signature stamping                  |
| `e2e`               | Playwright tests that drive a laptop and a phone together            |

## Contributing and licence

See [Contributing](CONTRIBUTING.md) for tests and pull request conventions. This repository has no declared project licence.
