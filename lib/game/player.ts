export const isId = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
export const cleanName = (x: unknown) => String(x ?? "").normalize("NFC").replace(/[^\p{L}\p{M}\p{N} _.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 20);
