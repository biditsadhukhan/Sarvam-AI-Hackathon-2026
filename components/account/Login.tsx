"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LANGUAGE_LIST, LANGUAGES, nameIn, type Language } from "@/lib/game/languages";
import { cleanName } from "@/lib/game/player";
import type { Text } from "@/lib/messages";
import { PROBLEMS as SHARED } from "../game/shared";
import { Languages } from "../FirstRun";
import { Listener } from "../Listener";
import { pick, useSettings } from "../useSettings";
import { account, useAccount } from "./useAccount";

const PROBLEMS: Record<string, Text> = { ...SHARED,
  wrong_login: "The email or password is not right.", has_account: "There is already an account with this email. Log in instead.", weak_password: "Choose a longer or less common password, of 8 letters or more.",
  same_password: "That is already your password.", confirm_email: "Open the link in the email we sent you first.", bad_email: "This email address does not work. Check it.", closed: "Logging in is not set up yet. You can use everything else.",
  signed_out: "This link no longer works. Ask for a new one.", bad_name: "Choose a name of 2 letters or more.", busy: "Too many tries. Wait a few minutes.",
};
type Step = "language" | "email" | "sent" | "password";

/** A language first, then an email and a password, and then the name for the leaderboard. */
export function Login() {
  const { screens, language, t } = useSettings(), me = useAccount();
  const [step, setStep] = useState<Step>("language"), [chosen, setChosen] = useState<Language | null>(null), [fresh, setFresh] = useState(true);
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [agreed, setAgreed] = useState(false), [name, setName] = useState(""), [renaming, setRenaming] = useState(false);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), [notice, setNotice] = useState<Text | null>(null);
  const title = useRef<HTMLHeadingElement>(null), player = me?.player;

  async function work(make: () => Promise<unknown>) {
    setBusy(true); setProblem("");
    try { await make(); } catch (e) { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); }
    setBusy(false);
  }
  // The links in the emails for confirming and for a new password lead here, with their tokens after the #.
  useEffect(() => {
    const got = new URLSearchParams(location.hash.slice(1)), token = got.get("refresh_token");
    if (!token && !got.get("error_code")) return;
    history.replaceState(null, "", location.pathname);
    if (!token) { setProblem("signed_out"); return; }
    if (got.get("type") === "recovery") setStep("password");
    work(() => account("arrive", { token }));
  }, []);
  useEffect(() => { window.scrollTo(0, 0); title.current?.focus(); }, [step, !player, !player?.nickname]);

  const enter = (e: FormEvent) => { e.preventDefault(); work(async () => {
    const out = await account(fresh ? "join" : "in", { email, password, language: chosen! });
    setPassword("");
    if (out.confirm) { setNotice("We sent you an email. Open the link in it to finish, then log in."); setStep("sent"); }
    else if (out.player?.nickname) location.assign("/challenge");
  }); };
  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>;
  const page = (heading: string, body: ReactNode, back?: () => void) => <main className={`scene on-choose on-login ${step === "language" && !player && me?.open ? "at-language" : ""}`}>
    <header>{back ? <button className="back" onClick={back} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      : <a className="back" href="/" aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a>}<Languages /></header>
    <div className="two"><div className="whose hue-blue"><h1 ref={title} tabIndex={-1}>{heading}</h1><Listener of="me" mood="glad" /></div><div className="pane">{body}</div></div></main>;

  if (!me) return page(t("Log in"), <p className="hint">{t("Checking…")}</p>);
  if (!me.open) return page(t("Log in"), <><p className="lead">{t(PROBLEMS.closed)}</p><a className="main link" href="/challenge">{t("Take the challenge")}</a></>);

  if (player && step === "password") return page(t("Choose a new password"), <form className="join" onSubmit={(e) => { e.preventDefault(); work(async () => { await account("password", { password }); setPassword(""); setStep("language"); }); }}>
    <label className="field">{t("Password")}<input type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
    {alert}<button className="main" disabled={busy || password.length < 8}>{t("Save")}</button></form>);

  if (player && (!player.nickname || renaming)) return page(t("What should the leaderboard call you?"), <form className="join" onSubmit={(e) => { e.preventDefault(); work(async () => { await account("name", { nickname: name }); location.assign("/challenge"); }); }}>
    <label className="field">{t("Your name on the leaderboard")}<input value={name} maxLength={20} autoComplete="nickname" onChange={(e) => setName(e.target.value)} /></label>
    <p className="small">{t("Everyone sees this name. It does not have to be your real one.")}</p>
    {alert}<button className="main" disabled={busy || cleanName(name).length < 2}>{t("Continue")}</button></form>, renaming ? () => setRenaming(false) : undefined);

  if (player) return page(player.nickname, <><p className="lead">{t("Logged in as {email}", { email: player.email })}</p>
    <a className="main link" href="/challenge">{t("Take the challenge")}</a>
    {alert}<button className="wide" onClick={() => { setName(player.nickname); setRenaming(true); }}>{t("Change my name")}</button>
    <button className="text" disabled={busy} onClick={() => work(async () => { await account("out"); setStep("language"); setChosen(null); })}>{t("Log out")}</button></>);

  if (step === "sent" || step === "password") return page(t("Check your email"), <>{notice && <p className="lead">{t(notice)}</p>}{alert}<button className="wide" onClick={() => { setFresh(false); setProblem(""); setStep("language"); }}>{t("Log in")}</button></>);

  if (step === "language") return page(t("Which language is yours?"), <>
    <p className="lead">{t("Choose the language you speak. You play for it on its own leaderboard.")}</p>
    <div className="languages">{LANGUAGE_LIST.map((l) => <button key={l} aria-pressed={chosen === l} onClick={() => setChosen(l)}>
      <b lang={LANGUAGES[l].tag}>{LANGUAGES[l].name}</b><small>{nameIn(screens, l)}</small></button>)}</div>
    {alert}<button className="main stay" disabled={!chosen || busy} onClick={() => work(async () => { if (chosen !== language) await pick(chosen!, screens); setStep("email"); })}>{chosen ? t("Continue") : t("Choose a language first")}</button></>);

  return page(fresh ? t("Make an account") : t("Log in"), <>
    <div className="tabs" role="group">{[true, false].map((f) => <button key={String(f)} aria-pressed={fresh === f} onClick={() => { setFresh(f); setProblem(""); }}>{f ? t("I am new") : t("I have an account")}</button>)}</div>
    <form className="join" onSubmit={enter}>
      <label className="field">{t("Email")}<input type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="field">{t("Password")}<input type="password" autoComplete={fresh ? "new-password" : "current-password"} minLength={fresh ? 8 : undefined} maxLength={72} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {fresh && <><p className="small">{t("8 letters or more.")}</p><label className="tick"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><span>{t("I am 18 or older, or my parent has agreed. My email is kept only so that I can log in.")}</span></label></>}
      {alert}<button className="main" disabled={busy || !email || (fresh ? !agreed || password.length < 8 : !password)}>{fresh ? t("Make an account") : t("Log in")}</button></form>
    {!fresh && <button className="text" disabled={busy || !email} onClick={() => work(async () => { await account("forgot", { email }); setNotice("If there is an account with this email, a link for a new password is on its way."); setStep("sent"); })}>{t("I forgot my password")}</button>}</>,
    () => { setProblem(""); setStep("language"); });
}
