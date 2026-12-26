// Risveglio: riceve i passi di Apple Salute da un Comando rapido. Scrive solo i passi in stat_logs.
// La chiave e' la prima riga del testo; nel database c'e' solo la sua impronta sha256.
import { createClient } from "npm:@supabase/supabase-js@2";
import { leggi } from "./leggi.ts";

const OWNER = "00000000-0000-0000-0000-000000000001", DAY = 86400000;
const dico = (s: string, status = 200) => new Response(s, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return dico("Risveglio", 405);
  if (Number(req.headers.get("content-length") ?? 0) > 20000) return dico("Testo troppo lungo", 413);
  let testo = await req.text(); if (testo.length > 20000) return dico("Testo troppo lungo", 413);
  if (testo.startsWith('"')) try { const j = JSON.parse(testo); if (typeof j === "string") testo = j; } catch { /* testo semplice */ }
  const l = leggi(testo);
  if (!/^[0-9a-f]{64}$/.test(l.chiave)) return dico("Chiave non valida: ricopia il testo da Risveglio.", 401);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(l.chiave)))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const { data: k, error: ke } = await db.from("health_key").select("hash").eq("id", 1).maybeSingle();
  if (ke) return dico("Errore, riprova", 500);
  if (!k || k.hash !== hash) return dico("Chiave non valida: ricopia il testo da Risveglio.", 401);
  if (l.errore) return dico(l.errore, 422);

  const oggi = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const da = new Date(Date.parse(oggi + "T00:00:00Z") - 40 * DAY).toISOString().slice(0, 10), buoni = l.giorni.filter((g) => g.day >= da && g.day <= oggi);
  if (!buoni.length) return dico("Nessun giorno recente nei dati.", 422);
  const riga = `Risveglio: ${buoni.length} ${buoni.length === 1 ? "giorno ricevuto" : "giorni ricevuti"}. Oggi ${(buoni.find((g) => g.day === oggi)?.n ?? 0).toLocaleString("it-IT")} passi.`;
  if (l.prova) return dico("PROVA, niente salvato. " + riga);
  // si tiene il valore piu' alto: un invio parziale non cancella quello buono
  const { data: gia, error: ge } = await db.from("stat_logs").select("log_date,amount").eq("user_id", OWNER).eq("activity", "passi").in("log_date", buoni.map((g) => g.day));
  if (ge) return dico("Errore, riprova", 500);
  const prima = new Map((gia ?? []).map((x) => [x.log_date, Number(x.amount)])), righe = buoni.filter((g) => g.n > (prima.get(g.day) ?? 0)).map((g) => ({ user_id: OWNER, log_date: g.day, activity: "passi", amount: g.n, variant: "salute" }));
  if (righe.length) { const { error } = await db.from("stat_logs").upsert(righe, { onConflict: "user_id,log_date,activity" }); if (error) return dico("Non salvato, riprova", 500); }
  await db.from("health_key").update({ last_at: new Date().toISOString(), last_days: buoni.length }).eq("id", 1);
  return dico(riga);
});
