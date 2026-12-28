"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { Told, Walk } from "@/lib/code/ask";
import { titleOf, type Plan } from "@/lib/code/graph";
import { linkOf, pageOf, readLink, type Repo } from "@/lib/code/link";
import { LANGUAGES } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";
import { PROBLEMS } from "../game/shared";
import { Around } from "../explain/Problem";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { CodeMap, folderOf, nameOf, shortOf } from "./CodeMap";
import { colours } from "./colours";
import { Ask, Say, SayBack, type Asked } from "./Talk";
import { tell, useReader } from "./useVoice";
import "./code.css";

const TRY: readonly (readonly [string, Text])[] = [["github.com/karpathy/micrograd", "A tiny AI"], ["github.com/expressjs/express", "A web server"], ["github.com/biditsadhukhan/Sarvam-AI-Hackathon-2026", "This app itself"]];
const go = (link: string | null, file?: string, line?: number) => history.pushState(null, "", link ? `/code?repo=${encodeURIComponent(link)}${file ? `&file=${encodeURIComponent(file)}` : ""}${line ? `&line=${line}` : ""}` : "/code");

/** Reads a public project with you: a map of its parts, the way the work goes through them, every file and line explained out loud, and questions. What is open stands in the address, so that it can be shared and the back button works. */
export function Code() {
  const { language, t } = useSettings(), query = useSearchParams(), link = query.get("repo"), file = query.get("file"), line = Number(query.get("line")) || null;
  const [draft, setDraft] = useState(""), [open, setOpen] = useState<{ link: string; repo: Repo; plan: Plan } | null>(null), [problem, setProblem] = useState(""), visit = useRef(0);
  useEffect(() => {
    const mine = ++visit.current;
    if (!link || open?.link === link) return;
    setOpen(null); setProblem("");
    (async () => {
      try {
        const res = await fetch("/code/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link }) }).catch(() => { throw new Error("offline"); });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(out.error ?? "other");
        if (mine === visit.current) setOpen({ link, ...out });
      } catch (e) { if (mine !== visit.current) return; const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); setDraft(link); history.replaceState(null, "", "/code"); }
    })();
  }, [link]);
  const start = (e: FormEvent) => { e.preventDefault(); setProblem(""); if (readLink(draft)) go(draft.trim()); else setProblem("bad_link"); };

  if (link && open?.link === link) return <Project key={link + language} link={link} repo={open.repo} plan={open.plan} file={file} line={line} />;
  const busy = !!link;
  return <main className="scene on-landing on-code-start">
    <Top at="code" />
    <section className="first with-sketch">
      <CodeSketch />
      <h1>{t("Read code in your own language")}</h1>
      <p className="lead">{t("Paste the link of a public project. You get a map of its code, and hear in {language} what every part, file and line does.")}</p>
      <form className="act" onSubmit={start}>
        <label className="field">{t("Link of a project on GitHub or GitLab")}<input type="text" inputMode="url" autoCapitalize="off" spellCheck={false} placeholder="https://github.com/…" value={busy ? link : draft} disabled={busy} onChange={(e) => setDraft(e.target.value)} /></label>
        <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>
        <button className="main" disabled={busy || !draft.trim()}>{t(busy ? "Reading the project…" : "Open the project")}</button>
        <div className="tries-code"><span>{t("Or try one of these:")}</span>{TRY.map(([x, name]) => <button type="button" className="wide" key={x} disabled={busy} onClick={() => { setProblem(""); go(x); }}>{t(name)}</button>)}</div></form>
    </section>
    <Around id="code" /></main>;
}

