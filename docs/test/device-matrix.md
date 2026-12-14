# Device test matrix

## T07 · Phone-to-laptop pairing

Run this on a physical phone and laptop with the web app and signaling Worker reachable over HTTPS. [HTTPS setup](../ship/dev-https.md#enable-pairing-from-the-https-page)

1. Put both devices on the same Wi-Fi network for the first row. For the second row, turn on the phone’s hotspot and connect the laptop to it.
2. On the laptop, open the HTTPS web app’s home page and wait for the QR code. On the phone, scan it with the camera and open the link.
3. Check that both pages show **Connected**. Compare the four-digit verification codes and note the time from opening the link to Connected.
4. Open **Advanced** from the Connected status on both devices. Confirm that `control`, `bulk`, and `rt` each show `open`. Record the connection type and RTT when available.
5. Close the phone tab and reload the laptop page to get a fresh QR for the next row.

| Network                           | Phone OS and browser  | Laptop OS and browser | Time       | Codes match | Three channels open on both | Connection type and RTT | Result |
| --------------------------------- | --------------------- | --------------------- | ---------- | ----------- | --------------------------- | ----------------------- | ------ |
| Same Wi-Fi                        | iPhone 16, iOS, Brave | Windows 11, Brave     | Unreported | Yes         | Yes                         | TURN relay, 156.0 ms    | Passed |
| Laptop connected to phone hotspot | iPhone 16, iOS, Brave | Windows 11, Brave     | ~2 s       | Yes         | Yes                         | Through NAT, 5.0 ms     | Passed |

On 2026-12-13 the tester confirmed matching verification codes and open `control`, `bulk` and `rt` channels on both devices for both runs. Outgoing bitrate was unavailable. The tester provided no iOS or Brave version numbers.

## T22 · Cross-network pairing

**Passed on 2026-12-12.** The tester confirmed the phone used mobile data while the laptop stayed on Wi-Fi. The supplied diagnostics showed a TURN relay with 218.0 ms RTT and `control`, `bulk` and `rt` open. Outgoing bitrate was unavailable. Device versions, pairing time and code comparison remain unreported.

For a failure, record the last status or error text and the browser versions. Use **Copy diagnostics** if Advanced is available. Share observations without including the pairing URL, QR code, or network identifiers.

## T29 · Browser coverage

All required physical pairing runs passed by 2026-12-14. The Brave runs above include the mobile-data relay. The table covers the additional browser combinations tested for T29.

| Phone                         | Laptop            | Network                 | Status |
| ----------------------------- | ----------------- | ----------------------- | ------ |
| Redmi 15C, Android 15, Chrome | Windows Chrome    | Same Wi-Fi              | Passed |
| Redmi 15C, Android 15, Chrome | Windows Edge      | Laptop on phone hotspot | Passed |
| iPhone 16, iOS 27.2.1, Safari | Windows 11, Brave | Same Wi-Fi              | Passed |

**Chrome pairing · 2026-12-14.** The tester confirmed both devices were on the same Wi-Fi. Pairing took about 1–2 seconds and the verification codes matched. Both devices reported `control`, `bulk` and `rt` open. Outgoing bitrate was unavailable on both devices. Chrome versions were not supplied.

| Device         | Reported connection type | RTT      |
| -------------- | ------------------------ | -------- |
| Windows laptop | Same Wi-Fi               | 42.0 ms  |
| Redmi 15C      | Through NAT              | 185.0 ms |

**Edge hotspot pairing · 2026-12-14.** The tester connected the Windows laptop to the Redmi 15C hotspot and paired Edge with Android Chrome in about 2–3 seconds. The verification codes matched. Both devices reported `control`, `bulk` and `rt` open. Outgoing bitrate was unavailable on both devices. Browser versions were not supplied.

| Device         | Reported connection type | RTT      |
| -------------- | ------------------------ | -------- |
| Windows laptop | Through NAT              | 45.0 ms  |
| Redmi 15C      | Through NAT              | 170.0 ms |

**Safari pairing · 2026-12-14.** The tester reported a connection in about 2 seconds, matching verification codes and all three channels (`control`, `bulk`, `rt`) open on both devices. The single diagnostics sample showed same Wi-Fi, 25.0 ms RTT and unavailable outgoing bitrate. The tester supplied the iOS version but did not specify the browser versions or which device provided the RTT.
