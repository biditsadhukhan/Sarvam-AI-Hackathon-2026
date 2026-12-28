/** The name of the app. अक्षर, অক্ষর, అక్షరం, அட்சரம், ಅಕ್ಷರ: "letter" in nearly every language of India. */
export const APP_NAME = "Akshara";
export const APP_MOTTO = "Understanding starts in your own language.";
export const APP_ABOUT = `${APP_MOTTO} Learn to close the gap between what you mean and what people understand, out loud and in ten Indian languages.`;
/** Where the feedback after the quick test goes: an account on X, without the @. */
export const FEEDBACK = "biditsadhukhan";
export type Maker = { name: string; github: string; linkedin: string; site: string; /** A square picture in /public. Without one, the first letter of the name stands in its place. */ photo?: string };
/** The people at the foot of every page. An icon whose address is empty is shown, but leads nowhere: put the address between the quotes and it is a link. */
export const MAKERS: readonly Maker[] = [
  { name: "Bidit", github: "https://github.com/biditsadhukhan", linkedin: "https://www.linkedin.com/in/biditsadhukhan/", site: "https://biditsadhukhan.in", photo: "/bidit.webp" },
  { name: "Debarshi", github: "https://github.com/debarshi29", linkedin: "https://www.linkedin.com/in/debarshi29/", site: "https://debarshi29.github.io", photo: "/debarshi.webp" },
];