function Project({ link, repo, plan, file, line }: { link: string; repo: Repo; plan: Plan; file: string | null; line: number | null }) {
  const { language, t, num } = useSettings(), reader = useReader(language), index = file === null ? -1 : plan.files.findIndex((f) => f.path === file);
  const [walk, setWalk] = useState<Walk | null>(null), [part, setPart] = useState<number | null>(null), [reading, setReading] = useState(""), [problem, setProblem] = useState(""), [asked, setAsked] = useState<Asked[]>([]);
  const trouble = (e: unknown) => { const m = (e as Error).message; if (!/NotAllowed|Abort/.test((e as Error).name)) setProblem(PROBLEMS[m] ? m : "other"); };
  const load = () => { setProblem(""); tell({ step: "walk", language, link }).then((r) => r.json()).then(setWalk, trouble); };
  useEffect(load, []);
  useEffect(() => { window.scrollTo(0, 0); quiet(); }, [file]);

  const quiet = () => { reader.stop(); setReading(""); };
  /** Reads out, or stops when it is this that is being read. */
  async function hear(what: string, texts: string[], on?: (i: number) => void) {
    if (reading === what) return quiet();
    setReading(what); setProblem("");
    try { await reader.read(texts, on); } catch (e) { trouble(e); }
    setReading((now) => (now === what ? "" : now));
  }
  const [first, setStep] = useState(0), now = reading === "walk" && reader.at >= 0 ? first + reader.at : 0;
  const steps = walk?.steps ?? [], order = useMemo(() => steps.map((s) => s.part), [walk]), playing = now ? steps[now - 1]?.part ?? null : null, at = playing ?? part;
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => { list.current?.lastElementChild?.scrollIntoView({ block: "nearest" }); }, [asked]);
  // On a phone the map is above the steps: while they are read out, the page stays at the part in question and the step stands in a line at the foot.
  useEffect(() => { if (playing !== null && matchMedia("(max-width: 59.99rem)").matches) document.querySelector(`[data-part="${playing}"]`)?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [playing]);
  /** The walk from one of its steps on; 0 is what the project is. */
  const listen = (from: number) => { setPart(null); setStep(from); hear("walk", [walk!.about, ...steps.map((x) => x.say)].slice(from)); };
  const openFile = (i: number, l?: number) => go(link, plan.files[i].path, l);
  const answers = asked.length > 0 && <ol className="answers" aria-live="polite" ref={list}>{asked.map((a, i) => <li key={i}><p className="question">{a.heard}</p><Say text={a.say} on={reading === `a${i}`} onHear={() => hear(`a${i}`, [a.say])} />
    {a.at.length > 0 && <div className="chips">{a.at.map((x, k) => <button key={k} onClick={() => openFile(x.file, x.line)}><b lang="en">{shortOf(plan.files[x.file].path)}</b> {t("line {n}", { n: num(x.line) })}</button>)}</div>}</li>)}</ol>;
  const ask = <Ask about={{ link, ...(index >= 0 && { path: file! }) }} onStart={quiet} onAnswer={(a) => { setAsked((all) => [...all, a]); hear(`a${asked.length}`, [a.say]); }} />;
  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>;
  const head = (back: () => void, title: string) => <header><button className="back" onClick={back} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button><h1 className="quiet" lang="en">{title}</h1></header>;

  if (index >= 0) return <main className="scene on-code at-file">{head(() => { setPart(plan.parts.findIndex((p) => p.files.includes(index))); go(link); }, plan.files[index].path)}
    <File key={file} link={link} repo={repo} plan={plan} index={index} line={line} hear={hear} reading={reading} readAt={reader.at} quiet={quiet} onOpen={openFile} ask={<>{answers}{ask}</>} /></main>;

  const shown = part === null ? null : plan.parts[part], uses = plan.flows.filter((f) => f[0] === part).map((f) => f[1]), usedBy = plan.flows.filter((f) => f[1] === part).map((f) => f[0]);
  const chip = (n: number) => <button key={n} onClick={() => setPart(n)}><b lang="en">{nameOf(titleOf(plan, n, repo.name) ?? t("Other files"))}</b></button>;
  return <main className="scene on-code at-map">{head(() => { quiet(); go(null); }, repo.name)}
    <div className="two"><div>
      <p className="small">{t("An arrow goes from a part to what it uses. The arrows come from the code itself, the explanations from AI, which can be wrong.")}</p>
      <CodeMap name={repo.name} plan={plan} about={walk?.parts ?? []} steps={order} at={at} onPick={(n) => { quiet(); setPart(n === part ? null : n); }} /></div>
    <div className="pane">
      {shown ? <><h2 lang="en">{titleOf(plan, part!, repo.name) ?? t("Other files")}</h2>
          {walk?.parts[part!] && <Say text={walk.parts[part!]} on={reading === "part"} onHear={() => hear("part", [walk.parts[part!]])} />}
          {uses.length > 0 && <div className="chips"><span>{t("Uses:")}</span>{uses.map(chip)}</div>}{usedBy.length > 0 && <div className="chips"><span>{t("Used by:")}</span>{usedBy.map(chip)}</div>}
          <h3>{t("Open a file")}</h3><div className="files">{shown.files.slice(0, 40).map((i) => <button key={i} onClick={() => openFile(i)}><b lang="en">{nameOf(plan.files[i].path)}</b><small lang="en">{folderOf(plan.files[i].path)}</small><span>{t("{n} lines", { n: num(plan.files[i].lines) })}</span></button>)}</div>
          <button className="text" onClick={() => { quiet(); setPart(null); }}>{t("Back to the whole project")}</button></>
        : walk ? <><Say text={walk.about} />
          <button className="main" onClick={() => listen(0)}>{t(reading === "walk" ? "Stop" : "Listen to the walk")}</button>
          <h2>{t("How it works, step by step")}</h2>
          <ol className="walk">{steps.map((s, i) => <li key={i}><button aria-current={now === i + 1 ? "step" : undefined} onClick={() => listen(i + 1)}><b aria-hidden="true">{num(i + 1)}</b><span lang={LANGUAGES[language].tag}>{s.say}</span></button></li>)}</ol>
          <p className="small">{t("Or tap a part of the map to open its files.")}</p></>
        : problem ? <button className="wide" onClick={load}>{t("Try again")}</button> : <p className="hint" aria-live="polite">{t("Working out what each part does…")}</p>}
      {alert}{answers}{ask}</div></div>
    {reading === "walk" && walk && <div className="caption" aria-hidden="true"><p lang={LANGUAGES[language].tag}>{now > 0 && <b>{num(now)}</b>}{now ? steps[now - 1]?.say : walk.about}</p><button onClick={quiet}>{t("Stop")}</button></div>}</main>;
}

