# PhoneBridge

**Try it live: [phonebridge.dpdns.org](https://phonebridge.dpdns.org).** Open it on your laptop and scan the QR code with your phone. Both devices need a recent browser; nothing is installed or uploaded.

PhoneBridge is a browser app in development that aims to turn a phone into a scanner, document camera, presentation clicker, drawing tablet, and clipboard for a laptop after one QR scan. The laptop and phone can already pair over WebRTC and display a shared verification code.

## Setup

Install Node.js 24 and pnpm 11.25.0, then run these commands from the repository root.

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

`pnpm dev` also starts the local signaling Worker at `http://127.0.0.1:8787`. Run `pnpm dev:web` or `pnpm dev:signal` to start either service independently.

For a local pairing check on one machine, open the pairing link in a second browser tab and compare the four digits shown on both pages. Select the Connected status to see the connection type and the three data channels.

After pairing, the laptop shows a sidebar with Scan, Live camera, Present and Clipboard & files. It switches to whichever tool you open on the phone, and you can pick any tool on the laptop too.

For a quick tour, follow **Try it in 60 seconds** on the laptop home. It offers sample slides and a printable page to scan. After pairing, a checklist ticks off each step as you try it; select **Open sample slides** to present the bundled deck, or **Hide demo** to dismiss it.

On a paired phone, choose **Scan** and **Start camera**. A green outline marks a detected page. An amber outline means the detector is estimating the boundary. Leave Scan or choose **Stop camera** to release the camera.

Hold a sharp page steady to capture it automatically, or tap **Capture page**. The laptop shows the received scan after verifying it. Toggle **Auto capture** off to take scans only with the shutter.

On the laptop, select a page to change its appearance, rotate it, or adjust its corners. Drag thumbnails to reorder pages or use the arrow buttons. Choose **Retake** to open Scan on the phone and capture a replacement.

Choose **Export PDF** on the laptop and enter a target size in KB. Select **Create PDF** and check the final size before downloading. The PDF follows the tray’s page order.

Choose **Live** on the paired phone, frame the page, and tap **Share live camera**. The laptop straightens the page and lets you adjust brightness and contrast. Each session opens on a before-and-after view of the camera and the flattened page for 10 seconds; drag the split or select **Before and after** to switch. The laptop tracks the page as it moves. Tap **Lock page** on the phone to hold its current corners, then tap again to resume tracking. Select **Pop out** on the laptop for a separate live view you can share in a call. Choose **Stop sharing** on the phone to release the camera. On a weak connection the phone lowers the picture quality and says so, then restores it once the connection recovers.

Select **Present a PDF** on the laptop to show slides. Change slides with the arrow keys, the laptop’s **Previous** and **Next** buttons, or the large buttons in **Present** on the phone. Select **Full screen** for the audience view. Hold **Hold for laser** on the phone and aim it at the screen to move a red dot; let go to hide it. On iPhone, tap **Turn on laser pointer** once to allow motion access.

Use **Files** on the laptop or open **Clipboard** on the phone to send documents in either direction. The receiving device confirms files larger than 50 MB. Once a file passes verification, select **Save file** or **Download file**.

Use **Clipboard** to paste or type a message and select **Send**. When the browser allows it, a focused laptop copies received text automatically. Use **Copy** on the phone or when the laptop shows the received-text notification.

To share an image, select **Choose image**, paste one with your device’s Paste command, or use **Paste from laptop**, then select **Send image**. PNG, JPEG, GIF and WebP images up to 20 MB are supported. A focused laptop copies a received image automatically; otherwise use **Copy image** or **Download image**. For images over 16 megapixels, use **Download image** to save the original. The same option is available when the browser cannot determine the dimensions.

Run the checks before opening a pull request.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```

In development, open `/ui` to preview the shared components in light and dark themes.

Open `/diagnostics` to check browser features. To pair a phone, serve the web app and its signaling endpoint over HTTPS. [HTTPS development guide](docs/ship/dev-https.md)

To benchmark document detection, install FFmpeg and tar, then run `pnpm bench:vision`. The [SmartDoc setup guide](docs/understand/datasets.md) includes a manual download option.

To measure the laser pointer, open the laptop with `?debug=1`, present a PDF, hold the laser, and select **Record pointer trace**. Keep the phone still for the 10 s recording to measure jitter. Then run `pnpm bench:rt pointer-trace.json` for jitter in pixels, latency percentiles and the sample rate.

The [Codex evidence pack](docs/evidence/EVIDENCE.md) links task records, source diffs, screenshots, and verification results.

Build the web app with `pnpm --filter @phonebridge/web build`. Run `pnpm evidence` to print Codex trailers from the local Git history. Run `pnpm assets:demo` to regenerate the sample PDFs, icons and social preview in `apps/web/public/`.

See the [roadmap](docs/ROADMAP.md) for feature milestones.
