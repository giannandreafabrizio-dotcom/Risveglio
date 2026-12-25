// Riepiloghi: mattina (7:00, solo se oggi ci sono appuntamenti), sera (20:30), quest mancanti (19:00), settimana (domenica alle 18:00). Logica pura.
import { esc, isoDay, type Msg, shiftKind } from "./logic.ts";

const DAY = 86400000, SKIP_PENALTY = 70; // stesso valore dell'app
const G = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
const M = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const TURNO: Record<string, string> = {
  diurno: "Turno 8–20", notte: "Notte 20–8, di giorno sei libero", smontante: "Smontante", riposo: "Riposo",
  salto: "Salto turno, libero", ferie: "Ferie", richiamo: "Richiamo 8–20", libero: "Libero",
};
type A = { title: string; kind: string; at_time: string | null; day?: string };
export type DayData = { start: string | null; active: number; missing: string[]; ov: string | null; appts: A[] };
export type WeekData = { days: number; sets: number; kg: number; km: number; quests: number; xp: number; level: number; records: { name: string; kg: number }[]; next: A[] };

const mins = (now: number) => { const d = new Date(now); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
export const morningTime = (now: number) => mins(now) >= 7 * 60 && mins(now) < 10 * 60;
export const eveningTime = (now: number) => mins(now) >= 20 * 60 + 30 && mins(now) < 23 * 60;
export const questTime = (now: number) => mins(now) >= 19 * 60 && mins(now) < 22 * 60;
export const weekTime = (now: number) => new Date(now).getUTCDay() === 0 && mins(now) >= 18 * 60 && mins(now) < 22 * 60;
export const monday = (now: number) => isoDay(now - ((new Date(now).getUTCDay() + 6) % 7) * DAY);
const row = (a: A) => `${a.at_time ? a.at_time.slice(0, 5) + "  " : "• "}${esc(a.title)}`;
const num = (n: number) => Number(n).toLocaleString("it-IT");

// d = dati chiesti per ieri, quindi appts sono quelli di oggi; quelli gia' passati si saltano
export function morning(now: number, d: DayData): Msg | null {
  const o = new Date(now), t = isoDay(now), ora = o.toISOString().slice(11, 16);
  const ap = d.appts.filter((a) => a.kind !== "allenamento" && (!a.at_time || a.at_time.slice(0, 5) > ora));
  if (!ap.length) return null;
  return { key: `mattina:${t}`, text: [`<b>Oggi, ${G[o.getUTCDay()].toLowerCase()} ${o.getUTCDate()} ${M[o.getUTCMonth()]}</b>`, TURNO[d.ov ?? shiftKind(t)], "", "<b>Appuntamenti</b>", ...ap.map(row)].join("\n") };
}
export function evening(now: number, d: DayData): Msg {
  const t = isoDay(now + DAY), o = new Date(now + DAY), tr = d.appts.filter((a) => a.kind === "allenamento"), ap = d.appts.filter((a) => a.kind !== "allenamento");
  const p = [`<b>Domani, ${G[o.getUTCDay()].toLowerCase()} ${o.getUTCDate()} ${M[o.getUTCMonth()]}</b>`, TURNO[d.ov ?? shiftKind(t)]];
  if (ap.length) p.push("", "<b>Appuntamenti</b>", ...ap.map(row));
  if (tr.length) p.push("", "<b>Allenamento</b>", ...tr.map(row));
  if (!d.appts.length) p.push("", "Niente in agenda.");
  return { key: `sera:${isoDay(now)}`, text: p.join("\n") };
}
export function questReminder(now: number, d: DayData): Msg | null {
  const today = isoDay(now);
  if (!d.start || d.start > today || !d.missing.length || !d.active) return null;
  const pen = Math.round(SKIP_PENALTY * d.missing.length / d.active), n = d.missing.length;
  return { key: `quest:${today}`, text: `<b>${n === 1 ? "Manca 1 quest" : `Mancano ${n} quest`}</b>\n${d.missing.map((x) => "• " + esc(x)).join("\n")}\n\nSe resta così perdi ${pen} XP.` };
}
export function week(now: number, w: WeekData): Msg {
  const p = ["<b>La tua settimana</b>", `Allenamenti: ${w.days}${w.days >= 3 ? ", obiettivo raggiunto" : " su 3"}`];
  if (w.sets) p.push(`Pesi: ${w.sets} serie, ${num(w.kg)} kg spostati`);
  if (Number(w.km)) p.push(`Corsa: ${num(w.km)} km`);
  p.push(`Quest completate: ${w.quests}`, `XP: ${w.xp > 0 ? "+" : ""}${w.xp}, sei al livello ${w.level}`);
  if (w.records.length) p.push("", "<b>Record</b>", ...w.records.map((r) => `• ${esc(r.name)}: ${num(r.kg)} kg`));
  p.push("", "<b>Prossima settimana</b>");
  if (!w.next.length) p.push("Niente in agenda.");
  for (const a of w.next) { const o = new Date(a.day + "T12:00Z"); p.push(`${G[o.getUTCDay()].slice(0, 3)} ${o.getUTCDate()}  ${a.at_time ? a.at_time.slice(0, 5) + " " : ""}${esc(a.title)}`); }
  return { key: `settimana:${monday(now)}`, text: p.join("\n") };
}
