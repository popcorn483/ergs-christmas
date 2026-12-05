# For developers

`index.html` is generated — edit the files in `src/` and rebuild:

```
python3 build.py        # writes dist/index.html; copy it over index.html
node test/engine.test.js        # game logic: 60 simulated games
python3 test/e2e_party.py 8     # browser test, party mode (needs Playwright + Chrome)
python3 test/e2e.py 10          # browser test, sleigh race
python3 test/e2e_net.py         # PeerJS + Firebase adapters against mocks
```

Fonts: Montserrat and DM Sans (SIL Open Font Licence), subset and embedded. QR encoder: Kazuhiko Arase (MIT).
