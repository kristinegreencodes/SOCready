# SOCready

Android app for becoming a SOC analyst, from zero to expert, with a full interview section.

- **Learn**: 44 short lessons in 8 units (foundations, network, Windows & Linux logs, SIEM queries in SPL and KQL, attacks & MITRE ATT&CK, triage, incident response, expert level), read aloud.
- **SOC Shift**: 12 simulated alerts. Open the evidence, make decisions, write the ticket, compare with an example. Plus rapid triage.
- **Interview**: 6 lessons, 52 questions with tips and example answers, timed mock interviews, and a cram sheet.
- **Practice**: log labs, drills, a 40-question readiness test and flashcards.
- **Progress**: streak, XP, unit mastery and training rank.

All alerts are fictional. Works offline.

Every push to `main` builds the APK (GitHub Actions) and publishes it under **Releases**.

Content lives in `app/src/main/assets/www/`: lessons in `content1-3.js`, practice bank and decks in `content4.js`, alerts in `cases.js`, interview questions in `interview.js`.

## Linux version

`desktop/` wraps the same app in Electron. Each build also publishes **SOCready.deb** (Ubuntu, Debian, Mint) and **SOCready.AppImage** (any Linux). Read-aloud uses speech-dispatcher or espeak-ng. Press **Esc** to go back.
