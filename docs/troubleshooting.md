# Troubleshooting PhoneBridge

Before refreshing either device, save your work. If the laptop tab reloads, keep the phone tab open and allow up to ten seconds to reconnect. If the original QR code is over ten minutes old, choose **Pair a new phone**. A recovered connection starts with an empty workspace.

| Symptom                           | What to try                                                                                                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The laptop page cannot be reached | Open [the live site](https://phonebridge.dpdns.org/). A localhost address works only on the computer running the app.                                                                   |
| The phone shows an expired link   | Use **Pair a new phone** on the laptop and scan the fresh code. Keep the laptop tab open. This also happens after reloading the phone, or more than 10 minutes after the code appeared. |
| The connection stalls             | Put both devices on the same Wi-Fi. Open the status menu and **Advanced** to check control, bulk and rt. Save work before reloading.                                                    |
| Pairing stops after an update     | Reload both tabs and scan the new QR code so both devices use the same version.                                                                                                         |
| The camera stays blank            | Allow camera access for this site, close other camera apps and tap **Start camera** again. For local development, check [HTTPS setup](ship/dev-https.md).                               |
| The same page stays on screen     | Check that Show on screen is on and tap Resume if paused. Fit all four corners in view and hold still. For very similar sheets, tap Capture page.                                       |
| The exported PDF is too large     | Check the final size. Raise the target or split the pages into smaller documents.                                                                                                       |
| Slides do not respond             | Open **Present** on the phone and load a PDF in the laptop tab. The clicker controls that tab only.                                                                                     |
| The laser stays still             | Allow motion when prompted. Release the laser, aim at the centre and hold again.                                                                                                        |
| Copy is unavailable               | Focus the receiving tab and select **Copy**. Images over 16 megapixels or with unknown dimensions require download.                                                                     |
| A file transfer pauses            | Check the receiving screen for the confirmation prompt above 50 MB. Keep both tabs open until verification finishes.                                                                    |

Run the [browser check](https://phonebridge.dpdns.org/diagnostics) on the affected device. When reporting an issue include browser versions, the tool and the exact message. Omit pairing links, codes and private content.
