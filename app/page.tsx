import { App } from "@/components/App";
import { liveItems } from "@/lib/game/bank";
export default function Home() { return <App game={liveItems("bn").length > 0} />; }
