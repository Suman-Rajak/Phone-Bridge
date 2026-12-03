# Troubleshooting PhoneBridge

| Symptom                                     | What to try                                                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The laptop page cannot be reached           | Open [the live site](https://phonebridge.dpdns.org/). A localhost address works only on the computer running the app.                                     |
| The phone shows an expired link             | Use **Pair a new phone** on the laptop and scan the fresh code. Keep the laptop tab open.                                                                 |
| The connection stalls                       | Put both devices on the same Wi-Fi. Open the status menu and **Advanced** to check control, bulk and rt. Save work before reloading.                      |
| The camera stays blank                      | Allow camera access for this site, close other camera apps and tap **Start camera** again. For local development, check [HTTPS setup](ship/dev-https.md). |
| The document camera shows only the original | Move back until all four corners are visible against a contrasting surface. Once the page is flat, use **Lock page**.                                     |
| The exported PDF is too large               | Check the final size. Raise the target or split the pages into smaller documents.                                                                         |
| Slides do not respond                       | Open **Present** on the phone and load a PDF in the laptop tab. The clicker controls that tab only.                                                       |
| The laser stays still                       | Allow motion when prompted. Release the laser, aim at the centre and hold again.                                                                          |
| Copy is unavailable                         | Focus the receiving tab and select **Copy**. Images over 16 megapixels or with unknown dimensions require download.                                       |
| A file transfer pauses                      | Check the receiving screen for the confirmation prompt above 50 MB. Keep both tabs open until verification finishes.                                      |

Run the [browser check](https://phonebridge.dpdns.org/diagnostics) on the affected device. When reporting an issue include browser versions, the tool and the exact message. Omit pairing links, codes and private content.
