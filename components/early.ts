/* Light or dark, shared by the page's head (server) and components/theme.ts (browser). */
export const KEY = "borno-khata-theme";
export const GROUND = { light: "#f1f7f5", dark: "#111113" };

/** Runs in the page's head, before anything is painted, so that a dark page never flashes white. Kept in step with `show` in theme.ts. */
export const EARLY = `(function(){var s;try{s=localStorage.getItem("${KEY}")}catch(e){}var d=s==="dark"||s!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches,m=document.createElement("meta");document.documentElement.dataset.theme=d?"dark":"light";m.name="theme-color";m.id="bar-colour";m.content=d?"${GROUND.dark}":"${GROUND.light}";document.head.appendChild(m)})()`;
