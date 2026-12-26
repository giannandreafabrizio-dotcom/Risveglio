// Risveglio: avvisi su Telegram. Chiamata ogni 5 minuti dal database (x-cron-key)
// oppure dall'app con l'accesso di Fabrizio per il messaggio di prova.
import { createClient } from "npm:@supabase/supabase-js@2";
import { type Appt, dueAppts, isoDay, monthly, romeNow } from "./logic.ts";
import { type DayData, evening, eveningTime, monday, morning, morningTime, questReminder, questTime, week, weekTime, type WeekData } from "./riepiloghi.ts";
import { syncMsg, syncRange, syncTime, type Visita } from "./sincro.ts";

const OWNER = "00000000-0000-0000-0000-000000000001";
const FABRIZIO = "ce9c6570-d185-4ffe-8865-2401778f5c24";
const CORS = { "Access-Control-Allow-Origin": "https://giannandreafabrizio-dotcom.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function send(text: string): Promise<string | null> {
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN")!.trim(), chat = Deno.env.get("TELEGRAM_CHAT_ID")!.trim();
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ chat_id: chat, text: text.slice(0, 4000), parse_mode: "HTML" }),
    });
    if (r.ok) return null;
    return r.status === 401 || r.status === 404 ? "token" : r.status === 400 || r.status === 403 ? "chat" : "telegram";
  } catch { return "telegram"; } // mai scrivere l'errore: contiene l'indirizzo con il token
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false }, 405);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const ready = !!Deno.env.get("TELEGRAM_BOT_TOKEN") && !!Deno.env.get("TELEGRAM_CHAT_ID");

  const key = req.headers.get("x-cron-key");
  if (!key) {
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data } = await db.auth.getUser(jwt);
    if (data?.user?.id !== FABRIZIO) return json({ ok: false }, 401);
    if (!ready) return json({ ok: false, reason: "segreti" });
    const err = await send("<b>Risveglio è collegato a Telegram</b>\nQui arriveranno gli avvisi dell'agenda.");
    return json(err ? { ok: false, reason: err } : { ok: true });
  }
  const { data: valid } = await db.rpc("cron_key_ok", { k: key });
  if (valid !== true) return json({ ok: false }, 401);
  if (!ready) return json({ ok: true, waiting: true });

  const now = romeNow(new Date()), d = new Date(now), today = isoDay(now);
  const n1 = isoDay(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)), n2 = isoDay(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 1));
  const [ap, pl, ov] = await Promise.all([
    db.from("appointments").select("id,title,kind,day,at_time,note,remind").eq("user_id", OWNER).eq("status", "previsto").neq("remind", "none").gte("day", today).lte("day", isoDay(now + 86400000)),
    db.from("appointments").select("id", { count: "exact", head: true }).eq("user_id", OWNER).eq("kind", "allenamento").eq("status", "previsto").gte("day", n1).lt("day", n2),
    db.from("shift_overrides").select("day,kind").eq("user_id", OWNER).gte("day", n1).lt("day", n2),
  ]);
  if (ap.error || pl.error || ov.error) return json({ ok: false, reason: "db" }, 500);
  const msgs = [...dueAppts(now, (ap.data ?? []) as Appt[]), ...monthly(now, pl.count ?? 0, Object.fromEntries((ov.data ?? []).map((o) => [o.day, o.kind])))];
  // i riepiloghi non bloccano gli avvisi degli appuntamenti: se i dati mancano si riprova al giro dopo
  let failed = 0, sent = 0;
  if (morningTime(now)) {
    const { data, error } = await db.rpc("telegram_day", { d: isoDay(now - 86400000) });
    if (error || !data) failed++;
    else { const m = morning(now, data as DayData); if (m) msgs.push(m); }
  }
  if (eveningTime(now) || questTime(now)) {
    const { data, error } = await db.rpc("telegram_day", { d: today });
    if (error || !data) failed++;
    else {
      if (questTime(now)) { const q = questReminder(now, data as DayData); if (q) msgs.push(q); }
      if (eveningTime(now)) msgs.push(evening(now, data as DayData));
    }
  }
  if (weekTime(now)) {
    const { data, error } = await db.rpc("telegram_week", { mon: monday(now) });
    if (error || !data) failed++; else msgs.push(week(now, data as WeekData));
  }
  if (syncTime(now)) {
    const [from, to] = syncRange(now);
    const { data, error } = await db.from("appointments").select("title,day,status").eq("user_id", OWNER).eq("kind", "lavoro").gte("day", from).lt("day", to).order("day").order("at_time");
    if (error) failed++; else msgs.push(syncMsg(now, (data ?? []) as Visita[]));
  }
  for (const m of msgs) {
    // prima si prenota la chiave, cosi' lo stesso avviso non parte due volte
    const { error } = await db.from("telegram_sent").insert({ key: m.key });
    if (error) continue;
    if (await send(m.text)) { failed++; await db.from("telegram_sent").delete().eq("key", m.key); } else sent++;
  }
  return json({ ok: failed === 0, sent, failed });
});
