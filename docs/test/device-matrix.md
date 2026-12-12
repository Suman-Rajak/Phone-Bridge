# Device test matrix

## T07 · Phone-to-laptop pairing

Run this on a physical phone and laptop with the web app and signaling Worker reachable over HTTPS. [HTTPS setup](../ship/dev-https.md#enable-pairing-from-the-https-page)

1. Put both devices on the same Wi-Fi network for the first row. For the second row, turn on the phone’s hotspot and connect the laptop to it.
2. On the laptop, open the HTTPS web app’s home page and wait for the QR code. On the phone, scan it with the camera and open the link.
3. Check that both pages show **Connected**. Compare the four-digit verification codes and note the time from opening the link to Connected.
4. Open **Advanced** from the Connected status on both devices. Confirm that `control`, `bulk`, and `rt` each show `open`. Record the connection type and RTT when available.
5. Close the phone tab and reload the laptop page to get a fresh QR for the next row.

| Network                           | Phone OS and browser  | Laptop OS and browser | Time    | Codes match | Three channels open on both | Connection type and RTT | Result  |
| --------------------------------- | --------------------- | --------------------- | ------- | ----------- | --------------------------- | ----------------------- | ------- |
| Same Wi-Fi                        | Pending               | Pending               | Pending | Pending     | One report, all three open  | TURN relay, 156.0 ms    | Partial |
| Laptop connected to phone hotspot | iPhone 16, iOS, Brave | Pending               | ~2 s    | Yes         | One report, all three open  | Through NAT, 5.0 ms     | Partial |

On 2026-12-12 the tester confirmed both devices were on the same Wi-Fi. The supplied diagnostics showed `control`, `bulk` and `rt` open. Outgoing bitrate was unavailable. Confirmation from the second device is pending.

On 2026-12-13 the tester confirmed that the laptop paired through the iPhone 16 hotspot in about two seconds and the verification codes matched. The supplied diagnostics showed `control`, `bulk` and `rt` open. Outgoing bitrate was unavailable.

## T22 · Cross-network pairing

**Passed on 2026-12-12.** The tester confirmed the phone used mobile data while the laptop stayed on Wi-Fi. The supplied diagnostics showed a TURN relay with 218.0 ms RTT and `control`, `bulk` and `rt` open. Outgoing bitrate was unavailable. Device versions, pairing time and code comparison remain unreported.

For a failure, record the last status or error text and the browser versions. Use **Copy diagnostics** if Advanced is available. Share observations without including the pairing URL, QR code, or network identifiers.
