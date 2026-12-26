// Promemoria mensile: riportare visite e incassi in NutriGest e Patrimonio. Logica pura.
import { isoDay, type Msg } from "./logic.ts";

const M = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const CONTROLLO = 30, PRIMA = 70; // euro, detti da Fabrizio
// Il primo del mese dalle 10 alle 22. La prima volta il 2 gennaio 2027, come ha chiesto Fabrizio.
export function syncTime(now: number): boolean {
  const d = new Date(now), h = d.getUTCHours();
  if (now < Date.UTC(2027, 0, 1) || h < 10 || h >= 22) return false;
  return d.getUTCDate() === (d.getUTCFullYear() === 2027 && d.getUTCMonth() === 0 ? 2 : 1);
}
export function syncRange(now: number): [string, string] { // mese appena finito: dal primo giorno, escluso il primo del mese dopo
  const d = new Date(now), y = d.getUTCFullYear(), m = d.getUTCMonth();
  return [isoDay(Date.UTC(y, m - 1, 1)), isoDay(Date.UTC(y, m, 1))];
}
export function syncMsg(now: number, titles: string[]): Msg {
  const from = syncRange(now)[0], mese = M[+from.slice(5, 7) - 1];
  const prime = titles.filter((t) => /prima visita/i.test(t)).length;
  const contr = titles.filter((t) => !/prima visita/i.test(t) && /controll[oi]/i.test(t)).length;
  const p = [`<b>Sincronizza ${mese}</b>`];
  if (prime + contr) {
    if (contr) p.push(`Controlli: ${contr}, ${contr * CONTROLLO} €`);
    if (prime) p.push(`Prime visite: ${prime}, ${prime * PRIMA} €`);
    p.push(`Totale previsto: ${contr * CONTROLLO + prime * PRIMA} €`);
  } else p.push("In Risveglio non risultano visite.");
  p.push("", "1. Scrivi a Claude: sincronizza NutriGest e Patrimonio.", "2. Digli chi è venuto e chi ha pagato.", "3. Controlla l'elenco e dai l'ok.");
  return { key: `sincro:${from.slice(0, 7)}`, text: p.join("\n") };
}
