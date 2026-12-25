// Logica pura: nessuna rete, si prova da sola.
export type Appt = { id: string; title: string; kind: string; day: string; at_time: string | null; note: string | null; remind: string };
export type Msg = { key: string; text: string };

const DAY = 86400000, MIN = 60000;
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

// ora "da orologio" di Roma, trattata come se fosse UTC: cosi' i confronti sono semplici
export function romeNow(d: Date): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
}
const wall = (day: string, t: string) => { const [y, m, d] = day.split("-").map(Number), [h, mi] = t.split(":").map(Number); return Date.UTC(y, m - 1, d, h, mi); };
export const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dayTxt = (day: string) => { const d = new Date(wall(day, "12:00")); return `${GIORNI[d.getUTCDay()]} ${d.getUTCDate()} ${MESI[d.getUTCMonth()]}`; };

// Un'ora prima: 60 minuti prima, oppure alle 8 se manca l'ora. Il giorno prima: alle 18.
export function dueAppts(now: number, list: Appt[]): Msg[] {
  const out: Msg[] = [];
  for (const a of list) {
    if (a.remind !== "1h" && a.remind !== "1d") continue;
    const t = a.at_time ? a.at_time.slice(0, 5) : null;
    const end = wall(a.day, t ?? "20:00");
    const fire = a.remind === "1d" ? wall(a.day, "18:00") - DAY : (t ? end - 60 * MIN : wall(a.day, "08:00"));
    if (now < fire || now >= end) continue;
    const today = isoDay(now), when = a.day === today ? "Oggi" : a.day === isoDay(now + DAY) ? "Domani" : dayTxt(a.day);
    out.push({
      key: `ap:${a.id}:${a.day}:${t ?? "-"}:${a.remind}`,
      text: `<b>${esc(a.title)}</b>\n${when}${when === "Oggi" || when === "Domani" ? ", " + dayTxt(a.day) : ""}${t ? " alle " + t : ""}${a.note ? "\n\n" + esc(a.note) : ""}`,
    });
  }
  return out;
}

// Turnario: stesso calcolo dell'app (1 novembre 2026 = B2 diurno, sezione B3)
export function shiftKind(day: string): string {
  const idx = Math.round((wall(day, "00:00") - Date.UTC(2026, 10, 1)) / DAY), ph = ((idx % 4) + 4) % 4;
  const b = (((1 + (idx - ph) / 4) % 8) + 8) % 8 + 1;
  if (b === 3 && ph < 2) return "salto";
  return ["diurno", "notte", "smontante", "riposo"][ph];
}

// Promemoria mensile: dal 25 alle 10. Secondo avviso negli ultimi 2 giorni, solo se il mese dopo non ha allenamenti.
export function monthly(now: number, planned: number, ov: Record<string, string>): Msg[] {
  const d = new Date(now), y = d.getUTCFullYear(), m = d.getUTCMonth(), g = d.getUTCDate(), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  if (d.getUTCHours() < 10 || g < 25) return [];
  const late = g >= last - 1;
  if (planned > 0) return [];
  const n = new Date(Date.UTC(y, m + 1, 1)), ny = n.getUTCFullYear(), nm = n.getUTCMonth(), tot = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const free: number[] = [];
  for (let i = 1; i <= tot; i++) {
    const ds = isoDay(Date.UTC(ny, nm, i)), k = ov[ds] ?? shiftKind(ds);
    if (!["diurno", "notte", "richiamo"].includes(k)) free.push(i);
  }
  return [{
    key: `mese:${ny}-${nm + 1}:${late ? 2 : 1}`,
    text: `<b>Programma gli allenamenti di ${MESI[nm]}</b>\n${late ? "Il mese sta per iniziare e in agenda non c'è ancora niente." : "In agenda non c'è ancora niente."}\n\nOgni settimana: 2 forza, 1 corsa, 1 verticale.\nGiorni senza turno: ${free.join(", ")}.`,
  }];
}
