# বর্ণখাতা (Borno Khata)

A Bengali letter a day for children of 3 to 5, and a word game at `/game`: see a picture, say its Bengali word.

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

## Word game

- **Words** are in `data/game-words.json`. A word goes live once a native speaker has checked it and put their name in `reviewer`.
- **Speech test** is at `/game/speech-test`, wherever draft words are on. Say each native and borrowed word; it shows what Saaras heard, with and without word hints, and how often the game was right.
- **Points**: 100, 150 or 200 by difficulty, plus up to 20 for speed. Only the first try at a word each day (India time) counts, and a player's total adds up their best score on each word.
- **Endpoints**: `GET /game/items`, `POST /game/attempts`, `GET /game/leaderboard`. Recordings are passed to Sarvam and never stored.
