// Promemoria mensile: confrontare le visite di Risveglio con Patrimonio e NutriGest. Logica pura.
import { esc, isoDay, type Msg } from "./logic.ts";

const M = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const G = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const CONTROLLO = 30, PRIMA = 70; // euro, detti da Fabrizio
export type Visita = { title: string; day: string; status: string };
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
const isPrima = (v: Visita) => /prima visita/i.test(v.title);
const isContr = (v: Visita) => !isPrima(v) && /controll[oi]/i.test(v.title);
const nome = (v: Visita) => esc(v.title.replace(/prima visita|controll[oi]/i, "").replace(/^[\s,:.-]+|[\s,:.-]+$/g, "") || "senza nome");
const riga = (v: Visita) => { const d = new Date(v.day + "T12:00Z"); return `• ${G[d.getUTCDay()]} ${d.getUTCDate()}  ${nome(v)}`; };
export function syncMsg(now: number, list: Visita[]): Msg {
  const from = syncRange(now)[0], mese = M[+from.slice(5, 7) - 1];
  const ok = list.filter((v) => v.status !== "annullato"), c = ok.filter(isContr), p1 = ok.filter(isPrima);
  const no = list.filter((v) => v.status === "annullato" && (isContr(v) || isPrima(v)));
  const boh = ok.filter((v) => !isPrima(v) && !isContr(v)); // impegni di lavoro senza tipo: non contati
  const p = [`<b>Visite di ${mese}</b>`];
  if (c.length) p.push("", `<b>Controlli: ${c.length}, ${c.length * CONTROLLO} €</b>`, ...c.map(riga));
  if (p1.length) p.push("", `<b>Prime visite: ${p1.length}, ${p1.length * PRIMA} €</b>`, ...p1.map(riga));
  if (no.length) p.push("", `<b>Annullate, non contate: ${no.length}</b>`, ...no.map(riga));
  if (c.length + p1.length) p.push("", `<b>Totale previsto: ${c.length * CONTROLLO + p1.length * PRIMA} €</b>`);
  else if (!boh.length) p.push("In Risveglio non risultano visite.");
  if (boh.length) p.push("", `<b>Da controllare: ${boh.length}</b>`, "Senza \"controllo\" o \"prima visita\", non contate:", ...boh.map(riga));
  p.push("", "Confronta l'elenco con le entrate di Patrimonio. Poi scrivi a Claude: sincronizza NutriGest.");
  return { key: `sincro:${from.slice(0, 7)}`, text: p.join("\n") };
}