type Hear = (what: string, texts: string[], on?: (i: number) => void) => void;
function File({ link, repo, plan, index, line, hear, reading, readAt, quiet, onOpen, ask }: { link: string; repo: Repo; plan: Plan; index: number; line: number | null; hear: Hear; reading: string; readAt: number; quiet: () => void; onOpen: (i: number, line?: number) => void; ask: React.ReactNode }) {
  const { language, t, num } = useSettings(), { path, uses, usedBy, lines: length } = plan.files[index], box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState<string[] | null>(null), [told, setTold] = useState<(Told & { next: number | null }) | null>(null), [more, setMore] = useState(false), [problem, setProblem] = useState("");
  const [marked, setMarked] = useState<[number, number] | null>(line ? [line, line] : null), [one, setOne] = useState<{ line: number; say: string } | null>(null);
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); }, of = { language, link, path };
  const part = async (from: number) => { setMore(true); setProblem(""); try { const out: Told & { next: number | null } = await (await tell({ ...of, step: "file", from: String(from) })).json(); setTold((was) => (was && from > 1 ? { ...was, blocks: [...was.blocks, ...out.blocks], next: out.next } : out)); } catch (e) { trouble(e); } setMore(false); };
  useEffect(() => { tell({ ...of, step: "text" }).then((r) => r.json()).then((x: { text: string }) => setText(x.text.replace(/\n$/, "").split("\n")), trouble); part(1); }, []);
  /** Marks lines and brings them into the code window, without moving the page itself. */
  const mark = (from: number, to: number) => { setMarked([from, to]); const el = box.current, row = el?.querySelector<HTMLElement>(`[data-line="${from}"]`); if (el && row) el.scrollTo({ top: row.offsetTop - el.clientHeight * .25, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  useEffect(() => { if (text && line) mark(line, line); }, [text, line]);
  async function about(n: number) {
    quiet(); setMarked([n, n]); setOne({ line: n, say: "" }); setProblem("");
    try { const { say } = await (await tell({ ...of, step: "lines", from: String(n) })).json(); setOne((now) => (now?.line === n ? { line: n, say } : now)); hear("line", [say]); } catch (e) { setOne(null); trouble(e); }
  }
  const painted = useMemo(() => (text && length <= 3000 ? colours(text, path) : text?.map((x) => [x]) ?? []), [text]);
  const close = <button className="plain" onClick={() => { quiet(); setOne(null); }}>{t("Close")}</button>;
  const all = told ? [told.about, ...told.blocks.map((b) => b.say)] : [], chips = (title: Text, of: number[]) => of.length > 0 && <div className="chips"><span>{t(title)}</span>{of.slice(0, 8).map((i) => <button key={i} onClick={() => onOpen(i)}><b lang="en">{shortOf(plan.files[i].path, of.map((x) => plan.files[x].path))}</b></button>)}{of.length > 8 && <span>+{num(of.length - 8)}</span>}</div>;
  return <div className="two"><div>
      <div className="code-window" ref={box} lang="en">{text ? <ol>{painted.map((x, i) => <li key={i} data-line={i + 1} data-on={(marked && i + 1 >= marked[0] && i + 1 <= marked[1]) || undefined}><button onClick={() => about(i + 1)} aria-label={t("line {n}", { n: num(i + 1) })} disabled={!text[i].trim()}><i>{i + 1}</i><code>{x}</code></button></li>)}</ol> : !problem && <p className="hint">{t("Loading…")}</p>}</div>
      <p className="small">{t("Tap a line to hear what it does.")} <a href={pageOf(repo, path, marked?.[0])} target="_blank" rel="noreferrer">{t("See it on {site}", { site: repo.host === "github" ? "GitHub" : "GitLab" })}</a></p></div>
    <div className="pane">
      {one && <section className="one-line" ref={(el) => { el?.scrollIntoView({ block: "nearest" }); }}><h2>{t("line {n}", { n: num(one.line) })}</h2>{one.say ? <Say text={one.say} on={reading === "line"} onHear={() => hear("line", [one.say])}>{close}</Say> : <p className="hint">{t("Thinking…")}</p>}</section>}
      {told ? <><h2>{t("What this file does")}</h2><Say text={told.about} />
          <button className="main" onClick={() => hear("file", all, (i) => { if (i) mark(told.blocks[i - 1].from, told.blocks[i - 1].to); })}>{t(reading === "file" ? "Stop" : "Listen from the top")}</button>
          {chips("Uses:", uses)}{chips("Used by:", usedBy.filter((i) => !plan.files[i].test))}
          <ol className="blocks-told">{told.blocks.map((b, i) => { const on = reading === "file" ? readAt === i + 1 : reading === `b${i}`; return <li key={i} data-on={on || undefined}><button className="lines" onClick={() => mark(b.from, b.to)}>{b.from === b.to ? t("line {n}", { n: num(b.from) }) : t("lines {a} to {b}", { a: num(b.from), b: num(b.to) })}</button><Say text={b.say} on={on} onHear={() => { mark(b.from, b.to); hear(reading === "file" ? "file" : `b${i}`, [b.say]); }} /></li>; })}</ol>
          {told.next && <button className="wide" disabled={more} onClick={() => part(told.next!)}>{t(more ? "Thinking…" : "Explain the next lines")}</button>}
          {told.points.length > 0 && <SayBack points={told.points} onStart={quiet} />}</>
        : problem ? <button className="wide" onClick={() => part(1)}>{t("Try again")}</button> : <p className="hint" aria-live="polite">{t("Reading the file…")}</p>}
      <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>
      {ask}</div></div>;
}

/** A small map with a voice beside it. */
const CodeSketch = () => <svg className="sketch" viewBox="0 0 480 300" aria-hidden="true">
  <g fill="none" stroke="var(--edge)" strokeWidth="4" strokeLinecap="round"><path d="M178 86C178 118 108 112 108 146M202 86C202 118 272 112 272 146M108 208C108 236 172 226 176 244M272 208C272 236 208 226 204 244" /></g>
  {([[120, 26, 140, "--blue"], [40, 148, 136, "--purple"], [204, 148, 136, "--purple"], [120, 246, 140, "--teal"]] as const).map(([x, y, w, c]) => <g key={`${x}${y}`}><rect x={x} y={y} width={w} height={c === "--teal" ? 50 : 60} rx="14" fill={`color-mix(in srgb, var(${c}) 20%, var(--card))`} stroke={`var(${c})`} strokeWidth="3" /><path d={`M${x + 20} ${y + 22}h${w * .5}M${x + 20} ${y + 38}h${w * .3}`} stroke={`var(${c})`} strokeWidth="6" strokeLinecap="round" /></g>)}
  <path d="M372 44h72a22 22 0 0 1 22 22v40a22 22 0 0 1-22 22h-44l-24 20v-20h-4a22 22 0 0 1-22-22V66a22 22 0 0 1 22-22z" fill="var(--easy-bg)" stroke="var(--easy)" strokeWidth="3" /><path d="M378 78v16M392 68v36M406 76v20M420 64v44M434 78v16" stroke="var(--easy)" strokeWidth="6" strokeLinecap="round" />
</svg>;
