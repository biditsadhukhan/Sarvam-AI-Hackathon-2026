import type { Text } from "@/lib/messages";

/**
 * Everything the guide page shows and the voice guide can say. `about` tells the model when to pick a topic; it picks one and never
 * writes an answer, so the guide cannot make up a feature. `href` is where "Take me there" goes.
 */
type Topic = { title: Text; body: Text; about: string; href?: string };
export const TOPICS = {
  app: { title: "What this app is", body: "This app teaches you to explain things so that people really understand. Speak in your own language, see which words may be hard for them, ask what they understood, and say it again with easier words. You can also read code in your language, and teach a child its first letters.", about: "what this app or website is, what it can do, how to start, who it is for" },
  agent: { href: "/agent", title: "Let the agent explain it", body: "Write a message in English or in your language. The agent talks to your patient, customer or family by voice, asks what they understood, and explains the missing part again. You send them a link, and their answer comes back to you.", about: "let the voice agent explain for me, send a message to a patient or relative, call them, WhatsApp, Telegram, explain to someone in their language, I speak English and they do not, find out whether they understood" },
  explain: { href: "/clinic/own", title: "Will they understand you?", body: "Say or write what you want to tell someone. The app marks the words they may not know and offers easier ones.", about: "check whether a listener, patient or customer understands a message, hard words, insurance, leaflet" },
  clinic: { href: "/clinic", title: "At the clinic", body: "Four short lessons on explaining an illness and its medicines. You say it out loud, the patient nods, and then you ask what they understood.", about: "lessons for a doctor, nurse or health worker: explaining blood pressure, diarrhoea, pregnancy, an illness to a patient" },
  insurance: { href: "/insurance", title: "Selling insurance", body: "Three short lessons on explaining a policy: the waiting period, what is not covered, and paying on time.", about: "lessons for an insurance agent: explaining a policy, waiting period, exclusions, premium to a customer" },
  grandmother: { href: "/grandmother", title: "With your grandmother", body: "Three short lessons on explaining fake calls, paying with the phone, and AI to someone at home.", about: "lessons for explaining something to a grandmother, parent or older person: scam calls, OTP, UPI, phone payments, what AI is" },
  words: { href: "/practice", title: "My practice", body: "The hard words you say are kept in your browser and come back after a day, three days, a week. Say the easier word out loud, and see your first tries get better.", about: "practice, practising, remembering words, learning, progress, daily habit, New Year resolution, getting better at explaining" },
  mirror: { href: "/mirror", title: "How much of your {language} is {language}?", body: "Tap “Start talking” and speak for half a minute, or send a voice note. You see the words you borrowed from other languages, and an older word for each.", about: "language mirror: talk and see borrowed or English words in your own speech, upload a voice note" },
  challenge: { href: "/challenge", title: "The grandmother challenge", body: "You get a silly task and half a minute. Talk without English words. You get a score, and you can send the challenge to a friend.", about: "the challenge or game: talk without English, score, points, playing with friends" },
  health: { href: "/health", title: "Explain a prescription", body: "For health workers. Take a photo of the prescription and check every medicine against the paper. A voice then explains it to the patient and asks them to say it back.", about: "prescription, medicines, photo of a prescription, health worker, ASHA, patient" },
  code: { href: "/code", title: "Read code in your own language", body: "Paste the link of a public project on GitHub or GitLab. You see its parts as a map and hear what each one does. Open a file, tap a line, or ask a question out loud.", about: "code, programming, software project, GitHub, GitLab, repository, repo, learn coding, developer, explain code" },
  letters: { href: "/letters", title: "Letters", body: "Every letter of the alphabet is here, with words and pictures. Pick one, or tell what your child did today, and the app finds a letter in it. The child hears it, says it, and finds it. Every page is kept in your letter book.", about: "teach a child letters or the alphabet, letter book, small children learning to read" },
  stories: { href: "/stories", title: "Story time", body: "Very short stories for small children, told by a voice that laughs, whispers and calls out. You can also make a story from what your child did today.", about: "stories, bedtime story, listen to a story, entertain a child, feelings and emotions in the voice" },
  board: { href: "/challenge", title: "The leaderboard", body: "You can use everything without logging in. Only the leaderboard needs a login and a name, so that your score is kept.", about: "log in, sign up, account, password, leaderboard, rank, is it free" },
  languages: { title: "Changing the language", body: "Tap the globe at the top of the page. You can choose the language of the buttons, and the language you want to speak or learn.", about: "change language, app is in the wrong language, which languages there are" },
  mic: { title: "When the microphone does not work", body: "Your browser asks once whether this page may use the microphone. If you said no, tap the lock next to the address, allow the microphone, and load the page again.", about: "microphone problem, it does not hear me, permission, recording does not start, no sound" },
  privacy: { title: "What happens to your voice", body: "The microphone is on only when you start it. Your recording goes to Sarvam AI to be turned into text. This app does not keep the recording.", about: "privacy, is my voice or photo saved, safety, who hears the recording, data" },
  trust: { title: "Can it be wrong?", body: "Yes. AI helps to make this, and it makes mistakes. For medicines, go by the paper and ask the doctor when you are not sure.", about: "mistakes, accuracy, medical advice, is it correct, can I trust it" },
} as const satisfies Record<string, Topic>;
export type TopicId = keyof typeof TOPICS;
export const TOPIC_LIST = Object.keys(TOPICS) as TopicId[];
export const isTopic = (x: unknown): x is TopicId => typeof x === "string" && Object.hasOwn(TOPICS, x);
export const goes = (id: TopicId): string | undefined => (TOPICS[id] as Topic).href;

/** What the guide says besides the topics. */
export const SAYINGS = { hello: "Hello! What do you want to do? Ask me in your own words.", going: "All right, I am opening it.", lost: "I can only help with this app. You can ask what it does, how a part works, or say “open the stories”.", bye: "All right. I am here when you need me.", silent: "I did not hear anything. Tap the button and speak." } as const satisfies Record<string, Text>;
export type Saying = keyof typeof SAYINGS;
export const isSaying = (x: unknown): x is Saying => typeof x === "string" && Object.hasOwn(SAYINGS, x);

/** The part of the app a page belongs to, for "what do I do here?". */
const ALSO = [[/^\/child/, "letters"], [/^\/own-words\/news/, "explain"], [/^\/own-words/, "mirror"], [/^\/login/, "board"], [/^\/\w+\/own$/, "explain"]] as const;
export const topicOf = (path: string): TopicId => ALSO.find(([at]) => at.test(path))?.[1] ?? TOPIC_LIST.find((id) => goes(id) && path.startsWith(goes(id)!)) ?? "app";
