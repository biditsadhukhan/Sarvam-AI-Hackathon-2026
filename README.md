# বর্ণখাতা (Borno Khata)

A Bengali letter a day for children of 3 to 5; Listen and repeat at `/learn`; and a word game at `/game`: see a picture, say its native word. The last two teach Bengali, Hindi, Marathi, Telugu and Tamil.

The screens are in English, with a switch to Bengali. The language of the screens and the language to learn are separate choices, kept in the browser (`components/useSettings.ts`).

```
npm install
npm run dev     # needs SARVAM_API_KEY in .env
npm test        # answer matching, points and the word bank
```

## Settings

| Variable | What it does |
| --- | --- |
| `SARVAM_API_KEY` | Speech-to-text, text-to-speech and the letter picker. Server only |
| `DATABASE_URL` | Any Postgres. The game makes its one table on first use. Without it, the game plays but every try is practice |
| `GAME_DRAFT_WORDS=1` | Lets the live site use words nobody has reviewed. They are always on in `npm run dev` and on Vercel preview links |

## Look

Both apps are drawn like scenes from the manim animation library. Shared colours, type and buttons are in `app/globals.css`, and the game's own parts are in `app/game/game.css`. A picture is a list of outlines in `components/Picture.tsx` or `components/game/GamePicture.tsx`; `components/Strokes.tsx` draws them in order. Latin text and numbers use KaTeX's Computer Modern files in `app/fonts` (MIT), and Indian scripts use the Tiro faces.

## Listen and repeat

- **Two ways on**: every word, sentence or letter is played, then the learner taps Next, or turns on the microphone and says it. When it is right, the next one comes by itself. The letter app's lessons work the same way (`components/SayAlong.tsx`).
- **Sentences** are in `data/learn-lines.json`, reviewed like the game's words.
- **What counts as right** is in `lib/game/repeat.ts`. It is kinder than the game: sounds that learners and Saaras mix up count as the same, and a sentence may miss a small word.
- **The microphone** opens only after the learner agrees once, listens only after each playback, and turns off after silence, three misses or leaving the page. `POST /api/say` passes the recording to Sarvam and never stores it.

## Word game

- **Words** are in `data/game-words.json`. A word goes live once a native speaker has checked it and put their name in `reviewer`.
- **Swap it lines** are in `data/game-lines.json`, reviewed the same way. A line also waits for every word it swaps.
- **Speech test** is at `/game/speech-test`, wherever draft words are on. Say each native and borrowed word; it shows what Saaras heard, with and without word hints, and how often the game was right.
- **Generated-speech check**: `npm run speech-test -- bn results.json` has Bulbul say every word and line of a language and reports what the game got wrong, in about 4 minutes. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
- **Points**: 100, 150 or 200 by difficulty, plus up to 20 for speed. Swap it gives 100 × words swapped ÷ words marked. Only the first try at a word or line each day (India time) counts, and a player's total adds up their best score on each word.
- **Moving on**: in Name it, a pause of 1.5 seconds after speaking ends the answer, and a right answer moves to the next picture. In Swap it, a line with every word swapped moves to the next line.
- **Free talk and upload** report how much of the speech is Bengali: 100 × (1 − borrowed words ÷ all words), above 10 words. They earn no points and nothing is stored. The browser cuts an upload of up to 3 minutes into pieces of at most 25 seconds, because Sarvam's quick endpoint takes 30.
- **Endpoints**: `GET /game/items`, `POST /game/attempts`, `GET /game/leaderboard`. Recordings are passed to Sarvam and never stored.
