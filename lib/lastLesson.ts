/**
 * Per-browser memory of where the learner is: the last lesson opened and the
 * last unit tab chosen on the home page. A convenience only, so every read and
 * write tolerates storage being unavailable (private windows, blocked storage).
 */
const LESSON_KEY = "chem:lastLesson";
const UNIT_KEY = "chem:homeUnit";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable: nothing to remember, nothing breaks.
  }
}

export const readLastLesson = () => read(LESSON_KEY);
export const writeLastLesson = (href: string) => write(LESSON_KEY, href);
export const readHomeUnit = () => {
  const v = Number(read(UNIT_KEY));
  return Number.isInteger(v) && v > 0 ? v : null;
};
export const writeHomeUnit = (unit: number) => write(UNIT_KEY, String(unit));
