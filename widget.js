// RISVEGLIO, widget per iPhone (app Scriptable). Sola lettura.
// Si copia da Risveglio: Profilo, "Widget iPhone". Non condividere questo testo: contiene la tua chiave.
const CHIAVE = "__CHIAVE__";
const URL_DATI = "__URL__/functions/v1/widget";
const APP = "https://giannandreafabrizio-dotcom.github.io/Risveglio/";

const C = { a: new Color("#0C1730"), b: new Color("#060A14"), txt: new Color("#EAF2FF"), dim: new Color("#93A2C4"), sys: new Color("#6FE9FF"), riga: new Color("#1C2A48") };
const COL = { lavoro: new Color("#4DFFA6"), personale: new Color("#C79BFF"), allenamento: new Color("#6FE9FF") };
const TURNO = { diurno: ["Turno 8–20", "#E9BD6B"], notte: ["Notte 20–8", "#7FB2FF"], smontante: ["Smontante", "#93A2C4"], riposo: ["Riposo", "#93A2C4"], salto: ["Salto turno", "#4DFFA6"], ferie: ["Ferie", "#C79BFF"], richiamo: ["Richiamo 8–20", "#FF9F43"], libero: ["Libero", "#93A2C4"] };
const GG = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
const MM = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

const fm = FileManager.local(), file = fm.joinPath(fm.documentsDirectory(), "risveglio-widget.json");
const fam = config.widgetFamily || (config.runsInWidget ? "extraLarge" : "large");

async function leggi() {
  try {
    const r = new Request(URL_DATI);
    r.headers = { "x-widget-key": CHIAVE }; r.timeoutInterval = 12;
    const d = await r.loadJSON();
    if (r.response && r.response.statusCode === 401) return { err: "Chiave non valida: copia di nuovo il widget da Risveglio" };
    if (!d || !d.ok) throw new Error("dati");
    d.letto = Date.now(); fm.writeString(file, JSON.stringify(d));
    return d;
  } catch (e) {
    try { const d = JSON.parse(fm.readString(file)); d.vecchio = true; return d; } catch (e2) { return { err: "Nessuna connessione" }; }
  }
}
const ora = (d) => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
const hm = (a) => (a.at_time ? a.at_time.slice(0, 5) : "");
const giorno = (s) => new Date(s + "T12:00:00");
const restano = (d) => d.appts.filter((a) => !a.at_time || hm(a) >= ora(new Date()));
const turno = (k) => TURNO[k] || [k, "#93A2C4"];

function testo(st, s, size, col, peso) {
  const t = st.addText(String(s));
  t.font = peso === "b" ? Font.boldSystemFont(size) : peso === "m" ? Font.mediumSystemFont(size) : Font.systemFont(size);
  t.textColor = col; t.lineLimit = 1; t.minimumScaleFactor = 0.75;
  return t;
}
function barra(st, w, val, col) {
  const f = st.addStack(); f.size = new Size(w, 6); f.cornerRadius = 3; f.backgroundColor = C.riga; f.layoutHorizontally();
  if (val > 0) { const p = f.addStack(); p.size = new Size(Math.max(6, Math.round(w * Math.min(1, val))), 6); p.cornerRadius = 3; p.backgroundColor = col; }
  f.addSpacer();
}
function riga(st, a, size) {
  const r = st.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.spacing = 7;
  const s = r.addStack(); s.size = new Size(3, size + 5); s.cornerRadius = 1.5; s.backgroundColor = COL[a.kind] || C.dim;
  if (hm(a)) { const o = r.addStack(); o.size = new Size(40, 0); testo(o, hm(a), size, C.dim, "m"); o.addSpacer(); }
  testo(r, a.title, size, C.txt, "m"); r.addSpacer();
}
function elenco(st, list, max, size) {
  const n = list.length > max ? max - 1 : list.length;
  list.slice(0, n).forEach((a) => riga(st, a, size));
  if (list.length > n) testo(st, "e altri " + (list.length - n), size - 1, C.dim);
}
function testata(st, d, size) {
  const g = giorno(d.day);
  testo(st, GG[g.getDay()] + " " + g.getDate() + (fam === "small" ? "" : " " + MM[g.getMonth()]), size, C.txt, "b");
  const t = turno(d.shift); testo(st, t[0], size - 3, new Color(t[1]), "m");
}
const fatte = (d) => d.quest.total - d.quest.missing.length;
function quest(st, d, w) {
  const r = st.addStack(); r.layoutHorizontally(); r.size = new Size(w, 0);
  testo(r, "Quest", 13, C.dim, "m"); r.addSpacer(); testo(r, fatte(d) + " su " + d.quest.total, 13, C.txt, "b");
  st.addSpacer(4); barra(st, w, d.quest.total ? fatte(d) / d.quest.total : 0, C.sys);
}
function agenda(d, st, max, size) { // oggi, e quando oggi e' finito domani
  const l = restano(d), dom = !l.length;
  testo(st, dom ? "Domani · " + turno(d.tomorrow.shift)[0] : "Oggi", 12, C.sys, "b");
  const x = dom ? d.tomorrow.appts : l;
  if (x.length) elenco(st, x, max, size); else testo(st, "Niente in agenda", size, C.dim);
}

