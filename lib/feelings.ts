import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";

/** The ways a sentence is said. `id` is also the tag that Sarvam's latest TTS model acts by. */
export const FEELINGS = [
  { id: "happy", name: "Happy", hue: "yellow" }, { id: "sad", name: "Sad", hue: "blue" }, { id: "angry", name: "Angry", hue: "red" }, { id: "fear", name: "Scared", hue: "purple" },
] as const satisfies readonly { id: string; name: Text; hue: string }[];
export type Feeling = (typeof FEELINGS)[number]["id"];

/** A sentence that everyone hears at home, the same in English, and what it means with each feeling. Claude wrote these and no native speaker has checked them. */
type Scene = { said: Record<Language, string>; english: Text; means: Record<Feeling, Text> };
export const SCENES = {
  /** On the first page. */
  came: { english: "Oh, you came.", means: { happy: "I am so glad to see you!", sad: "I waited for you for so long.", angry: "Why do you come only now?", fear: "I was so afraid for you." }, said: {
    hi: "अच्छा, तुम आ गए।", bn: "আচ্ছা, তুমি এসেছ।", mr: "अच्छा, तुम्ही आलात.", gu: "અચ્છા, તમે આવી ગયા.", pa: "ਅੱਛਾ, ਤੁਸੀਂ ਆ ਗਏ।",
    od: "ଆଚ୍ଛା, ତୁମେ ଆସିଗଲ।", te: "ఓ, నువ్వు వచ్చావా.", ta: "ஓ, நீ வந்துட்டியா.", kn: "ಓ, ನೀನು ಬಂದೆಯಾ.", ml: "ഓ, നീ വന്നോ." } },
  /** On the page about your child: what a parent says to it. */
  did: { english: "What did you do?", means: { happy: "How lovely! Did you make this yourself?", sad: "Oh, now it is broken.", angry: "I told you not to do this!", fear: "Are you hurt? Show me." }, said: {
    hi: "तुमने यह क्या किया?", bn: "তুমি এটা কী করেছ?", mr: "तू हे काय केलंस?", gu: "તેં આ શું કર્યું?", pa: "ਤੂੰ ਇਹ ਕੀ ਕੀਤਾ?",
    od: "ତୁମେ ଏହା କ'ଣ କଲ?", te: "ఏం చేశావు నువ్వు?", ta: "என்ன பண்ணியிருக்க?", kn: "ನೀನು ಇದೇನು ಮಾಡಿದೆ?", ml: "നീ എന്താ ഈ ചെയ്തത്?" } },
} as const satisfies Record<string, Scene>;
export type SceneId = keyof typeof SCENES;
export const SCENE_LIST = Object.keys(SCENES) as SceneId[];
/** Recorded once by `npm run stories`, so that it plays at once and needs no call. */
export const recording = (language: Language, scene: SceneId, feeling: Feeling) => `/feelings/${language}-${scene}-${feeling}.mp3`;
