/** Keeps a conversation in sight as it grows. On a wide screen the buttons stay beside it, so there the newest turn is what may slip out of view. */
export function follow(turns: Element | null, desk: Element | null, block: ScrollLogicalPosition = "end") {
  if (matchMedia("(min-width: 60rem)").matches) turns?.lastElementChild?.scrollIntoView({ block: "nearest" });
  else desk?.scrollIntoView({ block });
}
