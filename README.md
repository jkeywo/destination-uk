# Destination UK

[Play on GitHub Pages](https://jkeywo.github.io/destination-uk/)

An unofficial UK cities adaptation for a group of detectives, one spy and two screens. Uses the Open Assets variant of the [Destination X rules](https://gamers-hq.de/media/pdf/88/db/6c/Destination_X_ENGrules_smallKxVgEONoHVFN7.pdf). The art and UK questions are original to this project.

## At the table

For one-screen play select **Automated spy** beside the QR code. Each round the browser picks one of the six cities at random and displays answers as cards are played. Use **Played** to review earlier answers. **New game** → **Back to setup** returns to phone pairing.

1. Open the board in a browser. The spy scans its QR code with a phone. Select the code to enlarge it or copy the link.
2. The spy privately picks one of six cities and locks it in. Detectives take turns clockwise, starting to the spy's left.
3. Shuffle the 16 cards into four packs of four at the start of the game. Choose one card from the current pack. For a choice card, select just one station or direction. Play the card. The spy reads the displayed answer aloud and taps **Answered**.
4. Select a city and eliminate it. Eliminating the destination gives the spy the round. Otherwise the next detective plays. After each question, discard the played card and move to the next pack. Each pack returns with its remaining cards after the other three packs have been used.
5. Detectives can select a city and attempt an arrest at any time after the choice is locked. A correct arrest wins the round. An incorrect arrest gives it to the spy. With one city left, arrest it to finish the round.
6. The next round starts with six fresh cities and the next detective after the last card player. Seating order is managed at the table. Continue the pack rotation across rounds. An arrest without a question keeps the same pack. First to three wins. Once the last of the 16 cards has been played, detectives get a final arrest and must secure their third win with it, or the spy wins the match.

## Pairing and privacy

In automated mode the entire game is stored in the board tab's session storage. In phone mode keep both original tabs available. The board keeps its public state in session storage. The spy phone holds the private game in local browser storage for recovery after a refresh. Use the same browser to reconnect. Only the spy should open the pairing link. Resetting the board creates a fresh room. The site does not require a login.

The two browsers connect using PeerJS Cloud for signalling and WebRTC for play. Static hosting and an internet connection are needed, but no dedicated game service. Restrictive networks may block WebRTC. The site makes no live census or rail queries. The destination and future draws are kept off the shared screen until needed. Treat the pairing link like an invitation, not a public address.

## Development

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For two real devices use the hosted HTTPS URL or a secure development origin reachable by both devices. A phone cannot use the computer's localhost address.

- `npm test` runs the game and data tests.
- `npm run build` produces a relocatable site in `dist`.
- `node test/smoke.mjs` opens the build in two headless Edge contexts, decodes the QR and exercises the actual PeerJS connection. Set CHANNEL to another Playwright browser channel if needed. GAME_URL can target an existing deployment (include the trailing slash).
- A push to main tests, builds and publishes the site through GitHub Actions.

See [data notes and attribution](DATA.md) for sources and conventions. The game is intended for play, not as a statistical reference or a journey planner.
