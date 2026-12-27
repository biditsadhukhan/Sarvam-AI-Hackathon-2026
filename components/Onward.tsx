"use client";
import type { Text } from "@/lib/messages";
import { homeOf, isPlace, part, person, PERSONS, PersonIcon, PlaceIcon, type Person, type Place } from "./places";
import { useSettings } from "./useSettings";

/** The end of a part leads on: to other parts, or back to explaining something to the same person. */
export function Onward({ to }: { to: Place | Person | (Place | Person)[] }) {
  const { t } = useSettings();
  return <section className="onward"><h2>{t("What next?")}</h2>
    <div className="cards">{[to].flat().map((x) => { const place = isPlace(x); return <a key={x} className={`hue-${place ? part(x).hue : person(x).hue}`} href={place ? part(x).href : homeOf(x)}>{place ? <PlaceIcon of={x} /> : <PersonIcon of={x} />}
      <b>{t(place ? part(x).title : "Explain something to them")}</b><span>{t(place ? part(x).about : "See which of your words may be hard for your listener, and get easier ones.")}</span></a>; })}</div></section>;
}

/** From how you speak to who has to understand it. */
export function Listeners({ title }: { title: Text }) {
  const { t } = useSettings();
  return <section className="onward"><h2>{t(title)}</h2>
    <nav className="people" aria-label={t(title)}>{PERSONS.filter((p) => person(p).listener).map((p) => <a key={p} className={`hue-${person(p).hue}`} href={homeOf(p)}><PersonIcon of={p} />{t(person(p).title)}</a>)}</nav></section>;
}
