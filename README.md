# Snowball Showdown: the ERGS Christmas team game

One file (`index.html`) runs everything: the teacher's big screen and every pupil's phone, tablet or PC.

## 1. Put it online (one time, about 5 minutes)

Pupils need a web link to join, so the file has to live on a website. The easiest option is **GitHub Pages**:

1. Create a new public repository (for example, `ergs-christmas`) and upload `index.html`.
2. Go to **Settings → Pages → Branch: main / root → Save**.
3. Your game will be at `https://<your-username>.github.io/ergs-christmas/`.

Opening the file straight from your computer works for testing on a single PC. Pupils can't join that way.

## 2. Run a game

1. Open the link on the classroom PC and click **"I'm the teacher — host a game"**.
2. Pick your settings, then click **Open the game room**. Put it on the projector.
3. Pupils scan the QR code (or type the link) and enter the 6-digit code and their first name.
4. **Move pupils between teams by dragging their name** onto another team. You can also click a name to send it to the next team, or use **⚖️ Balance teams**. ✎ gives a pupil a festive name and ✕ removes them.
5. Press **▶ Start the game**.

## Game modes

**🎲 Party Board (default, Mario Party-style).** Each round has three parts:

1. **Earn:** pupils beat quick challenges on their device (puzzles, maths, memory, reflex games and some quiz questions). Every win opens a present: snowflakes, jackpots, shields, team gifts, snowball raids… or the Grinch.
2. **Roll:** each team's captain (a different pupil every round) rolls the dice on their phone. The team token moves round the board, landing on ❄️ bonus, 😈 Grinch, 🎁 gift, ❓ lucky or 🛷 sleigh-boost spaces. **Passing the ⭐ buys a Star** with the team's snowflakes.
3. **Team game:** a minigame for the whole class (see below).

The team with the most Stars wins. Three **bonus stars** are revealed at the end.

**🛷 Sleigh Race.** A timed race to the North Pole, with team games popping up about once a minute.

## Team games

You can also launch any of these from **🎮 Launch a team game**:

| Game | How it works |
|---|---|
| ⚔️ Snowball Fight | Tap as fast as you can; best team average wins |
| ⛄ Snowman Build-Off | Teams tap together; first finished snowman wins |
| 🚦 Freeze! | Tap on green, freeze on red; red taps cost your team |
| 🔴 Hot Bauble | Tap together to throw it to another team before it pops |
| 🎁 Present Drop | Wait for green, then grab; fastest five win |
| 😈 Grinch Attack | The whole class taps together to chase the Grinch away |
| 🌨️ Blizzard | Double presents for 40 seconds |

## Teacher controls

- **⏸ Pause** freezes the game and all devices.
- **+30 s / +1 min** adds time.
- **⏭ Roll dice now** skips straight to the dice.
- **👥 Teams** lets you move pupils mid-game. Their snowflakes go with them.
- **🏁 End game** goes straight to results.
- **🔁 Play again** keeps everyone connected for another round.
- If the teacher PC refreshes, choose **Resume** and pupils reconnect automatically.

## Settings worth knowing

- **Year groups:** Years 8–10, Mixed, or Years 11–14 changes the difficulty of the challenges.
- **🤝 Kind mode** switches off stealing and the Grinch, which suits younger groups.
- **Festive names only** gives every pupil a random name like "Jolly Penguin".
- **Add your own quiz questions:** one per line, as `Question | right answer | wrong | wrong | wrong`. They're saved on that PC for next year.
- Rude names are filtered automatically, and you can rename or remove anyone.

## Accessibility

- Works on phones, tablets, Chromebooks and PCs, with full keyboard play: 1–4 answer, Space taps, 1–3 picks a present.
- Every pupil has a ⚙️ menu with **text size**, **Calm mode** (no animations, no reflex games, longer memory time), **easy-read spacing** and sound on/off.
- Answers use colour plus shape plus letter, so they work for colour-blind pupils. Screen readers get announcements, and the game respects "reduce motion" settings.

## Connections and the C2k network (please read)

By default, devices connect **directly to the teacher's PC** (peer-to-peer, using the free PeerJS service). No set-up is needed. Some school networks block direct connections, so **do a quick test before the big day**: host a game and join from two phones, one on school Wi-Fi and one on mobile data.

If pupils can't connect on the school network, switch on **school network mode**. It uses your own free Firebase project, which works on almost any network:

1. In the Firebase console, create a project, then **Build → Realtime Database → Create database**.
2. Under **Rules**, paste the following and publish:
   ```json
   { "rules": { "ergsxmas": { "$code": { ".read": true, ".write": true } } } }
   ```
   Only first names and scores pass through, and each game's data is deleted when the game is closed.
3. Under **Project settings → Your apps → Web app**, copy the config.
4. Open `index.html` in a text editor. Near the top, replace `window.ERGS_FIREBASE_CONFIG = window.ERGS_FIREBASE_CONFIG || null;` with your config, for example `window.ERGS_FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", databaseURL: "https://....firebasedatabase.app", projectId: "..." };`. Then re-upload the file.

The setup screen shows which connection type is in use.

## What was tested

- The game logic was checked in 60 complete simulated games of both modes, with up to 40 bot players and about 3 million automated checks. Every space type, star purchase, raid, shield and team game was exercised.
- In a real browser, full games were played with 10 pupils on simulated phones and PCs, with no console errors. This covered both modes, every team game, drag-and-drop team moves, pause/resume, kicking, a pupil refreshing mid-game, a teacher refresh-and-resume, and "Play again".
- The PeerJS and Firebase connection code was tested against stand-in versions of those services, including dropped connections and reconnection. The real services couldn't be reached from the build environment, so do the two-phone test above before using it with a class.
