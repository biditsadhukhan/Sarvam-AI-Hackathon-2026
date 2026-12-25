"use client";
import { useEffect, useState } from "react";
import { isLanguage, type Language } from "@/lib/game/languages";

const ENGLISH = "borno-khata-en", LANGUAGE = "borno-khata-language";
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch {} };

/** The language of the screens and the language being learned, shared by every page. The screens are in English until someone picks Bengali. */
export function useSettings() {
  const [ready, setReady] = useState(false);
  const [english, setEnglish] = useState(true);
  const [language, setLanguage] = useState<Language>("bn");
  useEffect(() => {
    setEnglish(read(ENGLISH) !== "0");
    const l = read(LANGUAGE);
    if (isLanguage(l)) setLanguage(l);
    setReady(true);
  }, []);
  useEffect(() => { document.documentElement.lang = english ? "en" : "bn"; }, [english]);
  return {
    ready, english, language,
    t: (bn: string, en: string) => (english ? en : bn),
    num: (n: number) => n.toLocaleString(english ? "en" : "bn"),
    switchApp: () => { write(ENGLISH, english ? "0" : "1"); setEnglish(!english); },
    learnLanguage: (l: Language) => { write(LANGUAGE, l); setLanguage(l); },
  };
}
