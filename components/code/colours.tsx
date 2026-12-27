import type { ReactNode } from "react";

const WORDS = "abstract|as|async|await|break|case|catch|class|const|continue|def|default|defer|del|do|elif|else|enum|except|export|extends|false|False|final|finally|fn|for|from|func|function|go|if|impl|implements|import|in|interface|is|lambda|let|match|mod|module|mut|namespace|new|nil|None|not|null|or|and|package|pass|private|protected|pub|public|raise|readonly|return|select|self|static|struct|super|switch|this|throw|throws|trait|true|True|try|type|undefined|use|using|val|var|void|when|where|while|with|yield";
const HASH = /\.(?:py|rb|sh|bash|r|ex|exs|jl|toml|ya?ml|tf|php)$|(?:^|\/)(?:Dockerfile|Makefile|Gemfile|requirements\.txt)$/i;
/** Colours for comments, texts and the words of the language. It looks at one line at a time and knows long comments only by how they begin and end: enough to find one's way. */
export function colours(lines: string[], path: string): ReactNode[][] {
  const parts = new RegExp(`(${HASH.test(path) ? "(?<![\\w&])#.*$" : "(?<!:)\\/\\/.*$|\\/\\*.*?(?:\\*\\/|$)|<!--.*?(?:-->|$)|(?<![\\w-])--\\s.*$"})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|\\b(${WORDS})\\b`, "g");
  let long: string | null = null; // what ends the long comment or text we are in
  return lines.map((line) => {
    if (long) { const end = line.indexOf(long); if (end >= 0) long = null; return [<q key="0" data-of="note">{line}</q>]; }
    const doc = line.match(/^\s*[rbuf]*("""|''')/i)?.[1];
    if (doc) { if (line.split(doc).length % 2 === 0) long = doc; return [<q key="0" data-of="note">{line}</q>]; }
    if (!HASH.test(path) && /\/\*(?!.*\*\/)/.test(line)) long = "*/"; else if (/<!--(?!.*-->)/.test(line)) long = "-->";
    const out: ReactNode[] = []; let at = 0;
    for (const m of line.matchAll(parts)) { if (m.index > at) out.push(line.slice(at, m.index)); out.push(<q key={m.index} data-of={m[1] ? "note" : m[2] ? "text" : "word"}>{m[0]}</q>); at = m.index + m[0].length; }
    out.push(line.slice(at));
    return out;
  });
}
