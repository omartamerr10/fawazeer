# Fawazeer · فوازير

A game-show trivia night for friends sharing one screen, in Egyptian Arabic and English.

- **Quick Quiz**: no host needed. Tap the answer and the game keeps score.
- **Board Battle**: a Jeopardy-style board with lifelines (Double, Hint, Sabotage), hidden Wager, Free-for-all and Mystery tiles, and an all-in final round.
- **Rapid Fire**: one minute per team, answer as many as you can.
- **Hot Potato**: answer right to pass the phone before the hidden bomb explodes.
- **Shout It Out**: a party mode with puzzle clues only and no choices. Teams shout, and the phone holder taps who got it first. The clue fills in as the time runs (vowels or dots come back), so a fast answer scores 3, then 2, then 1. Play one game and one category (just countries, just Egyptian movies) or mix them all.
- **Solo**: pick any single category and play alone, one tap to start. No Vowels and من غير نقط: type the answer (typos are forgiven). Gibberish: flip cards. Trivia packs: tap the answer. Best scores are saved for each category.

**Daily 5**: five puzzles a day, the same for everyone, with a shareable 🟩🟨🟧⬛ result and a streak.

Almost 9,000 questions across 70 packs (English and Egyptian Arabic), each with optional multiple choice, plus True/False rounds.

Clue packs show the puzzle big on screen, so the whole room can shout:

- **No Vowels** (3 packs, about 2,100 clues): movies, series, cartoons, games, countries, cities, footballers, famous people, sports, food, brands and animals, from their consonants (`TTNC` → Titanic). Hard ones lose the spaces too.
- **Gibberish** (369 clues): read it out loud until it clicks (`Hairy Pot Purr` → Harry Potter).
- **من غير نقط** (3 packs, about 1,250 clues): Egyptian movies, series, actors, singers, footballers, places, food, countries, animals and brands with every dot removed.
- **إنجليزي بالمصري** (112 clues): English words that sound Egyptian when you say them (`Yell Lab Bee Nah` → يلا بينا).

In a pack file, wrap a clue in `{{ }}` to show it on the clue card. Vowels and dots are removed in code (`nv` and `rasm` in index.html), never by hand.

Play: https://fawazeer.pages.dev/

Install it from the browser menu (Add to Home Screen) to play offline.

## Site pages

The text pages in `en/` and `ar/`, `sitemap.xml`, `robots.txt` and `404.html` are generated. Edit `tools/pages.mjs` (copy) or `site.config.json` (address, contact, AdSense and analytics ids), then run `node tools/build.mjs`. Setting the AdSense publisher id also writes `ads.txt`.

Links can open a language and a game: `?lang=ar&mode=gib`. Modes: `shout`, `gib`, `solo`, `quiz`, `board`, `rapid`, `potato`.

## Seasons and sponsor

The game changes its look for Christmas (1 Dec to 7 Jan) and Ramadan (from 3 days before `ramadanStart`, for 30 days). In Ramadan the last puzzle of the Arabic daily game is an original riddle from `q-ramadan.js`, one per day. Preview with `?season=ramadan` or `?season=xmas`.

In `site.config.json`, change `ramadanStart` if the moon sighting moves the date, and fill in `sponsor` (`name`, `url`) to show "sponsored by" on the Ramadan daily game and in shared results. Then run `node tools/build.mjs`.

## Counting plays

`index.html` opens a tiny empty page under `c/` for each step (start, finish, share, where the visit came from). Each page holds only the Cloudflare counter, so the numbers show in Cloudflare under Web Analytics, in the list of pages. `tools/build.mjs` makes these pages.

Short links for bios: `/tt` TikTok, `/ig` Instagram, `/wa` WhatsApp, `/yt` YouTube, `/fb` Facebook. Each opens the game in Arabic and counts where the visitor came from.

The text file with the long name in the root is the IndexNow key, which tells Bing about new pages. Keep it.

## Challenges, pictures and past days

- **Challenge links** look like `/?f=s#ch=1.<kind>.<lang>.<puzzles>.<score>.<solved>.<name>`. There is no server: the link holds a day number, or 7 characters per question (a hash of its text). The part after `#` stays in the browser. Changing the wording of a question breaks old links that use it, and the player sees "too old".
- **Story pictures** are drawn on the phone in `drawPic`, 1080 × 1920, with everything inside the area Stories never covers.
- **Your days** lists every daily since 16 December 2026 (up to 90 back). Catching up doesn't touch the streak. One missed day a week is forgiven once a streak is 2 or more.
- **Languages** load separately. `FZFILES` in `index.html` lists the question files for each one, in order. Add new files at the end of a list, or past and coming daily puzzles will change.
- **Fonts** live in `fonts/` (Lalezar, Lilita One, Readex Pro, Noto Naskh Arabic; SIL Open Font License) with the flag font (Twemoji, CC-BY 4.0).

