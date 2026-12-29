"use client";
import { useSettings } from "../useSettings";
import { WayIcon } from "./Ways";

/** India's helpline for money lost to a fake call or message, on the phone in the reader's hand. The sooner the bank is told, the better the chance to stop it. */
export function Helpline() {
  const { t } = useSettings();
  return <p className="helpline"><span>{t("Was money taken by a fake call? Call the national helpline at once.")}</span><a className="wide link" href="tel:1930"><WayIcon of="phone" /><b>1930</b></a></p>;
}
