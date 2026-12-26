"use client";
import type { Text } from "@/lib/messages";
import { homeOf, isPlace, part, person, PERSONS, PersonIcon, PlaceIcon, type Person, type Place } from "./places";
import { useSettings } from "./useSettings";

/** The end of a part leads on: to another part, or back to explaining something to the same person. */
export function Onward({ to }: { to: Place | Person }) {
  const { t } = useSettings(), place = isPlace(to);
  return <section className="onward"><h2>{t("What next?")}</h2>
    <div className="cards"><a className={`hue-${place ? part(to).hue : person(to).hue}`} href={place ? part(to).href : homeOf(to)}>{place ? <PlaceIcon of={to} /> : <PersonIcon of={to} />}
      <b>{t(place ? part(to).title : "Explain something to them")}</b><span>{t(place ? part(to).about : "See which words your listener may miss, then say it again.")}</span></a></div></section>;
}

/** From how you speak to who has to understand it. */
export function Listeners({ title }: { title: Text }) {
  const { t } = useSettings();
  return <section className="onward"><h2>{t(title)}</h2>
    <nav className="people" aria-label={t(title)}>{PERSONS.filter((p) => person(p).listener).map((p) => <a key={p} className={`hue-${person(p).hue}`} href={homeOf(p)}><PersonIcon of={p} />{t(person(p).title)}</a>)}</nav></section>;
}
