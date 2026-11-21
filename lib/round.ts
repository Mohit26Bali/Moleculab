/**
 * Rounds a drawing coordinate to 3 decimal places. Use it on any SVG
 * position computed with Math.sin / Math.cos (or other transcendental
 * functions): their last digits can differ between the server's JavaScript
 * engine and the browser's, which makes React's hydration fail.
 */
export function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
