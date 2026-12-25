# Akshara

We think we speak one language, and mix in many. Talk for half a minute, and Akshara shows which languages your words came from and says the older word behind each borrowed one. It also teaches letters, words and sentences. Akshara (अक्षर, অক্ষর, అక్షరం, அட்சரம், ಅಕ್ಷರ) means "letter" in nearly every one of them.

- **Language mirror** at `/`, the main part and the first thing anyone sees: talk, and see which languages your words came from.
- **Explain** at `/explain`, for health workers and people who write health messages: pick a listener, explain something, and see which words they may miss.
- **Letters** at `/letters`: a letter a day for children of 3 to 5, from what they did that day.
- **Listen and repeat** at `/learn`: hear a word or a sentence and say it back.
- **Word games** at `/game/play`: see a picture, say its native word.

All five work in Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Odia and Punjabi, the languages Sarvam's Bulbul has voices for.

Nobody is asked anything before the first page. The app starts in English, and the language to learn starts as an Indian language among the browser's own, or Hindi. The landing page changes it in one tap; the button at the top of each part opens both choices. Both are kept in the browser (`components/useSettings.ts`). The app's name is in `lib/brand.ts`.

```
npm install
npm run dev     # needs SARVAM_API_KEY in .env
npm test        # answer matching, points, the word bank and every language
```

## Settings

| Variable | What it does |
| --- | --- |
| `SARVAM_API_KEY` | Speech-to-text, text-to-speech and the letter picker. Server only |
| `DATABASE_URL` | Any Postgres. The game makes its one table on first use. Without it, the game plays but every try is practice |
| `GAME_DRAFT_WORDS=1` | Lets the live site use words nobody has reviewed. They are always on in `npm run dev` and on Vercel preview links |

## Look

Both apps are drawn like scenes from the manim animation library. Shared colours, type and buttons are in `app/globals.css`, and the game's own parts are in `app/game/game.css`. A picture is a list of outlines in `components/Picture.tsx` or `components/game/GamePicture.tsx`; `components/Strokes.tsx` draws them in order. Latin text and numbers use KaTeX's Computer Modern files in `app/fonts` (MIT), and Indian scripts use the Tiro faces, or Noto Serif for Gujarati, Malayalam and Odia.

## Flow

- **Landing page** (`components/mirror/Landing.tsx`): a question, an example sentence that answers it, and one button. `example.ts` draws the sentence: its borrowed words light up and turn native where they stand. The native words need endings to fit; those are in `lib/mirror/speech.ts` and no native speaker has checked them.
- **Talking**: the first time, one screen shows a question to talk about and asks for agreement. After that the button starts at once. The browser's back button returns to the landing page.
- **The bar at the top** (`components/Top.tsx`) is the same on Mirror, Practise, Games and Letters. Practise and Games are left out of it while a language has no reviewed words.
- **One yellow button** (`.main`) on a screen: the thing to do next.
- `/game` sends old links to the landing page.

## Languages

- **Texts of the screens** are in `messages/`, one file for each language, with the English as the key. `npm run translate -- hi` has Sarvam fill in what a file lacks and leaves the rest alone, so corrections stay. All but the Bengali were translated by machine and need a native speaker's eye.
- **To learn**: `lib/game/languages.ts` lists the languages. Each also has its letters, first words and pictures in `data/letters.json`, its game words and sentences in `data/`, its name in the others in `data/language-names.json`, its prompts in `lib/game/prompts.ts`, its noun endings in `lib/game/endings.ts`, and its examples for the mirror in `lib/mirror/speech.ts`.
- **Letters** follow one set of rules for every script (`lib/letters.ts`), because Unicode lays them out alike. The Letters page says so while nobody has checked a language's letters: put a name in `reviewer` once someone has. Only Bengali has ready rhymes; elsewhere a page can do without one.
- Storage keys still begin with `borno-khata`, the app's first name, so that saved letter books are not lost.

## Listen and repeat

- **Two ways on**: every word, sentence or letter is played, then the learner taps Next, or turns on the microphone and says it. When it is right, the next one comes by itself. The letter app's lessons work the same way (`components/SayAlong.tsx`).
- **Sentences** are in `data/learn-lines.json`, reviewed like the game's words.
- **What counts as right** is in `lib/game/repeat.ts`. It is kinder than the game: sounds that learners and Saaras mix up count as the same, and a sentence may miss a small word.
- **The microphone** opens only after the learner agrees once, listens only after each playback, and turns off after silence, three misses or leaving the page. `POST /api/say` passes the recording to Sarvam and never stores it.

## Language mirror

