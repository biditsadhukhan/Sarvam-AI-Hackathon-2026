import { App } from "@/components/App";
import { liveItems } from "@/lib/game/bank";
import { LANGUAGES, type Language } from "@/lib/game/languages";
export default function Home() { return <App game={(Object.keys(LANGUAGES) as Language[]).some((l) => liveItems(l).length > 0)} />; }
