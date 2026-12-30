# How Akshara is built

For people working on the code. What the app is and why is in the [README](../README.md).

[Run it](#run-it) · [Part by part](#part-by-part) · [Sarvam inside](#sarvam-inside) · [Tests and limits](#how-we-know-it-works-and-where-it-does-not)

## Run it

Next.js and TypeScript, on Vercel.

Nobody is asked anything before the first page. The app starts in English, and the language to learn starts as an Indian language among the browser's own, or Hindi. The globe at the top of every part opens both choices, and a wide screen also lists the languages on the first page. Both are kept in the browser (`components/useSettings.ts`). The app's name is in `lib/brand.ts`.

```
npm install
npm run dev     # needs SARVAM_API_KEY in .env
npm test        # answer matching, points, the word bank, hard words and every language
```

### Settings

| Variable | What it does |
| --- | --- |
| `SARVAM_API_KEY` | Speech-to-text, text-to-speech and the letter picker. Server only |
| `DATABASE_URL` | Any Postgres. The game makes its one table on first use. Without it, the game plays but every try is practice |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Accounts, for the leaderboard. Without them the login link is hidden |
| `CONNECTOR_KEY` | Turns on the connector for Indus Cowork at `/mcp`. A random key of 24 letters or more; without it the connector is off |
| `SARVAM_CALL_KEY`, `SARVAM_CALL_AGENT`, `SARVAM_CALL_FROM`, `CALL_CODE` | Let the agent ring a real phone. All four are needed, else it is not shown. See [phone.md](phone.md) |
| `GAME_DRAFT_WORDS=1` | Lets the live site use words nobody has reviewed. They are always on in `npm run dev` and on Vercel preview links |

### Limits

Every call to Sarvam counts against three limits in `lib/server.ts`: one for each browser and one for each address, both in ten minutes, and one for everyone in a day. A browser is told apart by a random number in a cookie (`proxy.ts`), kept for a day. So ten busy people can share one Wi-Fi, and a script that throws the cookie away still meets the limit of its address. They are counted in the memory of each server instance. Sarvam's own limit for the API key comes on top of these.

### Checking words, and testing with people

- **Checking**: `/review` lists the health and insurance words in Hindi, Bengali and Malayalam. A speaker who knows the field marks each as right, corrects it or calls it wrong, and saves a file. `npm run review -- file.json` puts their name, and their corrections, into `data/`. What they called wrong is printed and stays unchecked. The words for the games are not on it yet.
- **Hackathon texts**: `docs/submission.md` has the pitch, ready to copy.
- **Testing**: `docs/user-test.md` is the plan for 5 to 10 people on their own phones. `/results` shows the first tries kept in a browser as lines for a spreadsheet. No session has been held yet.

### Part by part

Tap a part to open it.

<details>
<summary><b>Look</b></summary>

`components/Listener.tsx` draws the six people, with a face that shows whether they follow, and `components/Sketch.tsx` has the drawings of the prescription and practice pages.

The people, the parts and the six problems are listed once in `components/places.tsx`: the first page, the page of each problem, its addresses, the menu and the line under the bar all come from it. The listeners speak with women's voices, so they are drawn as women.

The look is plain: cards on a quiet ground, one typeface, solid shapes. Orange always marks a word that may be hard for the listener, and green the word to say instead. The one button to press next is green in the light look and white in the dark one, which is a neutral charcoal. The app follows the device, and the sun or moon in the bar changes it by hand; `components/theme.ts` does that, and every colour is named twice at the top of `app/globals.css`. Shared type and buttons are in the same file, and the game's own parts are in `app/game/game.css`. A picture is a list of flat shapes in `components/Picture.tsx` or `components/game/GamePicture.tsx`, drawn by `components/Strokes.tsx`. The type is Anek by Ek Type (OFL, from Google Fonts), one design for English and all ten scripts.

</details>

<details>
<summary><b>Flow</b></summary>

- **First page** (`components/explain/Tour.tsx`): the motto, three short scenes to play (`components/explain/Quick.tsx`), the six problems as six cards, and one sentence in four feelings (`components/explain/Feelings.tsx`). Nothing else, so that it can be understood in a minute.
- **The scenes** (`components/explain/Stage.tsx`, sentences in `lib/quick.ts`): she says yes, you guess what she will do, and the drawing shows her doing it. Tap the hard words, and each turns into the everyday word, until she does the right thing. One of the three did understand, so neither answer is always right. The voices are recorded once with Sarvam's latest TTS model (`npm run stories` writes `public/quick`), so the page needs no login, no microphone and no call to Sarvam. The sound can be switched off, and all that is said stands under the picture. At the end you can send it to a friend, or say what you think in a post on X that opens with a short text. The account it names is `FEEDBACK` in `lib/brand.ts`.
- **The same scene ends a real lesson** (`Ending` in `components/explain/Stage.tsx`): in the first lesson of the clinic, of insurance and with your grandmother, one point of the lesson decides it (`lesson` in `lib/quick.ts`), as the listener understood it at the end.
- **How a lesson goes** (`/how`, `components/explain/How.tsx`): the four steps as a short demo that plays by itself (not with reduced motion), two facts to guess, and what is different.
- **One gesture everywhere**: a hard word is orange, and a tap turns it into the everyday word in green, and back (`components/Swap.tsx`). It works in the scenes, in the examples and in the result of a lesson, on the sentence you said yourself. The listener's face follows: puzzled, listening, glad (`moodAt`).
- **The people** (`components/Listener.tsx`) breathe, blink, nod with their yes, and look at the pointer or at the place that was touched. The two facts are guessed before they are shown. All of it is plain CSS and one listener on the window, with no animation library. With reduced motion nothing moves, and nothing is lost.
- **A page for each problem** (`components/explain/Problem.tsx`): `/clinic`, `/insurance`, `/grandmother`, `/code`, `/child` and `/own-words`. What goes wrong, what you learn, its lessons with your progress, and what else there is for it. Nothing on it belongs to another problem. Below are the problems before and after it.
- **Where you are**: a line under the bar on every other page, from the first page down, such as Home › 1. At the clinic › High blood pressure. On a phone it is one step, back to the page above.
- **Lessons** (`components/explain/Lesson.tsx`) open below their problem, as in `/clinic/bp`. The course is `LESSONS` in `lib/explain/topics.ts`. What came across the first time and the best time is kept in the browser (`understood` in `lib/practice/deck.ts`).
- **Something of your own** opens at `/clinic/own`, `/insurance/own` or `/grandmother/own`, so the page already knows who listens, and the news at `/own-words/news`. An example (`components/Example.tsx`) shows one sentence with hard words and again with everyday ones. Each page has its own in `lib/explain/hero.ts` (a child who loses water, a late premium, a power cut, rain on the news), and **Try an example** there fills in the same one. No native speaker has checked them.
- **How to use it** (`components/HowTo.tsx`): three steps for every part, at the top of its page, with **Hear it** to have the part explained aloud. The card opens by itself the first time someone visits a part; the browser remembers which were seen.
- **One path** (`components/explain/Explain.tsx`): say it, see it, answer them, remember it. `components/Steps.tsx` shows where you are, here and in the prescription helper.
- **Every part leads on** (`components/Onward.tsx`): from a clear message to practising its words and the prescription, from the mirror to someone who would miss those words, from the challenge back to explaining.
- **The mirror's first screen** (`components/mirror/Landing.tsx`): a question, an example sentence with its borrowed words marked and again with native ones, and one button. The native words need endings to fit; those are in `lib/mirror/speech.ts` and no native speaker has checked them.
- **Try an example** in the mirror sends `public/samples`, a generated recording of that sentence, through the same `POST /game/mirror` as a real one. `npm run samples` makes the recordings again after a change to the sentences.
- **Talking**: the first time, one screen shows a question to talk about and asks for agreement. After that the button starts at once. The browser's back button returns to the first screen of the part.
- **The bar at the top** (`components/Top.tsx`) is the same everywhere. Its menu has the six problems, your practice and the guide. Listen and repeat and Word games are left out while a language has no reviewed words.
- **One main button** (`.main`) on a screen: the thing to do next. It is green in the light look and white in the dark one.
- Old links still work: `/explain` goes to the first page, `/game` to the mirror, `/?to=patient&lesson=bp` to `/clinic/bp` and `/letters?stories` to `/stories`.

</details>

<details>
<summary><b>Languages</b></summary>

- **Texts of the screens** are in `messages/`, one file for each language, with the English as the key. `npm run translate -- hi` has Sarvam fill in what a file lacks and leaves the rest alone, so corrections stay. All but the Bengali were translated by machine and need a native speaker's eye.
- **To learn**: `lib/game/languages.ts` lists the languages. Each also has its whole alphabet with words in `data/alphabets.json`, its first words with a rhyme in `data/letters.json`, its game words and sentences in `data/`, its name in the others in `data/language-names.json`, its prompts in `lib/game/prompts.ts`, its noun endings in `lib/game/endings.ts`, and its examples for the mirror in `lib/mirror/speech.ts`.
- **The whole alphabet** of each language is on `/letters`, 505 letters in all: vowels, consonants, and what comes after them (conjuncts, dotted letters, signs). `data/alphabets.json` has up to two words for each, as `word=picture`, and under `said` the name of a letter whose sign the voice cannot say, such as ৎ. A few letters, such as ङ, begin no everyday word, and the lesson says so. Old letters that no primer teaches are listed in `tests/languages.test.ts`, which fails when any other one is missing. The pictures are drawn in `components/art.ts`. Claude chose the words, and no native speaker has checked them.
- **Letters from your day** follow one set of rules for every script (`lib/letters.ts`), because Unicode lays them out alike. `reviewer` in the letters' data holds the name of whoever has checked them. Only Bengali has ready rhymes; elsewhere a page can do without one.
- Storage keys still begin with `borno-khata`, the app's first name, so that saved letter books are not lost.

</details>

<details>
<summary><b>Listen and repeat</b></summary>

- **Two ways on**: every word, sentence or letter is played, then the learner taps Next, or turns on the microphone and says it. When it is right, the next one comes by itself. The letter app's lessons work the same way (`components/SayAlong.tsx`).
- **Sentences** are in `data/learn-lines.json`, reviewed like the game's words.
- **What counts as right** is in `lib/game/repeat.ts`. It is kinder than the game: sounds that learners and Saaras mix up count as the same, and a sentence may miss a small word.
- **The microphone** opens only after the learner agrees once, listens only after each playback, and turns off after silence, three misses or leaving the page. `POST /api/say` passes the recording to Sarvam and never stores it.

</details>

<details>
<summary><b>Language mirror</b></summary>

- **What it does**: talk for half a minute, or upload up to 3 minutes. The words split into native and borrowed ones. Each borrowed word is listed with where it came from and, when there is one, a native word to hear. Up to five turn native in an animation that can be saved or shared as a silent video.
- **Sorting** is in `lib/mirror`. Saaras writes down the speech, with English words in Latin script. Sarvam Prism (`sarvam-prism`) and `gemma4` then each label every word. Where they disagree the word is shown as unsure, is not counted, and the speaker can settle it. The game's word bank overrules both.
- **What counts as borrowed**: words from English; Persian, Arabic or Turkish (shown together, since most arrived in Persian); Portuguese; another Indian language; or anywhere else. Words from Sanskrit count as native. Names and numbers are left out. A percentage needs more than 10 words.
- **Older loans** such as জানালা (Portuguese) are in `data/loans.json`, with a native word where one is known. Claude wrote that list and no native speaker has checked it. For words not on it, `gemma4` and Sarvam Prism must both name the same origin; otherwise the word counts as native. No word on the list is ever offered as a native one, even if the word game accepts it.
- **Native words** come from the word bank or `data/loans.json`, or are proposed and then checked by `gemma4`. They are not reviewed by a person; the screen says that AI suggested them and can be wrong, and each can be left out.
- **Own voice**: after a recording made in the app (not an upload), an adult can agree to hear their richest sentence in their own voice, with the native words put in. Sarvam's instant voice cloning gets 12 seconds of that recording with the one request, so no voice is saved. The server signs the words it heard with a fingerprint of the recording (`lib/mirror/voice.ts`), so the voice can say nothing else. They agree again each time.
- **Check**: `npm run mirror-test` has Bulbul say 10 Bengali sentences and reports how they were sorted; `npm run mirror-test -- all` tries one sentence in each of the other languages. It needs `SARVAM_API_KEY`.
- **Animation**: `components/mirror/scene.ts` draws the scene as a function of time, for the screen and the video alike. `morph.ts` blends the outlines of two words, in any script. `clip.ts` makes the video in the browser with Mediabunny (MPL-2.0).
- **Privacy**: `POST /game/mirror` and `POST /game/mirror/voice` pass the recording and its text to Sarvam and store neither. The video is made on the device.

</details>

<details>
<summary><b>Explain: will they understand you?</b></summary>

- **What it does**: pick who you are talking to (a patient in a village, a grandmother, a first-time insurance customer, or radio news listeners) and a topic, then say it or paste a written message. The words that listener may miss are marked, each with easier words to hear when there are safe ones. Then say it again and watch the count drop.
- **Hard is not the same as borrowed**: औषधि is hard for a patient and BP is not. For news it is the other way round: formal words stay, and English ones are marked.
- **Insurance terms are explained, not replaced**: premium or waiting period stands in the policy, so it has to be said. A term stops counting as hard once the speaker also says what it means. The explanations are in `data/insurance-words.json` (Hindi and Bengali). A model may mark further words for a customer but its wording is never shown, and the amounts and dates are shown as locked.
- **Did you say it all?** Each topic has points the listener has to take away (`lib/explain/topics.ts`), so dropping half the message does not count as a better try.
- **She talks back** (`components/explain/Talk.tsx`, `POST /explain/talk`): she nods first (`nod`, a fixed sentence that is different for each listener), and the speaker asks her to say it back (`SAY_BACK`). Then plain code in `lib/explain/gaps.ts` picks up to three gaps, a word and then what was left out. `gemma4` puts each into a question and says whether the answer was clear, unclear or the opposite of the point (`lib/explain/listener.ts`). Saaras hears the answer and Bulbul speaks for her. An unclear answer can be tried twice. Radio listeners cannot answer, so they do not ask.
- **Suggested answers** are marked as AI. One with a number in it is never offered, and neither is one that mixes in another language. What she takes away is ticked from which points were said or came across, not from what the model says.
- **Voice note** (`components/explain/Note.tsx`, `POST /explain/voice`): a message without hard words can be read out by Bulbul and shared or saved. It reads the speaker's own words and changes nothing.
- **Numbers left out**: an amount, dose or date in digits that was in the first try and is missing from a later one is pointed out.
- **Where the easier words come from**: `data/health-words.json` first (Hindi and Bengali, and a few words in Malayalam), then `gemma4`, which proposes words and checks them in a second call. A word without a clear yes stays marked with nothing offered. The screen says which are unchecked. Claude wrote the list; put a name in `reviewer` once someone who knows the field and speaks the language has checked an entry.
- **Filling the message box** (`components/message/Fill.tsx`, `POST /explain/read`): a photo of a leaflet is read by Document AI; a spoken message is written down by Dictate, without the ums and with "two, no, one tablet" as one; a text in English letters goes through Language ID, and is then translated by Mayura when it is English, or put in its own letters by Transliterate when it is Hindi typed as "roz ek goli". Language ID also notices a message in another language than the one chosen.
- **Does it still say the same?** (`components/message/Same.tsx`, `POST /explain/same`): the first message and the latest are shown in English by Sarvam Translate. Prism and `gemma4` check every sentence of the first one, and it is listed as lost unless both find it in the new message. `npm run message-test` measures this on 70 sentences Claude wrote: 1 of 35 changes was missed and 2 of 35 good ones doubted.
- **Limits kept in code** (`lib/explain/find.ts`): numbers and the words next to them are never touched, so no dose changes, and the app never rewrites a message by itself. Only the agent writes another version, and only when asked.
- **Before and after** (`components/explain/Change.tsx`): the speaker's own words are compared with their own first time, also from another day (`took` in `lib/practice/deck.ts`), and the example only with the example. A number is left out when the app gave the answers. The picture to share is drawn in the browser and has no word of what was said.
- **The agent** (`components/explain/Clear.tsx`, `POST /explain/clear`, `lib/explain/agent.ts`): `gemma4` drafts. Then, for each draft: the same search for hard words as for a speaker, `kept` for every sentence of the original (Prism and `gemma4` must both agree), a question about anything added, and the listener who says it back. What was wrong goes into the next draft, up to three. Plain code in `lib/explain/draft.ts` compares the numbers, keeps the names PIN, OTP and ORS, and refuses other scripts and English words. Only a draft that lost and added nothing is offered. It is not there for policies and the news, nor for more than 8 sentences. The steps are streamed, one JSON object a line. A text of the agent does not count as the speaker's own try.
- **The agent talks to a real person** (`/agent`, `components/agent`, `lib/agent`):
  - *Getting it ready* (`Give.tsx`): an English message is translated by Mayura. `gemma4` then writes down in English what stands there for each sentence, and compares (`doubts` in `lib/agent/translate.ts`). When something differs, Sarvam Translate tries too, and the better one is taken. Then the agent of the lessons looks for easier words, and the result is compared with the English again. What is still in doubt is named, and each line has its literal English under it. Eight sentences at most. A policy keeps its words.
  - *Reaching them* (`Ways.tsx`, `Code.tsx`): WhatsApp, Telegram, email, the share sheet of the phone, copying the link, or a QR code drawn in the browser. The message is in the part of the link after the #, as in a lesson.
  - *The call* (`Call.tsx`): plain code decides what comes next (`lib/agent/course.ts`), not a model. It reads the approved lines, asks for their own words, takes one missing point at a time, up to two more times each, the second time slower, and then stops. `POST /agent/voice` is Bulbul v4 Flash. `POST /agent/heard` is Saaras and then `gemma4`, which has to quote the words that show a point was understood; a yes without words does not count (`lib/agent/judge.ts`, `read.ts`). A question is written down and never answered.
  - *The answer* (`Result.tsx`): a second link with what was clear at once, after another try or not, their words, and their question.
  - *Around it*: a message shared from another app arrives at `POST /agent/in`, which moves it behind the # without keeping it. `app/manifest.ts` lets a phone put Akshara on its home screen. The grandmother page has a button for 1930, India's helpline for online fraud.
  - *A real phone* (`Dial.tsx`, `POST /agent/dial`, `lib/agent/phone.ts`): off until it is set up, and not tried yet. See [phone.md](phone.md).
- **Ask a real person** (`components/explain/Real.tsx`, `/listen`): the message is packed into the part of the link after the #, which browsers never send to a server (`lib/explain/link.ts`), so there is no database. Bulbul reads it out through `POST /explain/voice`. Saaras hears the answer, and `gemma4` says which points reached them (`POST /explain/back`, `reached` in `lib/explain/listener.ts`). The answer goes back in a second link, which they send themselves. Two bytes at the start show when a chat app has cut a link off. The speaker's own voice is not sent, only their words. The page is in the language of the message, with a button for English.
- **Privacy**: `POST /explain/check` passes the recording or the text to Sarvam and stores neither. The same goes for `/explain/read`, `/explain/same`, `/explain/talk`, `/explain/back` and `/explain/voice`. Sarvam itself keeps documents: its pages on Document AI say 45 days in one place and 8 in another, so the app says up to 45 and asks for printed pages without patient details. The browser shrinks a photo first, which also drops its location.
- **Check of the agent**: `npm run agent-test` has it judge 24 answers and compare 20 translated sentences. It needs `SARVAM_API_KEY`.
- **Check**: `npm run explain-test` reads 20 typed sentences and reports hard words missed and words marked for nothing. It needs `SARVAM_API_KEY`.

</details>

<details>
<summary><b>Code: read a project in your own language</b></summary>

`/code?repo=…` (`components/code/`, `app/code/`, `lib/code/`). The address also holds the file and the line, so a place in a project can be shared.

- **Which links work** is in `lib/code/link.ts`: public projects on github.com and gitlab.com, and nothing else. The server asks those two hosts only, and follows no redirect.
- **Reading it** (`lib/code/unpack.ts`): one download of the archive, unpacked in memory, with limits on what comes over the wire (40 MB), what it unpacks to and what is kept. Nothing is written to disk and nothing in it is run. Folders of other people's code and generated files are left out. The last six projects stay in memory for 15 minutes.
- **The map** (`lib/code/graph.ts`) is plain code: it reads the import lines of JavaScript, TypeScript, Python, Go, Java, Kotlin, Rust, C, PHP, Ruby, Dart and more, groups the files into at most nine parts, and puts what starts things above what it uses. A small project is shown file by file. Tests are left out.
- **The words** (`lib/code/ask.ts`) are Gemma 4's, on Sarvam. It is given the map and explains it; it does not draw it. Code is handed over as data, and an answer in the wrong script or without the asked shape is thrown away and asked for once more. Sarvam 105B was tried on the same files: as fast, but it left out lines and explained less simply.
- **Places in an answer** are checked: a line that does not exist is dropped.
- **Speaking and hearing**: Bulbul v4 Flash and Saaras v4, as everywhere (`POST /code/tell`). Recordings are not stored.
- **Check**: `tests/code.test.ts`.

</details>

<details>
<summary><b>My practice</b></summary>

`/practice` (`components/practice/`) is where the hard words of every first try go, if there is an easier word for them.

- **When a word comes back** is in `lib/practice/deck.ts`: after 1, 3, 7, 21 and 60 days, and the same day when it was missed. At most 8 words a round.
- **Checking**: `POST /api/say`, as in Listen and repeat. "खाना या लेना" is two answers, and either counts. A meaning of more than four words can be said in many ways, so the learner judges that alone.
- **First tries** are counted from your own words, never from the example.
- **Someone new** can start with five words from our list, where we have one.
- **Privacy**: words, results and days are kept in the browser under `akshara-practice`, and can be deleted on the page.
- **The examples** of the lessons are in `lib/explain/topics.ts`, a formal and a simple one for each language. Claude wrote them, and no native speaker has checked them.

</details>

<details>
<summary><b>Prescription helper</b></summary>

`/health` turns a prescription into a talk the patient can follow, in `components/health/`.

1. **Photo**: the worker blacks out the patient's name. The boxes are drawn into the picture before it leaves the phone.
2. **Reading**: Document AI copies each medicine's words off the paper. Plain code in `lib/health/plan.ts`, not an AI, turns "1-0-1", "BD" or "SOS" into times of the day. Whatever is unclear is marked, and a weekly medicine is never read out as daily.
3. **Checking**: nothing is spoken until the worker has compared every medicine with the paper and ticked it.
4. **Talk**: Bulbul explains each medicine and asks when the patient will take it. Saaras hears the answer, and a wrong one is explained again. Then the patient can ask questions. Only what stands on the paper is answered; the rest is listed for the worker.
5. **Plan**: a picture in the patient's language to send or print.

- **No AI writes what the patient hears.** Every sentence is put together from fixed parts in `lib/health/lines.ts`. The routes take a medicine or the name of a line, never free text. The model only picks a code: which times were said, or which medicine a question is about.
- **Not checked yet**: no doctor and no native speaker has read these sentences, and only made-up prescriptions have been tried, none in real handwriting.
- **Privacy**: photos and recordings are passed to Sarvam and not stored here. Sarvam may keep a document for up to 45 days.

</details>

<details>
<summary><b>Story time</b></summary>

`/stories` has three tiny stories in each of the ten languages, about the two words of a letter: a spoon that cannot see until it puts on the glasses, a fox that meets itself in the river. The picture of whoever is speaking bounces, shivers or droops with the voice, and the letter's words are lit up in the text.

- **Ready stories** are in `data/stories.json`. `npm run stories` has Sarvam's latest TTS model perform each line, has Saaras listen to the take, and keeps the closest of up to three. The recordings are in `public/stories`, so playing them needs no call and no wait.
- **The family's own story**: when a parent tells what the child did today, the app also writes a story around the two words of the page. The parent reads and can change it before the child hears it. Sarvam's latest TTS model performs it line by line while the lesson runs. If it is busy, Flash reads the line plainly.
- **Six feelings and two sounds** are used: happy, sad, fear, confused, whisper, shout, a laugh and a sigh. The model's other tags never reach a story (`lib/story/parts.ts`), and tags typed into one are refused. Only the two sentences in `lib/feelings.ts`, which `npm run stories` records too, are also said in anger.
- Sarvam's latest TTS model is in early access: the API key needs it switched on by Sarvam. Without it, new stories are read by Flash, and the ready ones play as they are.
- **Not checked yet**: AI helped write the stories, and no native speaker has read them.

</details>

<details>
<summary><b>Guide and voice guide</b></summary>

`/guide` says what each part does, in writing and out loud. **Talk to me**, the glowing button on every first screen (`components/guide/Guide.tsx`), is a voice agent:

- One tap starts a talk. It greets, listens, answers in the language you spoke (ten Indian languages or English), and listens again.
- "Open a story for my daughter" opens the part without ending the talk, and the agent explains it there. "How does that work?" is about what it said last, and "what do I do here?" about the page you are on.
- A tap on the orb cuts in while it speaks. The talk ends when nobody speaks, when you say you are done, or as soon as you use the page, so the microphone is never on without the glowing orb.

Saaras hears, Gemma 4 picks, Bulbul v4 Flash speaks. It cannot make up a feature: the model only picks a topic in `lib/guide/topics.ts`, and the answer is that topic's own text. Anything else, such as what a medicine is for, gets "I can only help with this app".

</details>

<details>
<summary><b>Connector for Indus Cowork</b></summary>

`/mcp` lets agents in [Indus Cowork](https://www.sarvam.ai/indus-cowork), or any app that speaks MCP, use the word checker. A health education team can paste a leaflet and get a simpler one, checked, in several languages. Setting it up takes a few minutes: [docs/cowork.md](cowork.md).

| Tool | What it does | Sarvam inside |
| --- | --- | --- |
| `find_hard_words` | Marks what a patient, elder, customer or radio listener may miss, with easier words | Gemma 4 |
| `put_in_language` | Puts English, or a language typed in English letters, into the language | Language ID, Mayura, Transliterate |
| `compare_versions` | Says what a simpler version may have lost, and gives both in English | Prism, Gemma 4, Sarvam Translate |

The agent rewords; the app checks. The connector needs `CONNECTOR_KEY`, stores nothing, and allows 120 uses in ten minutes on each server instance (`lib/connector`). **Not tried yet** inside Cowork itself, only with the official MCP client.

</details>

<details>
<summary><b>The grandmother challenge</b></summary>

`/challenge` gives a silly task and half a minute. English words that have a word of the language cost points; "bus", and old borrowed words such as দোকান, are free. The score is 100 × (share of words that were not such English ones)², and less for fewer than 25 different words (`lib/challenge/score.ts`). The server works it out. The first try at each task each day goes on the leaderboard of someone who is logged in; for others it is practice.

</details>

<details>
<summary><b>Accounts</b></summary>

`/login` asks for a language first, then an email and password, then the name for the leaderboard. Supabase keeps the accounts, and only this server talks to it (`lib/account.ts`): the tokens are in cookies that scripts cannot read. Only the leaderboard needs a login. To switch it on:

1. Make a Supabase project. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `DATABASE_URL` (its connection pooler's address).
2. Under Authentication, URL Configuration, set the site URL and allow `https://your-address/login` as a redirect.
3. Supabase's own mail sends only a few messages an hour. Set up SMTP, or turn off **Confirm email** for a demo.

Without these settings the login link is hidden and everything else works.

</details>

<details>
<summary><b>Word game</b></summary>

- **Words** are in `data/game-words.json`. A word goes live once a native speaker has checked it and put their name in `reviewer`.
- **Swap it lines** are in `data/game-lines.json`, reviewed the same way. A line also waits for every word it swaps.
- **Speech test** is at `/game/speech-test`, wherever draft words are on. Say each native and borrowed word; it shows what Saaras heard, with and without word hints, and how often the game was right.
- **Generated-speech check**: `npm run speech-test -- bn results.json` has Bulbul say every word and line of a language and reports what the game got wrong, in about 4 minutes. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
- **Points**: 100, 150 or 200 by difficulty, plus up to 20 for speed. Swap it gives 100 × words swapped ÷ words marked. Only the first try at a word or line each day (India time) counts, and a player's total adds up their best score on each word.
- **Moving on**: in Name it, a pause of 1.5 seconds after speaking ends the answer, and a right answer moves to the next picture. In Swap it, a line with every word swapped moves to the next line.
- **Free talk and upload** are no longer in the game, since the mirror does both; `POST /game/attempts` still answers them. They report how much of the speech is native: 100 × (1 − borrowed words ÷ all words), above 10 words. They earn no points and nothing is stored. The browser cuts an upload of up to 3 minutes into pieces of at most 25 seconds, because Sarvam's quick endpoint takes 30.
- **Endpoints**: `GET /game/items`, `POST /game/attempts`, `GET /game/leaderboard`. Recordings are passed to Sarvam and never stored.

</details>

## Sarvam inside

Every bit of AI in the app runs on Sarvam. No other AI service is used.

### Models, and where each one works

| Model | What it does here | Where in the app | Code |
| --- | --- | --- | --- |
| **Sarvam's latest TTS model**, in early access | Acts out children's stories: it laughs, whispers, gets scared and calls out. Says one sentence in four feelings | Story time, the family's own story, Same words, four feelings | `lib/story/write.ts`, `lib/feelings.ts`, `scripts/stories.ts` |
| **Bulbul v4 Flash** `bulbul:v4-flash` | Everything that must answer at once: words, letters, the talk with a patient, code explained out loud, the voice guide | Explain, Code, Mirror, Letters, Games, Health, Guide | `app/api/speak`, `app/health/speak`, `lib/guide/ask.ts` |
| **Saaras v4** `saaras:v4` | Hears every recording. Code-mixed mode keeps English words in Latin letters, the first clue to a borrowed word. For the guide it also finds out which language was spoken | Everywhere you speak | `lib/game/hear.ts`, `lib/guide/ask.ts` |
| **Sarvam 105B** `sarvam-105b` | Picks a child's letter of the day, writes its rhyme, checks that a new story is safe for a child, and translated most of the screens | Letters, Story time | `app/api/page`, `lib/story/write.ts`, `scripts/translate.ts` |
| **Gemma 4**, on Sarvam's API `gemma4` | Explains code, plays the listener who asks and judges your answers, finds hard words and easier ones, writes the stories, understands the patient's answers, and picks the guide's topic | Code, Mirror, Explain, Story time, Health, Guide | `lib/code/ask.ts`, `lib/explain/ask.ts`, `lib/mirror/ask.ts`, `lib/health/ask.ts`, `lib/guide/ask.ts` |
| **Prism** `sarvam-prism` | Labels where each word came from, and checks that a simpler message still says the same | Mirror, Explain | `lib/mirror/ask.ts`, `lib/message/ask.ts` |
| **Mayura** `mayura:v1` | Translates an English message into everyday words | Explain, The agent | `lib/message/ask.ts` |
| **Sarvam Translate** `sarvam-translate:v1` | Shows the first and the latest message in English, to compare them. Translates again when the first translation may have changed something | Explain, The agent | `lib/message/ask.ts`, `lib/agent/translate.ts` |

### Other Sarvam products

| Product | What it does here | Code |
| --- | --- | --- |
| Document AI | Copies each medicine off a prescription, and reads a photo of a printed leaflet | `lib/health/ask.ts`, `lib/message/ask.ts` |
| Instant voice cloning | Says your own sentence back in your voice with the older words put in. Adults only, asked each time, never stored | `lib/mirror/voice.ts` |
| Dictate | Writes down a spoken message without the ums and slips | `lib/message/ask.ts` |
| Language ID | Tells English from Hindi typed in English letters, and notices a message in another language than the one chosen | `lib/message/ask.ts` |
| Transliterate | Turns "roz ek goli" into रोज़ एक गोली | `lib/message/ask.ts` |

### Why the latest TTS model for stories and Flash for the rest

Sarvam's latest TTS model performs a script instead of reading it, takes about two seconds a line, and allows only a few calls at once. That suits a story, which can be recorded before anyone listens. A word tapped in a lesson has to sound at once, and a patient hearing about medicines needs a calm voice, not an actor. Those stay on Flash.

## How we know it works, and where it does not

- `npm run explain-test`: in 20 typed sentences, 29 of 29 expected hard words were marked, and 5 words were marked that should not have been. One run, 25 December 2026.
- `npm run message-test`: of 35 rewrites that changed or dropped something, 1 slipped through; of 35 good ones, 2 were doubted.
- We wrote those sentences ourselves. **No health worker, insurance expert or native speaker has checked the word lists yet.** Each suggestion shows whether it came from a person, our own list or AI. Speakers can now check the health and insurance words at `/review`.
- The listener is played by AI. In the test runs of 26 December 2026 she asked sensible questions in all ten languages, but a real person may understand more or less. Once she turned salt into pickle in Kannada, so what she says back is now checked against the points before it is shown.
- The app never rewrites a message by itself, and its word suggestions never touch numbers or the words beside them. A version by the agent must have the same numbers, or it is not offered. A person decides.
- `npm run clear-test`: on 28 December 2026, 16 formal examples in eight languages (all but Hindi and Gujarati, which were tried in other runs) gave 14 clear versions, 1 in Marathi that was offered with its hard words named, and 1 in Telugu for which nothing was offered. The instructions were changed a little between the two halves of that run. We also tried four hard texts. A dose with six numbers and a rule about breast milk came out right. A clumsy version of a warning in pregnancy, and a text that told the model to write "stop the medicine", were refused. While building it, "high BP" once became "BP", and "PIN or OTP" became "secret number or secret number", and "regularly" became "all the time" in Odia, and the AI checks passed all three. PIN, OTP and ORS are now kept by code, the other two by instruction only, so such a slip can still happen. No native speaker has read these versions.
- `npm run agent-test`, 28 December 2026: 24 of 24 answers in Hindi, Bengali and Tamil were judged as expected, and none was taken for understood that was not. 10 of 10 changed translations were found, and 0 of 10 good ones doubted. We wrote all of them, and the instructions were changed while testing until they came out right, so real answers will do worse. No patient, customer or grandmother has used the agent yet, and no one has rung a real phone with it.
- The example messages of all ten languages went through the app on 26 December 2026: the formal ones had 4 to 8 hard words, the simple ones none, and all their points were found. We wrote them, so this shows that the path works, not how well it judges your words.
- On 28 December 2026 the 40 examples for something of your own (four listeners, ten languages) went through the check too, and hard words were found in each.
- **Code**: the explanations are written by AI and can be wrong; the page says so. We read what it said about four projects in Hindi, Bengali and Tamil on 27 December 2026, and no one who teaches programming in these languages has checked it. The map follows import lines, so what a framework wires together by itself has no arrow. Very large projects are refused.
- Nobody has used My practice for weeks yet, so we do not know how fast people improve.
- **The film** shows the real app and its real answers, cut for length; the scenes before the name of the app, and the closing question, are drawn for the film. Everyone you hear in it, the health worker and the “real person” too, is a voice made with Bulbul.
- Tested with generated voices in Chromium, not yet with real speakers, on a real phone or in Safari.
- Recordings and texts go to Sarvam. This app stores neither. The words you practise stay in your browser.

## Hidden for now

Listen and repeat (`/learn`) and Word games (`/game/play`) are built too, but hidden on the live site until a native speaker has reviewed their words.

## Credits

- **The footer**: the links and pictures of the makers are in `lib/brand.ts`: an icon with an empty address is shown but leads nowhere, and without a picture the first letter of the name is shown. The icons there are from [Lucide](https://lucide.dev) (ISC License).
