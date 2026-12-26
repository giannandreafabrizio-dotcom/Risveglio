// Legge il testo mandato da Comandi rapidi: chiave, poi PASSI con un numero per riga, poi DATE con una data per riga.
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const EN: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const due = (n: number) => String(n).padStart(2, "0");

export function data(s: string): string | null {
  let m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = s.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{4}|\d{2})(?!\d)/); if (m) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${due(+m[2])}-${due(+m[1])}`;
  const mese = (x: string) => { const k = x.slice(0, 3).toLowerCase(); return MESI.indexOf(k) + 1 || EN[k] || 0; };
  m = s.match(/(\d{1,2})\s+([a-zA-Z]{3,})\.?\s+(\d{4})/); if (m && mese(m[2])) return `${m[3]}-${due(mese(m[2]))}-${due(+m[1])}`;
  m = s.match(/([a-zA-Z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/); if (m && mese(m[1])) return `${m[3]}-${due(mese(m[1]))}-${due(+m[2])}`;
  return null;
}
export function passi(s: string): number | null {
  const m = s.match(/\d[\d.,'’\u00a0\u202f]*/); if (!m) return null;
  let x = m[0].replace(/['’\u00a0\u202f]/g, "").replace(/[.,]$/, "");
  const migliaia = x.replace(/[.,](?=\d{3}(\D|$))/g, "");               // 8.432 oppure 8,432 = ottomila
  let n = parseFloat(migliaia.replace(",", ".")); if (n > 100000) n = parseFloat(x.replace(",", "."));   // 843.512 = decimali
  return isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n) : null;
}
export function leggi(testo: string): { chiave: string; prova: boolean; giorni: { day: string; n: number }[]; errore?: string } {
  const r = testo.replace(/\r/g, "").split("\n").map((x) => x.trim()).filter(Boolean), chiave = (r[0] ?? "").toLowerCase();
  const p = r.findIndex((x) => /^passi$/i.test(x)), d = r.findIndex((x) => /^date$/i.test(x)), out = { chiave, prova: r.some((x) => x === "PROVA"), giorni: [] as { day: string; n: number }[] };
  if (p < 1 || d < p) return { ...out, errore: "Nel testo mancano le parole PASSI e DATE." };
  const V = r.slice(p + 1, d), D = r.slice(d + 1);
  if (!V.length || !D.length) return { ...out, errore: "Non è arrivato nessun dato. Controlla che Comandi rapidi possa leggere i passi." };
  if (V.length !== D.length) return { ...out, errore: `Sono arrivati ${V.length} valori e ${D.length} date: controlla le due variabili.` };
  const M = new Map<string, number>();
  for (let i = 0; i < V.length; i++) { const day = data(D[i]), n = passi(V[i]); if (!day || n === null) return { ...out, errore: `Riga non leggibile: "${V[i].slice(0, 30)}" e "${D[i].slice(0, 30)}".` }; M.set(day, (M.get(day) ?? 0) + n); }
  return { ...out, giorni: [...M].map(([day, n]) => ({ day, n })) };
}
