import { App } from "@/components/App";
import { liveItems } from "@/lib/game/bank";
import { LANGUAGE_LIST } from "@/lib/game/languages";
export default function Home() { return <App game={LANGUAGE_LIST.filter((l) => liveItems(l).length > 0)} />; }