function piccolo(w, d) {
  testata(w, d, 17); w.addSpacer();
  const l = restano(d), a = l[0] || d.tomorrow.appts[0];
  if (a) {
    testo(w, (l.length ? "" : "Domani ") + (hm(a) || (l.length ? "Oggi" : "")), 13, C.sys, "b");
    const t = testo(w, a.title, 14, C.txt, "m"); t.lineLimit = 2;
  } else testo(w, "Niente in agenda", 14, C.dim);
  w.addSpacer(); quest(w, d, 132);
}
function medio(w, d) {
  const r = w.addStack(); r.layoutHorizontally(); r.spacing = 14;
  const s = r.addStack(); s.layoutVertically(); s.size = new Size(118, 134);
  testata(s, d, 17); s.addSpacer(); quest(s, d, 118); s.addSpacer(8);
  testo(s, "Livello " + d.level + " · " + d.week + " su 3 all.", 12, C.dim);
  const g = r.addStack(); g.layoutVertically(); g.size = new Size(198, 134); g.spacing = 5; agenda(d, g, 4, 14); g.addSpacer();
}
function sezione(w, titolo, list, max) {
  const o = w.addStack(); o.layoutVertically(); o.spacing = 5; testo(o, titolo, 12, C.sys, "b");
  if (list.length) elenco(o, list, max, 14); else testo(o, "Niente in agenda", 14, C.dim);
}
function grande(w, d) {
  const alto = fam !== "large", W = Device.screenSize().width >= 428 ? 336 : 300; // alto = misura piu' grande, iOS 27
  const h = w.addStack(); h.layoutHorizontally(); h.topAlignContent(); h.size = new Size(W, 0);
  const s = h.addStack(); s.layoutVertically(); testata(s, d, 21); h.addSpacer();
  const v = h.addStack(); v.layoutVertically();
  testo(v, "Livello " + d.level, 15, C.sys, "b"); testo(v, d.xp + " su " + d.need + " XP", 12, C.dim);
  w.addSpacer(12);
  const l = restano(d), t = d.tomorrow.appts;
  sezione(w, "Oggi", l, alto ? 5 : 4); w.addSpacer(10);
  sezione(w, "Domani · " + turno(d.tomorrow.shift)[0], t, alto ? 4 : 3);
  const posto = 10 - Math.max(1, Math.min(5, l.length)) - Math.max(1, Math.min(4, t.length));
  if (alto && posto > 0 && d.next && d.next.length) { // prossimi giorni, solo se c'e' posto
    w.addSpacer(10); const o = w.addStack(); o.layoutVertically(); o.spacing = 5; testo(o, "Prossimi", 12, C.sys, "b");
    d.next.slice(0, Math.min(8, posto)).forEach((a) => {
      const g = giorno(a.day);
      riga(o, { ...a, title: GG[g.getDay()].slice(0, 3) + " " + g.getDate() + " " + MM[g.getMonth()] + "  " + (hm(a) ? hm(a) + "  " : "") + a.title, at_time: null }, 14);
    });
  }
  w.addSpacer(); quest(w, d, W); w.addSpacer(6);
  const q = d.quest.missing;
  if (alto && q.length) { // quest da fare su due colonne, scritte per intero
    const c = w.addStack(); c.layoutHorizontally(); c.topAlignContent(); c.spacing = 10;
    const m = q.length > 10 ? [...q.slice(0, 9), "e altre " + (q.length - 9)] : q, meta = Math.ceil(m.length / 2);
    [m.slice(0, meta), m.slice(meta)].forEach((x) => {
      const k = c.addStack(); k.layoutVertically(); k.spacing = 3; k.size = new Size((W - 10) / 2, 0);
      x.forEach((n) => { const z = k.addStack(); z.layoutHorizontally(); testo(z, "○ " + n, 13, C.dim); z.addSpacer(); });
    });
  } else { const z = testo(w, q.length ? "Mancano: " + q.join(", ") : "Tutte completate", 12, C.dim); z.lineLimit = 2; z.minimumScaleFactor = 0.8; }
  w.addSpacer(8);
  testo(w, "Allenamenti: " + d.week + " su 3" + (d.streak > 0 ? "   Serie: " + d.streak + (d.streak === 1 ? " giorno" : " giorni") : ""), 12, C.txt, "m");
}
// Schermata di blocco: niente nomi dei pazienti, la vede chiunque
const vago = (a) => (hm(a) ? hm(a) + " " : "") + (a.kind === "lavoro" ? "Lavoro" : a.title);
function blocco(w, d) {
  const l = restano(d), bianco = new Color("#FFFFFF");
  if (fam === "accessoryInline") { w.addText(l[0] ? vago(l[0]) : turno(d.shift)[0]); return; }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const a = w.addText(fatte(d) + "/" + d.quest.total); a.font = Font.boldSystemFont(17); a.centerAlignText();
    const b = w.addText("quest"); b.font = Font.systemFont(10); b.centerAlignText(); return;
  }
  testo(w, turno(d.shift)[0], 14, bianco, "b");
  testo(w, l[0] ? vago(l[0]) : "Niente in agenda", 14, bianco, "m");
  testo(w, "Quest " + fatte(d) + " su " + d.quest.total, 13, bianco);
}

const d = await leggi(), w = new ListWidget();
w.url = APP; w.refreshAfterDate = new Date(Date.now() + 15 * 60000);
if (!fam.startsWith("accessory")) {
  const g = new LinearGradient(); g.colors = [C.a, C.b]; g.locations = [0, 1]; w.backgroundGradient = g; w.setPadding(16, 16, 16, 16);
}
// dati di ieri senza rete: meglio dirlo che mostrare il giorno sbagliato
const adesso = new Date(), oggi = adesso.getFullYear() + "-" + String(adesso.getMonth() + 1).padStart(2, "0") + "-" + String(adesso.getDate()).padStart(2, "0");
if (d.err || (d.vecchio && d.day !== oggi)) {
  const t = w.addText(d.err || "Nessuna connessione"); t.font = Font.mediumSystemFont(14); t.lineLimit = 5; t.textColor = fam.startsWith("accessory") ? new Color("#FFFFFF") : C.txt;
} else if (fam.startsWith("accessory")) blocco(w, d);
else if (fam === "small") piccolo(w, d);
else if (fam === "medium") medio(w, d);
else grande(w, d);

if (config.runsInWidget) Script.setWidget(w); else await w.presentLarge();
Script.complete();