- **What it does**: talk for half a minute, or upload up to 3 minutes. The words split into native and borrowed ones. Each borrowed word is listed with where it came from and, when there is one, a native word to hear. Up to five turn native in an animation that can be saved or shared as a silent video.
- **Sorting** is in `lib/mirror`. Saaras writes down the speech, with English words in Latin script. Sarvam Prism (`sarvam-prism`) and `gemma4` then each label every word. Where they disagree the word is shown as unsure, is not counted, and the speaker can settle it. The game's word bank overrules both.
- **What counts as borrowed**: words from English; Persian, Arabic or Turkish (shown together, since most arrived in Persian); Portuguese; another Indian language; or anywhere else. Words from Sanskrit count as native. Names and numbers are left out. A percentage needs more than 10 words.
- **Older loans** such as জানালা (Portuguese) are in `data/loans.json`, with a native word where one is known. Claude wrote that list and no native speaker has checked it. For words not on it, `gemma4` and Sarvam Prism must both name the same origin; otherwise the word counts as native. No word on the list is ever offered as a native one, even if the word game accepts it.
- **Native words** come from the word bank or `data/loans.json`, or are proposed and then checked by `gemma4`. They are not reviewed by a person, so the screen says so and each can be left out.
- **Own voice**: after a recording made in the app (not an upload), an adult can agree to hear their richest sentence in their own voice, with the native words put in. Sarvam's instant voice cloning gets 12 seconds of that recording with the one request, so no voice is saved. The server signs the words it heard with a fingerprint of the recording (`lib/mirror/voice.ts`), so the voice can say nothing else. They agree again each time.
- **Check**: `npm run mirror-test` has Bulbul say 10 Bengali sentences and reports how they were sorted; `npm run mirror-test -- all` tries one sentence in each of the other languages. It needs `SARVAM_API_KEY`.
- **Animation**: `components/mirror/scene.ts` draws the scene as a function of time, for the screen and the video alike. `morph.ts` blends the outlines of two words, in any script. `clip.ts` makes the video in the browser with Mediabunny (MPL-2.0).
- **Privacy**: `POST /game/mirror` and `POST /game/mirror/voice` pass the recording and its text to Sarvam and store neither. The video is made on the device.

## Explain: will they understand you?

- **What it does**: pick who you are talking to (a patient in a village, a grandmother, a first-time insurance customer, or radio news listeners) and a topic, then say it or paste a written message. The words that listener may miss are marked, each with easier words to hear when there are safe ones. Then say it again and watch the count drop.
- **Hard is not the same as borrowed**: औषधि is hard for a patient and BP is not. For news it is the other way round: formal words stay, and English ones are marked.
- **Insurance terms are explained, not replaced**: premium or waiting period stands in the policy, so it has to be said. A term stops counting as hard once the speaker also says what it means. The explanations are in `data/insurance-words.json` (Hindi and Bengali). A model may mark further words for a customer but its wording is never shown, and the amounts and dates are shown as locked.
- **Did you say it all?** Each topic has points the listener has to take away (`lib/explain/topics.ts`), so dropping half the message does not count as a better try.
- **Numbers left out**: an amount, dose or date in digits that was in the first try and is missing from a later one is pointed out.
- **Where the easier words come from**: `data/health-words.json` first (Hindi and Bengali), then `gemma4`, which proposes words and checks them in a second call. A word without a clear yes stays marked with nothing offered. The screen says which are unchecked. Claude wrote the list; put a name in `reviewer` once someone who knows the field and speaks the language has checked an entry.
- **Filling the message box** (`components/message/Fill.tsx`, `POST /explain/read`): a photo of a leaflet is read by Document AI; a spoken message is written down by Dictate, without the ums and with "two, no, one tablet" as one; a text in English letters goes through Language ID, and is then translated by Mayura when it is English, or put in its own letters by Transliterate when it is Hindi typed as "roz ek goli". Language ID also notices a message in another language than the one chosen.
- **Does it still say the same?** (`components/message/Same.tsx`, `POST /explain/same`): the first message and the latest are shown in English by Sarvam Translate. Prism and `gemma4` check every sentence of the first one, and it is listed as lost unless both find it in the new message. `npm run message-test` measures this on 70 sentences Claude wrote: 1 of 35 changes was missed and 2 of 35 good ones doubted.
- **Limits kept in code** (`lib/explain/find.ts`): numbers and the words next to them are never touched, so no dose changes, and the app never rewrites a message by itself.
- **Privacy**: `POST /explain/check` passes the recording or the text to Sarvam and stores neither. The same goes for `/explain/read` and `/explain/same`. Sarvam itself keeps documents: its pages on Document AI say 45 days in one place and 8 in another, so the app says up to 45 and asks for printed pages without patient details. The browser shrinks a photo first, which also drops its location.
- **Check**: `npm run explain-test` reads 20 typed sentences and reports hard words missed and words marked for nothing. It needs `SARVAM_API_KEY`.

## Word game

- **Words** are in `data/game-words.json`. A word goes live once a native speaker has checked it and put their name in `reviewer`.
- **Swap it lines** are in `data/game-lines.json`, reviewed the same way. A line also waits for every word it swaps.
- **Speech test** is at `/game/speech-test`, wherever draft words are on. Say each native and borrowed word; it shows what Saaras heard, with and without word hints, and how often the game was right.
- **Generated-speech check**: `npm run speech-test -- bn results.json` has Bulbul say every word and line of a language and reports what the game got wrong, in about 4 minutes. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
- **Points**: 100, 150 or 200 by difficulty, plus up to 20 for speed. Swap it gives 100 × words swapped ÷ words marked. Only the first try at a word or line each day (India time) counts, and a player's total adds up their best score on each word.
- **Moving on**: in Name it, a pause of 1.5 seconds after speaking ends the answer, and a right answer moves to the next picture. In Swap it, a line with every word swapped moves to the next line.
- **Free talk and upload** are no longer in the game, since the mirror does both; `POST /game/attempts` still answers them. They report how much of the speech is native: 100 × (1 − borrowed words ÷ all words), above 10 words. They earn no points and nothing is stored. The browser cuts an upload of up to 3 minutes into pieces of at most 25 seconds, because Sarvam's quick endpoint takes 30.
- **Endpoints**: `GET /game/items`, `POST /game/attempts`, `GET /game/leaderboard`. Recordings are passed to Sarvam and never stored.
