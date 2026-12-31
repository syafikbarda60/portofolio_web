// Plain module (no "use client"), so the server page can call ride() too.
export type Tone = "red" | "ink" | "gold" | "green" | "cream";

/** Short giant name and world colour per project, from the concept's prototype. */
const RIDE: Record<string, [string, Tone]> = {
  rangkul: ["Rangkul", "green"],
  sajiwa: ["Sajiwa", "gold"],
  drift: ["Drift", "red"],
  "creation-exam": ["Exam", "green"],
  "swadaya-panen": ["Panen", "gold"],
  "npk-monitoring": ["NPK", "red"],
  "rat-pest-detection": ["Rats", "cream"],
  "expense-tracker": ["Expense", "green"],
  sitiga: ["Sitiga", "gold"],
  "whs-portal": ["Maritime", "red"],
  "himaskom-profile": ["Himaskom", "cream"],
};
const TONES: Tone[] = ["green", "gold", "red", "cream"];
/** A project added later (admin) gets its first word and a colour in turn. */
export const ride = (slug: string, title: string, i: number): [string, Tone] =>
  RIDE[slug] ?? [title.split(" ")[0], TONES[i % TONES.length]];
