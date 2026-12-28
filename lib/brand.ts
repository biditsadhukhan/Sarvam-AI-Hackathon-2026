/** The name of the app. अक्षर, অক্ষর, అక్షరం, அட்சரம், ಅಕ್ಷರ: "letter" in nearly every language of India. */
export const APP_NAME = "Akshara";
export const APP_ABOUT = "You explained it. Did they understand? Learn to explain things so that people really follow you, out loud and in ten Indian languages.";
export type Maker = { name: string; github: string; linkedin: string; site: string; /** The logo of the site, instead of a globe. */ mark?: string };
/** The signatures at the foot of every page. An icon whose address is empty is shown, but leads nowhere: put the address between the quotes and it is a link. */
export const MAKERS: readonly Maker[] = [
  { name: "Bidit Sadhukhan", github: "https://github.com/biditsadhukhan", linkedin: "https://www.linkedin.com/in/biditsadhukhan/", site: "https://biditsadhukhan.in", mark: "/bidit.png" },
  { name: "Debarshi Chakraborty", github: "", linkedin: "", site: "" },
];
