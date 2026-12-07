# PhoneBridge

Turn your phone into a scanner, page viewer, PDF clicker, drawing pad and shared clipboard for your laptop.

**[Try it live](https://phonebridge.dpdns.org/)** · [User guide](docs/user-guide.md) · [Troubleshooting](docs/troubleshooting.md)

![A tour from the pairing screen through the guided demo, sample slides and full-size scan](docs/evidence/screenshots/demo.gif)

## Use it in 30 seconds

1. Open PhoneBridge on your laptop and leave the tab open.
2. Scan the QR code with your phone’s camera and open the link.
3. Compare the four digits on both screens, then choose a tool on your phone.

## Features

| What you can do                                                                                                                   | Preview                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **Scan** a page, correct its corners, reorder pages and export a PDF to a target size.                                            | ![Scan tray and PDF size controls](docs/evidence/screenshots/t11-laptop-pdf.png)             |
| **Show on screen** displays each new scan at full size. Use the arrow keys to revisit earlier pages or pop out a page for a call. | ![Full-size scan and tray](docs/evidence/screenshots/app/T32-laptop-light.png)               |
| **Present** a PDF from either device. Preview the next slide, time your talk and point from the phone.                            | ![Presenter on the laptop](docs/evidence/screenshots/app/T33-laptop.png)                     |
| **Draw** on the current slide or a whiteboard with your finger or a stylus, then save the whiteboard as an image.                 | ![Ink drawn from the phone on a slide](docs/evidence/screenshots/app/T35-laptop-slide.png)   |
| **Sign** a scanned page or any PDF with your finger on the phone, then drag the signature into place.                             | ![Placing a signature on a scanned page](docs/evidence/screenshots/app/T36-laptop-place.png) |
| **Clipboard** sends text and images in either direction.                                                                          | ![Image clipboard](docs/evidence/screenshots/app/T28-clipboard-laptop.png)                   |
| **Files** transfers documents and checks each file before saving.                                                                 | ![File transfer controls](docs/evidence/screenshots/t13-laptop-files.png)                    |

## How it works

A short-lived room introduces your browsers. Scans, slides and clipboard content stay on your devices. The signaling service neither receives nor stores that content.

![The pairing service connects the two browsers, which exchange content directly](docs/design/architecture.svg)

## Results

In three runs on one Windows laptop the QR appeared in **837 ms** and the two tabs connected in **3.65 s** at the median. Page detection scored **0.789064** overlap across nine annotated sample frames, below the 0.90 goal. [Pairing measurements](docs/test/results/pairing-moment.md) · [Detection results](docs/test/results/smartdoc.md)

## Browser support and limitations

Try a current Chrome or Edge browser on the laptop. On iPhone, tap **Turn on laser pointer** to allow motion. Clipboard access varies by browser. Use **Copy** or download the file when automatic copying is unavailable. PhoneBridge can relay encrypted traffic when a direct connection fails. If pairing still stalls, put both devices on the same Wi-Fi. [Check this browser](https://phonebridge.dpdns.org/diagnostics)

## Built with Codex

Explore the design decisions, tests, screenshots and commit records in the [Codex Evidence Pack](docs/evidence/EVIDENCE.md).

## Run it yourself

Install Git, Node.js 24 and pnpm 11.25.0. From a terminal, run

```sh
git clone https://github.com/Suman-Rajak/Phone-Bridge.git
cd Phone-Bridge
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL Vite prints, normally `http://localhost:5173`. The same command starts the local signaling Worker on port 8787. Open **Open pairing link** in another tab to try both roles. For a physical phone, use the [HTTPS guide](docs/ship/dev-https.md) for both services. The component gallery is at `/ui` in development.

Stop the development servers before checking the build.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm --filter @phonebridge/web build
```

For the vision gate, install FFmpeg and tar, then run `pnpm data:smartdoc` and `pnpm bench:vision --check`. [Dataset setup](docs/understand/datasets.md)

For pointer measurements, append `?debug=1` to the laptop URL, present a PDF and hold the laser. Select **Record pointer trace** and hold still for ten seconds. Run `pnpm bench:rt pointer-trace.json` on the downloaded trace.

To deploy, create a Cloudflare Pages project, allow its origin on the signaling Worker, and set `VITE_SIGNAL_URL` to the Worker URL before building. Follow the [deployment and rollback runbook](docs/ship/runbook.md).

## Contributing and licence

See [Contributing](CONTRIBUTING.md) for tests and PR conventions. This repository has no declared project licence.