## Accounts, leaderboard and groups

Optional, and off unless `site.config.json` has `"accounts": true`. The code is in `functions/api` (Cloudflare Pages Functions) and needs one D1 database bound to the Pages project as `DB`. The first request creates the tables.

- Players pick a name and a password. No email. The browser stretches the password (PBKDF2, 310,000 rounds) before sending it, and the server salts and hashes the result again. A recovery code, shown once, resets the password.
- One ranked daily per account per day, only while that day is running somewhere in the world. Puzzles run in the browser, so scores can be faked by someone determined. To take an account off every board, run `UPDATE users SET hidden = 1 WHERE key = 'name'` in the D1 console.
- Test locally from this folder: `npx wrangler pages dev . --d1 DB=test --compatibility-date 2026-06-01`.

### Email and Google sign-in

`"signin"` in `site.config.json` says which ways are offered: `"e"` an email with a 6-digit code, `"g"` Google, `"eg"` both, `""` only a name with a password. Secrets go in Cloudflare (Workers & Pages, fawazeer, Settings, Variables and secrets), never in this repo:

- Email: `RESEND_KEY` (or `BREVO_KEY`) and `MAIL_FROM`, such as `Fawazeer <login@your-domain>`. `MAIL_MAX` is the most codes sent in a day (95 if not set).
- Google: `googleId` in `site.config.json`, the public ID of an OAuth web client whose redirect address is `https://fawazeer.pages.dev/api/google-done`. No secret is needed: Google signs the answer and `functions/api` checks the signature. A new domain has to be added to that client first.

## Live rooms

Everyone plays on their own phone. The server is a second Cloudflare project, in `live/`: one Durable Object per room, which keeps the clock, the scores and the answers. It fits the free plan because a room sleeps between messages.

- It deploys from this repo: Workers & Pages, `fawazeer-live`, root directory `live`, deploy command `npx wrangler deploy`. It has no public address: the game's Pages project reaches it through a Durable Object binding called `ROOM`, and players connect to `/api/live/` on the game's own site.
- `"live": true` in `site.config.json` shows the button.
- `live/grade.js` is copied from `index.html` by the build, so typed answers are judged the same way everywhere.
- Test locally: run `npx wrangler dev` inside `live/`, and `npx wrangler pages dev . --d1 DB=test --do ROOM=Room@fawazeer-live` in the main folder.

## Daily notification

`live/bell.js` keeps one row per phone that turned it on (address from the browser, hour, time zone, language) and rings it through the browser's push service. It makes its own signing key the first time, so there is nothing to set up. The push is empty; `sw.js` writes the words on the phone. A phone that already played that day isn't rung, and one that ignores it 10 times in a row is dropped. Room for 8 x 4,000 phones.

On iPhone it only works after "Add to Home Screen". That is Apple's rule.

## Badges and the Ramadan league

Badges are worked out in `index.html` (`BADGES`, `badgesOn`) from days, streaks and bests, so an account carries them. The Ramadan board counts the 30 days from `ramadanStart` in `site.config.json`. If the moon sighting moves the date, change it **before the first day** and run the build: points already counted are not recounted. Preview with `?season=ramadan`.

## Languages

Every change of language goes through `setLang` in `index.html`. The language button shows on the home page and on screens that can redraw themselves (they call `re(...)` after `openOv`). A new screen that doesn't call `re` simply has no language button. A game under way keeps its language.

The language opened is, in order: the sender's, for challenge, group and room links (that visit only); `?lang=` on a plain link; the player's own last choice; the browser's. Links with `f=` (shared links and `/wa`, `/tt`...) don't override a choice already made.

## Game portals

`node tools/portal.mjs <folder>` builds the copy for CrazyGames and similar sites. They don't allow outside sign-in or links to other sites, so that copy has no accounts, live rooms, notifications, share links or footer. Zip the folder's contents and upload that. Rebuild it after every change to the game.

## Questions from players

Anyone can send a question from the home page. It waits in the `asks` table until the reviewer approves it on the game's own "Players' questions" screen, and only then reaches other players (`/api/asked`, pack id `players`). Three approved questions in a language switch the pack on. They never enter the daily.

The reviewer is the first signed-in account that opens the one-time link whose SHA-256 is `CLAIM` in `functions/api/_review.js`. To move the job to another account, make a new random token, put its hash there, and open `/#review=<token>`.

## Look-alike answers

Letter and sound puzzles with choices pick the real names closest to the right answer (`nearOf` in `index.html`). `q-near-en.js` and `q-near-ar.js` hold extra real names used only as wrong answers. Every name in them must be real: a made-up one would give the answer away.
