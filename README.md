# Akshara

**You said it. But did they understand it?** Explaining something simply is a skill, and Akshara helps you learn it, a few minutes a day. It is for health workers, insurance agents, and anyone whose New Year resolution is to be understood by the people they talk to.

**[Open the app](https://akshara.biditsadhukhan.in)** · **[Watch the demo, 3 min](https://akshara.biditsadhukhan.in/demo.mp4)** ([file](public/demo.mp4)) · Track: Learn a new skill · Ten Indian languages · Every bit of AI runs on Sarvam

[![A message about high blood pressure with 7 hard words marked; the patient asks what one means, gets an answer, and says back what she understood](docs/demo.gif)](https://akshara.biditsadhukhan.in/demo.mp4)

## How you learn it

1. **Say it.** Choose who it is for, and explain something out loud in your language, or write it.
2. **See it.** The words that may be hard for this person are marked, with everyday ones beside them, and so is anything you left out.
3. **Answer them.** Now the person you were talking to talks back. She asks out loud about a word she did not know, or about something you left out ("If I feel fine, can I stop the medicine?"). You answer by voice. If it helped, she says what she now understands; if you said the opposite of what she needs to know, the app tells you. At the end she says back what she will take away.
4. **Remember it.** The hard words you said come back in **My practice**: the same day, then after 1, 3, 7, 21 and 60 days. You say the easier word from memory, and Saaras checks it. A word you miss, or say again later, starts over.

**How you can tell it works for you**: My practice shows how many hard words each *first* try had. A second try is always better, because the answers were just on the screen. The first try is the skill, and that is the number that should go down.

## Try it in one minute, without a microphone or a keyboard

1. Open [the app](https://akshara.biditsadhukhan.in). **A patient** is already chosen. Tap **Try an example**, then **Check it**. The hard words are marked. This works in all ten languages.
2. Tap **Hear what they ask**. The patient asks her first question out loud, with the English under it. Tap **Give me an answer**, or answer yourself. After three questions she says what she understood.
3. Tap **See it said simply** to see the same message without the hard words, and **Make a voice note** to get it as a sound file to send.
4. Tap **Hear what they understood**, then **Practise 7 words** (the number differs). Tap **Show me** to see each answer, or **Say it** if you have a microphone.
5. Then [explain a prescription](https://akshara.biditsadhukhan.in/health): tap **Try an example**, tick each medicine, and **Only make the plan**. With a microphone, start the talk instead and answer as the patient.
6. Go back and choose someone else. **A customer** has insurance terms, **My grandmother** has [the challenge](https://akshara.biditsadhukhan.in/challenge), **My child** has letters and [stories](https://akshara.biditsadhukhan.in/letters?stories), and **Just me** shows which words you borrow.

Lost? Tap **Talk to me**, the glowing button at the top, or in the corner on a phone, and ask out loud in your own language.

## Who it is for

**Health workers and health message writers.** A native word can be harder than the English one: a formal message says उच्च रक्तचाप where a patient may say "high BP". In a trial of a WhatsApp helper for Indian health workers, pilot users found its Hindi ["too pure"](https://arxiv.org/html/2409.10913v3). So the question is not "is this word Hindi?" but "will this person know it?"

**Insurance agents.** In a Capgemini study, [40% of Indian consumers](https://www.businesstoday.in/personal-finance/story/insurance-jargon-complex-products-drive-consumer-confusion-and-purchase-drop-offs-in-india-report-554483-2026-09-10) found insurance content too technical or full of jargon. Terms such as premium and waiting period stand in the policy, so Akshara keeps them and offers a plain way to say what each one means. Amounts and dates are locked.

**People who write messages.** Type the message, say it, or photograph a leaflet. Make it simpler, then check that nothing was lost.

**Everyone else, for fun.** The language mirror asks how much of your Hindi is Hindi. Talk for half a minute, see which words came from English, Persian or Portuguese, and share the animation.

## Sarvam inside

Every bit of AI in the app runs on Sarvam. No other AI service is used.

### Models, and where each one works

| Model | What it does here | Where in the app | Code |
| --- | --- | --- | --- |
| **Bulbul v4 Pro** `bulbul:v4-pro` | Acts out children's stories: it laughs, whispers, gets scared and calls out | Story time, the family's own story | `lib/story/write.ts`, `scripts/stories.ts` |
| **Bulbul v4 Flash** `bulbul:v4-flash` | Everything that must answer at once: words, letters, the talk with a patient, the voice guide | Explain, Mirror, Letters, Games, Health, Guide | `app/api/speak`, `app/health/speak`, `lib/guide/ask.ts` |
| **Saaras v4** `saaras:v4` | Hears every recording. Code-mixed mode keeps English words in Latin letters, the first clue to a borrowed word. For the guide it also finds out which language was spoken | Everywhere you speak | `lib/game/hear.ts`, `lib/guide/ask.ts` |
| **Sarvam 105B** `sarvam-105b` | Picks a child's letter of the day, writes its rhyme, checks that a new story is safe for a child, and translated most of the screens | Letters, Story time | `app/api/page`, `lib/story/write.ts`, `scripts/translate.ts` |
| **Gemma 4**, on Sarvam's API `gemma4` | Plays the listener who asks and judges your answers, finds hard words and easier ones, writes the stories, understands the patient's answers, and picks the guide's topic | Mirror, Explain, Story time, Health, Guide | `lib/explain/ask.ts`, `lib/mirror/ask.ts`, `lib/health/ask.ts`, `lib/guide/ask.ts` |
| **Prism** `sarvam-prism` | Labels where each word came from, and checks that a simpler message still says the same | Mirror, Explain | `lib/mirror/ask.ts`, `lib/message/ask.ts` |
| **Mayura** `mayura:v1` | Translates an English message into everyday words | Explain | `lib/message/ask.ts` |
| **Sarvam Translate** `sarvam-translate:v1` | Shows the first and the latest message in English, to compare them | Explain | `lib/message/ask.ts` |

### Other Sarvam products

| Product | What it does here | Code |
| --- | --- | --- |
| Document AI | Copies each medicine off a prescription, and reads a photo of a printed leaflet | `lib/health/ask.ts`, `lib/message/ask.ts` |
| Instant voice cloning | Says your own sentence back in your voice with the older words put in. Adults only, asked each time, never stored | `lib/mirror/voice.ts` |
| Dictate | Writes down a spoken message without the ums and slips | `lib/message/ask.ts` |
| Language ID | Tells English from Hindi typed in English letters, and notices a message in another language than the one chosen | `lib/message/ask.ts` |
| Transliterate | Turns "roz ek goli" into रोज़ एक गोली | `lib/message/ask.ts` |

### Why Pro for stories and Flash for the rest

Pro performs a script instead of reading it, takes about two seconds a line, and allows only a few calls at once. That suits a story, which can be recorded before anyone listens. A word tapped in a lesson has to sound at once, and a patient hearing about medicines needs a calm voice, not an actor. Those stay on Flash.

## How we know it works, and where it does not

- `npm run explain-test`: in 20 typed sentences, 29 of 29 expected hard words were marked, and 5 words were marked that should not have been. One run, 25 December 2026.
- `npm run message-test`: of 35 rewrites that changed or dropped something, 1 slipped through; of 35 good ones, 2 were doubted.
- We wrote those sentences ourselves. **No health worker, insurance expert or native speaker has checked the word lists yet.** Each suggestion shows whether it came from a person, our own list or AI. Speakers can now check the health and insurance words at `/review`.
- The listener is played by AI. In the test runs of 26 December 2026 she asked sensible questions in all ten languages, but a real person may understand more or less. Once she turned salt into pickle in Kannada, so what she says back is now checked against the points before it is shown.
- The app never rewrites a message, and never touches numbers or the words beside them, so it cannot change a dose. A person decides.
- The example messages of all ten languages went through the app on 26 December 2026: the formal ones had 4 to 8 hard words, the simple ones none, and all their points were found. We wrote them, so this shows that the path works, not how well it judges your words.
- Nobody has used My practice for weeks yet, so we do not know how fast people improve.
- Tested with generated voices in Chromium, not yet with real speakers, on a real phone or in Safari.
- Recordings and texts go to Sarvam. This app stores neither. The words you practise stay in your browser.

## Everything in the app

Akshara (अक्षर, অক্ষর, అక్షరం, அட்சரம், ಅಕ್ಷರ) means "letter" in nearly every Indian language.

The app asks one question, **who are you talking to?**, and every part belongs to one of the answers.

| Who | What you can do |
| --- | --- |
| **A patient** | Explain a health topic or check a message (`/`). Explain a prescription (`/health`): a voice goes through it and asks the patient to say it back |
| **A customer** | Explain an insurance policy (`/`) |
| **My grandmother** | The challenge (`/challenge`): half a minute without English words, and a score. Or explain something to her (`/`) |
| **My child** | Letters (`/letters`): a letter a day for children of 3 to 5, from what they did that day. Story time (`/letters?stories`): very short stories, acted out by Bulbul v4 Pro |
| **Radio listeners** | Say the news without English words (`/`) |
| **Just me** | My practice (`/practice`): the hard words you said come back until the easy ones come first. The language mirror (`/mirror`): talk, and see which languages your words came from. Listen and repeat (`/learn`) and Word games (`/game/play`) are built, but hidden on the live site until a native speaker has reviewed their words |

**Talk to me**, the voice agent on every first screen, and the guide at `/guide` answer questions about the app out loud.

All of them have Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Odia and Punjabi, the languages Sarvam's Bulbul has voices for.

# How it is built

Next.js and TypeScript, on Vercel. The rest of this page is for people working on the code.

Nobody is asked anything before the first page. The app starts in English, and the language to learn starts as an Indian language among the browser's own, or Hindi. The globe at the top of every part opens both choices, and a wide screen also lists the languages on the first page. Both are kept in the browser (`components/useSettings.ts`). The app's name is in `lib/brand.ts`.

```
npm install
npm run dev     # needs SARVAM_API_KEY in .env
npm test        # answer matching, points, the word bank, hard words and every language
```

## Settings

| Variable | What it does |
| --- | --- |
| `SARVAM_API_KEY` | Speech-to-text, text-to-speech and the letter picker. Server only |
| `DATABASE_URL` | Any Postgres. The game makes its one table on first use. Without it, the game plays but every try is practice |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Accounts, for the leaderboard. Without them the login link is hidden |
| `CONNECTOR_KEY` | Turns on the connector for Indus Cowork at `/mcp`. A random key of 24 letters or more; without it the connector is off |
| `GAME_DRAFT_WORDS=1` | Lets the live site use words nobody has reviewed. They are always on in `npm run dev` and on Vercel preview links |

## Limits

Every call to Sarvam counts against three limits in `lib/server.ts`: one for each browser and one for each address, both in ten minutes, and one for everyone in a day. A browser is told apart by a random number in a cookie (`proxy.ts`), kept for a day. So ten busy people can share one Wi-Fi, and a script that throws the cookie away still meets the limit of its address. They are counted in the memory of each server instance. Sarvam's own limit for the API key comes on top of these.

## Checking words, and testing with people

- **Checking**: `/review` lists the health and insurance words in Hindi, Bengali and Malayalam. A speaker who knows the field marks each as right, corrects it or calls it wrong, and saves a file. `npm run review -- file.json` puts their name, and their corrections, into `data/`. What they called wrong is printed and stays unchecked. The words for the games are not on it yet.
- **Testing**: `docs/user-test.md` is the plan for 5 to 10 people on their own phones. `/results` shows the first tries kept in a browser as lines for a spreadsheet. No session has been held yet.

## Look

`components/Listener.tsx` draws the six people, with a face that shows whether they follow, and `components/Sketch.tsx` has the drawings of the prescription and practice pages.

The people, and the parts that belong to each, are listed once in `components/places.tsx`: the first page, the menu and the line under the bar all come from it.

The look is plain: cards on a quiet ground, one typeface, solid shapes. Orange always marks a word that may be hard for the listener, and green the word to say instead. The one button to press next is green in the light look and white in the dark one, which is a neutral charcoal. The app follows the device, and the sun or moon in the bar changes it by hand; `components/theme.ts` does that, and every colour is named twice at the top of `app/globals.css`. Shared type and buttons are in the same file, and the game's own parts are in `app/game/game.css`. A picture is a list of flat shapes in `components/Picture.tsx` or `components/game/GamePicture.tsx`, drawn by `components/Strokes.tsx`. The type is Anek by Ek Type (OFL, from Google Fonts), one design for English and all ten scripts. The two signatures in the footer are set in Allura (also OFL).

## Flow

- **First page** (`components/explain/Tour.tsx`): shows what the app is before asking for anything. Six things to do, each with the person it is for (`does` in `components/places.tsx`), the four steps shown as a short demo that plays by itself (not with reduced motion), a tile for every part, and what happens to your voice.
- **Explaining to someone** (`components/explain/Home.tsx`) opens at `/?to=grandmother`: who you are talking to, what you want to do, and one button. An example (`components/Example.tsx`, with the sentences of `lib/explain/hero.ts`) shows one sentence with hard words and again with everyday ones; no native speaker has checked it.
- **How to use it** (`components/HowTo.tsx`): three steps for every part, on its tile and at the top of its page, with **Hear it** to have the part explained aloud. The card opens by itself the first time someone visits a part; the browser remembers which were seen.
- **One path** (`components/explain/Explain.tsx`): say it, see it, answer them, remember it. `components/Steps.tsx` shows where you are, here and in the prescription helper.
- **Every part leads on** (`components/Onward.tsx`): from a clear message to practising its words and the prescription, from the mirror to someone who would miss those words, from the challenge back to explaining.
- **The mirror's first screen** (`components/mirror/Landing.tsx`): a question, an example sentence with its borrowed words marked and again with native ones, and one button. The native words need endings to fit; those are in `lib/mirror/speech.ts` and no native speaker has checked them.
- **Try an example** in the mirror sends `public/samples`, a generated recording of that sentence, through the same `POST /game/mirror` as a real one. `npm run samples` makes the recordings again after a change to the sentences.
- **Talking**: the first time, one screen shows a question to talk about and asks for agreement. After that the button starts at once. The browser's back button returns to the first screen of the part.
- **The bar at the top** (`components/Top.tsx`) is the same everywhere. Under it, each part says who it is for, with **Change** to choose someone else. Listen and repeat and Word games are left out while a language has no reviewed words.
- **One yellow button** (`.main`) on a screen: the thing to do next.
- Old links still work: `/explain` goes to the first page and `/game` to the mirror.

## Languages

- **Texts of the screens** are in `messages/`, one file for each language, with the English as the key. `npm run translate -- hi` has Sarvam fill in what a file lacks and leaves the rest alone, so corrections stay. All but the Bengali were translated by machine and need a native speaker's eye.
- **To learn**: `lib/game/languages.ts` lists the languages. Each also has its letters, first words and pictures in `data/letters.json`, its game words and sentences in `data/`, its name in the others in `data/language-names.json`, its prompts in `lib/game/prompts.ts`, its noun endings in `lib/game/endings.ts`, and its examples for the mirror in `lib/mirror/speech.ts`.
- **Letters** follow one set of rules for every script (`lib/letters.ts`), because Unicode lays them out alike. `reviewer` in the letters' data holds the name of whoever has checked them. Only Bengali has ready rhymes; elsewhere a page can do without one.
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
- **Native words** come from the word bank or `data/loans.json`, or are proposed and then checked by `gemma4`. They are not reviewed by a person; the screen says that AI suggested them and can be wrong, and each can be left out.
- **Own voice**: after a recording made in the app (not an upload), an adult can agree to hear their richest sentence in their own voice, with the native words put in. Sarvam's instant voice cloning gets 12 seconds of that recording with the one request, so no voice is saved. The server signs the words it heard with a fingerprint of the recording (`lib/mirror/voice.ts`), so the voice can say nothing else. They agree again each time.
- **Check**: `npm run mirror-test` has Bulbul say 10 Bengali sentences and reports how they were sorted; `npm run mirror-test -- all` tries one sentence in each of the other languages. It needs `SARVAM_API_KEY`.
- **Animation**: `components/mirror/scene.ts` draws the scene as a function of time, for the screen and the video alike. `morph.ts` blends the outlines of two words, in any script. `clip.ts` makes the video in the browser with Mediabunny (MPL-2.0).
- **Privacy**: `POST /game/mirror` and `POST /game/mirror/voice` pass the recording and its text to Sarvam and store neither. The video is made on the device.

## Explain: will they understand you?

- **What it does**: pick who you are talking to (a patient in a village, a grandmother, a first-time insurance customer, or radio news listeners) and a topic, then say it or paste a written message. The words that listener may miss are marked, each with easier words to hear when there are safe ones. Then say it again and watch the count drop.
- **Hard is not the same as borrowed**: औषधि is hard for a patient and BP is not. For news it is the other way round: formal words stay, and English ones are marked.
- **Insurance terms are explained, not replaced**: premium or waiting period stands in the policy, so it has to be said. A term stops counting as hard once the speaker also says what it means. The explanations are in `data/insurance-words.json` (Hindi and Bengali). A model may mark further words for a customer but its wording is never shown, and the amounts and dates are shown as locked.
- **Did you say it all?** Each topic has points the listener has to take away (`lib/explain/topics.ts`), so dropping half the message does not count as a better try.
- **She talks back** (`components/explain/Talk.tsx`, `POST /explain/talk`): plain code in `lib/explain/gaps.ts` picks up to three gaps, a word and then what was left out. `gemma4` puts each into a question and says whether the answer was clear, unclear or the opposite of the point (`lib/explain/listener.ts`). Saaras hears the answer and Bulbul speaks for her. An unclear answer can be tried twice. Radio listeners cannot answer, so they do not ask.
- **Suggested answers** are marked as AI. One with a number in it is never offered, and neither is one that mixes in another language. What she takes away is ticked from which points were said or came across, not from what the model says.
- **Voice note** (`components/explain/Note.tsx`, `POST /explain/voice`): a message without hard words can be read out by Bulbul and shared or saved. It reads the speaker's own words and changes nothing.
- **Numbers left out**: an amount, dose or date in digits that was in the first try and is missing from a later one is pointed out.
- **Where the easier words come from**: `data/health-words.json` first (Hindi and Bengali, and a few words in Malayalam), then `gemma4`, which proposes words and checks them in a second call. A word without a clear yes stays marked with nothing offered. The screen says which are unchecked. Claude wrote the list; put a name in `reviewer` once someone who knows the field and speaks the language has checked an entry.
- **Filling the message box** (`components/message/Fill.tsx`, `POST /explain/read`): a photo of a leaflet is read by Document AI; a spoken message is written down by Dictate, without the ums and with "two, no, one tablet" as one; a text in English letters goes through Language ID, and is then translated by Mayura when it is English, or put in its own letters by Transliterate when it is Hindi typed as "roz ek goli". Language ID also notices a message in another language than the one chosen.
- **Does it still say the same?** (`components/message/Same.tsx`, `POST /explain/same`): the first message and the latest are shown in English by Sarvam Translate. Prism and `gemma4` check every sentence of the first one, and it is listed as lost unless both find it in the new message. `npm run message-test` measures this on 70 sentences Claude wrote: 1 of 35 changes was missed and 2 of 35 good ones doubted.
- **Limits kept in code** (`lib/explain/find.ts`): numbers and the words next to them are never touched, so no dose changes, and the app never rewrites a message by itself.
- **Privacy**: `POST /explain/check` passes the recording or the text to Sarvam and stores neither. The same goes for `/explain/read`, `/explain/same`, `/explain/talk` and `/explain/voice`. Sarvam itself keeps documents: its pages on Document AI say 45 days in one place and 8 in another, so the app says up to 45 and asks for printed pages without patient details. The browser shrinks a photo first, which also drops its location.
- **Check**: `npm run explain-test` reads 20 typed sentences and reports hard words missed and words marked for nothing. It needs `SARVAM_API_KEY`.

## My practice

`/practice` (`components/practice/`) is where the hard words of every first try go, if there is an easier word for them.

- **When a word comes back** is in `lib/practice/deck.ts`: after 1, 3, 7, 21 and 60 days, and the same day when it was missed. At most 8 words a round.
- **Checking**: `POST /api/say`, as in Listen and repeat. "खाना या लेना" is two answers, and either counts. A meaning of more than four words can be said in many ways, so the learner judges that alone.
- **First tries** are counted from your own words, never from the example.
- **Someone new** can start with five words from our list, where we have one.
- **Privacy**: words, results and days are kept in the browser under `akshara-practice`, and can be deleted on the page.
- **The examples** are in `lib/explain/topics.ts`, a formal and a simple one for each language. Claude wrote them, and no native speaker has checked them.

## Prescription helper

`/health` turns a prescription into a talk the patient can follow, in `components/health/`.

1. **Photo**: the worker blacks out the patient's name. The boxes are drawn into the picture before it leaves the phone.
2. **Reading**: Document AI copies each medicine's words off the paper. Plain code in `lib/health/plan.ts`, not an AI, turns "1-0-1", "BD" or "SOS" into times of the day. Whatever is unclear is marked, and a weekly medicine is never read out as daily.
3. **Checking**: nothing is spoken until the worker has compared every medicine with the paper and ticked it.
4. **Talk**: Bulbul explains each medicine and asks when the patient will take it. Saaras hears the answer, and a wrong one is explained again. Then the patient can ask questions. Only what stands on the paper is answered; the rest is listed for the worker.
5. **Plan**: a picture in the patient's language to send or print.

- **No AI writes what the patient hears.** Every sentence is put together from fixed parts in `lib/health/lines.ts`. The routes take a medicine or the name of a line, never free text. The model only picks a code: which times were said, or which medicine a question is about.
- **Not checked yet**: no doctor and no native speaker has read these sentences, and only made-up prescriptions have been tried, none in real handwriting.
- **Privacy**: photos and recordings are passed to Sarvam and not stored here. Sarvam may keep a document for up to 45 days.

## Story time

`/letters?stories` has three tiny stories in each of the ten languages, about the two words of a letter: a spoon that cannot see until it puts on the glasses, a fox that meets itself in the river. The picture of whoever is speaking bounces, shivers or droops with the voice, and the letter's words are lit up in the text.

- **Ready stories** are in `data/stories.json`. `npm run stories` has Bulbul v4 Pro perform each line, has Saaras listen to the take, and keeps the closest of up to three. The recordings are in `public/stories`, so playing them needs no call and no wait.
- **The family's own story**: when a parent tells what the child did today, the app also writes a story around the two words of the page. The parent reads and can change it before the child hears it. Pro performs it line by line while the lesson runs. If Pro is busy, Flash reads the line plainly.
- **Six feelings and two sounds** are used: happy, sad, fear, confused, whisper, shout, a laugh and a sigh. Pro's other tags never reach it (`lib/story/parts.ts`), and tags typed into a story are refused.
- Pro is in limited access: the API key needs it switched on by Sarvam. Without it, new stories are read by Flash, and the ready ones play as they are.
- **Not checked yet**: AI helped write the stories, and no native speaker has read them.

## Guide and voice guide

`/guide` says what each part does, in writing and out loud. **Talk to me**, the glowing button on every first screen (`components/guide/Guide.tsx`), is a voice agent:

- One tap starts a talk. It greets, listens, answers in the language you spoke (ten Indian languages or English), and listens again.
- "Open a story for my daughter" opens the part without ending the talk, and the agent explains it there. "How does that work?" is about what it said last, and "what do I do here?" about the page you are on.
- A tap on the orb cuts in while it speaks. The talk ends when nobody speaks, when you say you are done, or as soon as you use the page, so the microphone is never on without the glowing orb.

Saaras hears, Gemma 4 picks, Bulbul v4 Flash speaks. It cannot make up a feature: the model only picks a topic in `lib/guide/topics.ts`, and the answer is that topic's own text. Anything else, such as what a medicine is for, gets "I can only help with this app".

## Connector for Indus Cowork

`/mcp` lets agents in [Indus Cowork](https://www.sarvam.ai/indus-cowork), or any app that speaks MCP, use the word checker. A health education team can paste a leaflet and get a simpler one, checked, in several languages. Setting it up takes a few minutes: [docs/cowork.md](docs/cowork.md).

| Tool | What it does | Sarvam inside |
| --- | --- | --- |
| `find_hard_words` | Marks what a patient, elder, customer or radio listener may miss, with easier words | Gemma 4 |
| `put_in_language` | Puts English, or a language typed in English letters, into the language | Language ID, Mayura, Transliterate |
| `compare_versions` | Says what a simpler version may have lost, and gives both in English | Prism, Gemma 4, Sarvam Translate |

The agent rewords; the app checks. The connector needs `CONNECTOR_KEY`, stores nothing, and allows 120 uses in ten minutes on each server instance (`lib/connector`). **Not tried yet** inside Cowork itself, only with the official MCP client.

## The grandmother challenge

`/challenge` gives a silly task and half a minute. English words that have a word of the language cost points; "bus", and old borrowed words such as দোকান, are free. The score is 100 × (share of words that were not such English ones)², and less for fewer than 25 different words (`lib/challenge/score.ts`). The server works it out. The first try at each task each day goes on the leaderboard of someone who is logged in; for others it is practice.

## Accounts

`/login` asks for a language first, then an email and password, then the name for the leaderboard. Supabase keeps the accounts, and only this server talks to it (`lib/account.ts`): the tokens are in cookies that scripts cannot read. Only the leaderboard needs a login. To switch it on:

1. Make a Supabase project. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `DATABASE_URL` (its connection pooler's address).
2. Under Authentication, URL Configuration, set the site URL and allow `https://your-address/login` as a redirect.
3. Supabase's own mail sends only a few messages an hour. Set up SMTP, or turn off **Confirm email** for a demo.

Without these settings the login link is hidden and everything else works.

## Word game

- **Words** are in `data/game-words.json`. A word goes live once a native speaker has checked it and put their name in `reviewer`.
- **Swap it lines** are in `data/game-lines.json`, reviewed the same way. A line also waits for every word it swaps.
- **Speech test** is at `/game/speech-test`, wherever draft words are on. Say each native and borrowed word; it shows what Saaras heard, with and without word hints, and how often the game was right.
- **Generated-speech check**: `npm run speech-test -- bn results.json` has Bulbul say every word and line of a language and reports what the game got wrong, in about 4 minutes. Behind a proxy, set `NODE_USE_ENV_PROXY=1`.
- **Points**: 100, 150 or 200 by difficulty, plus up to 20 for speed. Swap it gives 100 × words swapped ÷ words marked. Only the first try at a word or line each day (India time) counts, and a player's total adds up their best score on each word.
- **Moving on**: in Name it, a pause of 1.5 seconds after speaking ends the answer, and a right answer moves to the next picture. In Swap it, a line with every word swapped moves to the next line.
- **Free talk and upload** are no longer in the game, since the mirror does both; `POST /game/attempts` still answers them. They report how much of the speech is native: 100 × (1 − borrowed words ÷ all words), above 10 words. They earn no points and nothing is stored. The browser cuts an upload of up to 3 minutes into pieces of at most 25 seconds, because Sarvam's quick endpoint takes 30.
- **Endpoints**: `GET /game/items`, `POST /game/attempts`, `GET /game/leaderboard`. Recordings are passed to Sarvam and never stored.

---

Made by **Bidit Sadhukhan** and **Debarshi Chakraborty** for the Sarvam AI hackathon. The Sarvam logo belongs to Sarvam AI.
