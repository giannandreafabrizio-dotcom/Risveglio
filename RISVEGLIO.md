# RISVEGLIO — Documento di progetto
Ultimo aggiornamento: 31 dicembre 2026 — versione nel repository: **5.0**
(il guasto GitHub del 6 agosto è rientrato da solo: il deploy della 2.8 è andato a buon fine l'8 agosto. Vedi "Guasto GitHub del 6 agosto 2026 — CHIUSO")

> ⚠ REGOLA CHE VIENE PRIMA DI TUTTE LE ALTRE: **quest'app si usa al 99% dall'iPhone.**
> Ogni scelta di grafica, di comandi e di modifiche future va pensata per il telefono,
> non per il PC. Vedi la sezione "Progettato per iPhone".

> ⚠ NOTA PER CHI LEGGE IL CODICE: da v2.4 `index.html` contiene un'immagine incorporata in base64
> (la faccia della schermata di risveglio, ~90.000 caratteri). È tutto su una riga sola dentro il CSS,
> nella regola `#boot .face`. Da v2.9 ce n'è una **seconda**: l'icona per la schermata Home dell'iPhone,
> in `<link rel="apple-touch-icon">` dentro `<head>`. Non spaventarti e non provare a leggerle: è normale.
> Per questo il file è passato da ~225 KB a ~300 KB.

## Chi sono
Mi chiamo Fabrizio Giannandrea. Non sono un tecnico informatico — spiegami sempre le cose in modo semplice, passo per passo, in italiano, un'azione alla volta con conferma.
Lavoro su turni (vigile del fuoco, sezione B3). Ho già due app fatte con lo stesso metodo: NutriGest e Patrimonio.

## Cos'è Risveglio
App personale di routine in stile anime **Solo Leveling**: completo "quest" giornaliere (sport, cultura, corsi, meditazione), guadagno XP, salgo di livello. Se salto le quest, perdo XP e posso scendere di livello. Ogni 20 livelli (al PRIMO raggiungimento) si sblocca una foto milestone per confrontarmi esteticamente nel tempo. Da v2.4 esiste anche una progressione parallela di **caratteristiche** (STATUS) alimentata dalle attività reali.

- **File principale**: `index.html` (unico file self-contained: HTML + CSS + JS)
- **File di configurazione**: `config.js` — contiene SOLO le chiavi Supabase. Si crea una volta e non si tocca mai più. Quando arriva un `index.html` nuovo, si sostituisce e basta: nessuna chiave da reinserire.
- **Versione**: costante `APP_VERSION` nel codice, mostrata in fondo alla schermata Profilo (serve per verificare che il telefono abbia l'ultima build). Attuale: 3.0
- **GitHub**: `github.com/giannandreafabrizio-dotcom/Risveglio` (attenzione: R maiuscola)
- **URL live**: `https://giannandreafabrizio-dotcom.github.io/Risveglio/`
- **Cartella locale**: `C:\Users\giann\Desktop\Routine`
- **Database**: Supabase, progetto `zxuexfhuxxmsleiqkoaz` (SEPARATO da NutriGest `zrhmspylnlklppvhgplp` — non confonderli!)
- **Autenticazione**: dal 25 dic 2026 (v3.1) email e password con Supabase Auth; RLS attiva su tutte le tabelle, risponde solo all'utente di Fabrizio
- **ID utente fisso**: `00000000-0000-0000-0000-000000000001` (costante `OWNER_ID` nel codice)
- **Dispositivi**: Windows laptop + iPhone 15 Pro Max (installata da Safari → Aggiungi a Home)
- **Connettore Supabase**: dal 6 agosto 2026 Claude è collegato al database tramite il connettore ufficiale Supabase. Può leggere le tabelle e fare diagnosi da solo, senza chiedere copia-incolla di query.

## Sistema di gioco
- XP per livello: `140 + livello × 6` (funzione `xpNeeded`)
- XP per quest in base alla difficoltà (10–50), definiti nella tabella `quests`
- Combo +30 XP se completo TUTTE le giornaliere; completa anche la streak
- Bonus settimanale +40 XP al raggiungimento di 3 allenamenti nella settimana (una tantum)
- Quest speciali a ogni soglia 20/40/60/80: 3 sfide a scelta (definitiva), ricompensa XP al completamento reale (vedi sezione dedicata)
- Penalità −70 XP: automatica da v1.6 + bottone demo nel Profilo per simulare manualmente
- Gradi: E (1) · D (10) · C (20) · B (35) · A (55) · S (80) — funzione `rankForLevel`
- Titoli (v2.4, funzione `titleForLevel`, basata su `max_level_reached`): Risvegliato (1) · Apprendista del Sistema (10) · Lupo Solitario (20) · Cacciatore d'Elite (35) · Signore della Notte (55) · Sovrano delle Ombre (80)
- Il livello sale E scende; `max_level_reached` invece non scende mai ed è ciò che sblocca le foto milestone (1, 20, 40, 60, 80) — così scendere e risalire non ri-attiva la milestone
- **Le caratteristiche NON danno XP**: l'XP resta legato esclusivamente alle quest, così l'economia dei livelli non cambia. (Scelta di progetto di v2.4, ancora aperta a modifiche — vedi "Punti in sospeso".)
- **Da v2.5 il totale XP non è più un numero "tenuto a memoria"**: si ricalcola sempre rigiocando la tabella `xp_events` (vedi sezione dedicata).

## Turnario (motore di calcolo — NON toccare senza verificare)
I turni NON sono salvati nel database: sono CALCOLATI dalla funzione `shiftFor(dateStr)`.
- Ciclo di 4 giorni: Diurno (8–20, giallo) → Notte (20–8, blu) → Smontante → Riposo
- Ogni ciclo avanza la sezione: B1→B2→…→B8→B1 (ciclo completo 32 giorni)
- Ancoraggio verificato: **1 novembre 2026 = B2 diurno** (costanti `ANCHOR`, `ANCHOR_B`)
- La mia sezione è **B3** (`MY_SECTION=3`): quando il ciclo è B3, salto turno → diurno e notte liberi (verde)
- Eccezioni (ferie/richiami/permessi) nella tabella `shift_overrides`, gestite toccando un giorno nel calendario
  (tabella creata il 10 ago 2026: fino a quel giorno mancava e il calendario dava 404 — vedi la sezione dedicata)
- Ferie: 27 giorni/anno, contatore automatico nel calendario

## Database Supabase — tabelle
| Tabella | Uso | Stato |
|---|---|---|
| profiles | livello, XP, max_level, rank, streak, timezone, last_penalty_check, last_weekly_bonus_week (1 riga, OWNER_ID) | ✅ in uso — da v2.5 è solo una **copia** del totale, non la fonte |
| quests | definizioni quest giornaliere (title, subtitle, category, xp_value, frequency, is_active, sort_order) | ✅ in uso, gestibile dall'app (v1.8) |
| quest_logs | 1 riga per quest completata per data (UNIQUE quest_id+data) | ✅ in uso |
| xp_events | registro append-only di ogni variazione XP; reason ammessi dal database: quest, combo, weekly, penalty, special, manual | ✅ in uso — **fonte di verità del totale XP (v2.5)** |
| workout_plans / workout_exercises | schede ed esercizi creati dall'app (v2.7); `sets_n` = quante serie, `reps_txt` = ripetizioni obiettivo | ✅ in uso — svuotate il 6 ago 2026, si riparte da zero |
| workout_logs | un peso **per ogni serie**: `set_no` + `weight`, per esercizio e data (v2.7) | ✅ in uso |
| shift_overrides | eccezioni turnario: `day` (date) + `kind` limitato a ferie / richiamo / libero, UNIQUE `user_id+day` | ✅ in uso — **creata il 10 ago 2026**, provata sull'iPhone lo stesso giorno |
| calendar_events | giorni di allenamento segnati (all_day, senza orario) | ✅ in uso |
| books | libreria libri (title, author, status 'reading'/'finished', finished_date, sort_order, created_at) | ✅ in uso (v1.4) |
| progress_photos | foto milestone (user_id, level, path, created_at; UNIQUE user_id+level) | ✅ in uso (v1.5) |
| special_quests | quest speciali scelte (user_id, threshold, challenge_id, title, description, metric, goal, baseline, xp_reward, status, accepted_at, completed_at; UNIQUE user_id+threshold) | ✅ in uso (v1.9) |
| stat_logs | attività giornaliere per le caratteristiche (user_id, log_date, activity, amount, variant, created_at; UNIQUE user_id+log_date+activity) | ✅ creata e funzionante (v2.4) — **ancora mai usata: 0 righe al 10 ago 2026** |

⚠ **Supabase è sul piano gratuito: NESSUN backup automatico** (pannello: *Last backup — No backups*).
L'unica copia dei dati è il database stesso. Chiedere a Claude un export periodico (vedi regola 20).
Il progetto va inoltre **in pausa dopo ~7 giorni senza attività**: i dati restano, ma l'app non carica finché non si riattiva dal pannello.

## Storage Supabase
- Bucket **`progress-photos`** — PUBBLICO. Foto milestone, path `{OWNER_ID}/lvl-N.jpg`, upload `upsert:true`.
- Policy `risveglio_photos_all` su `storage.objects`: `for all to anon` filtrata per `bucket_id`.
- Nel codice: costante `PHOTO_BUCKET`. Lettura con `getPublicUrl` + `?t=<created_at>` per bustare la cache.

## Struttura di index.html
Un solo file. Ordine interno dello `<script>`:
1. Chiavi Supabase (`SUPABASE_URL`, `SUPABASE_ANON_KEY`)
2. Logica livelli pura (`xpNeeded`, `rankForLevel`, `titleForLevel`, `applyXp`, **`milestoneCrossed`**)
3. Categorie `CAT` + caratteristiche `STAT_DEF` / `ACT` / `GRIPS` + catalogo sfide speciali `CHALLENGES` + `METRIC_LABEL`
4. Motore turnario (`shiftFor`, `SHIFT_COLOR`)
5. Stato globale + caricamento (`load`, **`syncXpFromLedger`**, `loadBooks`, `loadPhotos`, `checkDailyPenalty`, `loadWeeklyTraining`, `checkWeeklyBonus`, `loadSpecial`, `measureMetrics`, `loadStats`, `checkSpecialQuests`, `loadWorkout`, `loadCal`)
6. Audio v2.0 (`initMusic`, `toggleMusic`, `openSpotify`, effetti `tone`/`sfxQuest`/`sfxCombo`/`sfxLevel`/`sfxBad`, `welcomeCheck`, `levelUpModal`)
7. Azioni (**`stateFromLedger`**, `commitXp`, `completeQuest`, `skipDay`, `saveWeight`, `setOverride`, `toggleTraining`, `saveBook`, `finishBook`, `delBook`, `uploadPhoto`, `delPhoto`, `refreshWeekly`, `loadAllQuests`, `saveQuestForm`, `toggleQuestActive`, `moveQuest`, `acceptChallenge`, `offerSpecial`, `saveRegistro`)
8. Viste: `viewHome` `viewWorkout` `viewCalendar` `viewLibrary` `viewProfile` `viewManageQuests` `viewStatus` `viewRegistro`
9. Modali `#special` (scelta sfida, sfida completata, form quest/libro, foto, penalità, menu calendario, benvenuto, level up, caratteristica aumentata) + input file `#photoInput`
10. Schermata di risveglio `#boot` (`bootHide`, `initBoot`) + avvio in fondo

## Libreria (v1.4) · Foto milestone (v1.5) · Penalità automatica (v1.6) · Quest settimanale (v1.7) · Gestisci Quest (v1.8)
- Libreria: tabella `books`, `viewLibrary` con "In lettura"/"Finiti"; libro in lettura collegato alla quest "Leggi 10 pagine" (regex `/pagin|legg/i`).
- Foto milestone: caselle nel Profilo, upload/sostituisci/elimina su bucket `progress-photos`.
- Penalità automatica: `checkDailyPenalty` in `load()`, colonna `last_penalty_check`, −70 XP se ieri zero quest. **Riscritta in v2.9** (recupero di tutti i giorni arretrati + penalità proporzionale): vedi la sezione dedicata.
- Quest settimanale: barra verde in Home, `weekTrained` = giorni distinti allenamento (calendario ∪ pesi), bonus +40 XP a 3, colonna `last_weekly_bonus_week`, `refreshWeekly()`.
- Gestisci Quest: Profilo → "⚙ Gestisci Quest" (`tab='manage'`, `viewManageQuests`), aggiungi/modifica/attiva-disattiva/riordina, riusa tabella `quests`.

## Quest speciali (v1.9, 18 lug 2026)
- Tabella `special_quests`. Una riga per soglia scelta.
- **Catalogo `CHALLENGES` nel codice**: soglie 20/40/60/80, ognuna con 3 opzioni (facile/media/difficile) a XP crescente.
- **Metriche cumulative** misurate da `measureMetrics()` (aggiorna il globale `metricNow`): `quests_total`, `perfect_days`, `trainings`, `books`, `active_days`.
- **Scelta definitiva**: `offerSpecial(threshold)` → `specialChoiceModal`; `acceptChallenge` cattura `baseline` e imposta `goal = baseline + target`.
- **Completamento automatico**: `checkSpecialQuests()` gira in `load()` e dopo `completeQuest`, `finishBook`, `refreshWeekly`.
- **Profilo**: `specialSection()` mostra DISPONIBILE / IN CORSO (barra) / COMPLETATA ✓.
- Da v2.4 `measureMetrics()` viene chiamata SEMPRE in `load()` (serve anche alle caratteristiche), non solo quando c'è una sfida attiva.

## Personalizzazione "Sistema" · Musica (v2.0–v2.2, 19 lug 2026)
- **Nessuna nuova tabella database**: tutto lato codice/browser (`localStorage`).
- **Effetti visivi** (CSS): scanline (`body::after`), raggio di scansione (`body::before`), sheen sulla barra XP (`.bar>i::after`), testo LEVEL UP pulsante (`.lvltxt`). Disattivati con `prefers-reduced-motion`.
- **Effetti sonori originali** (Web Audio, nessun file esterno): `sfxQuest`, `sfxCombo`, `sfxLevel`, `sfxBad`.
- **Musica di sottofondo facoltativa**: file `musica.mp3` nella cartella, bottone ♪/🔊 in Home, preferenza in `localStorage` (`rv_music`).
- **Colonna sonora via Spotify**: bottone ♫ verde (`openSpotify`, costante `SPOTIFY_PLAYLIST_ID`). Le musiche originali di Solo Leveling restano fuori dal repository per copyright.
- **Popup benvenuto** una volta al giorno (`rv_welcome`) e **popup LEVEL UP**.

## Fix layout iPhone (v2.3, 21 lug 2026)
- `padding-top` di `#app` usa `calc(24px + env(safe-area-inset-top))`: l'orologio/barra di stato non copre più "SYSTEM · RISVEGLIO".

## Risveglio del Sistema · STATUS · Registro (v2.4, 3 ago 2026)

### 1. Schermata di apertura "IL SISTEMA SI RISVEGLIA"
- Overlay `#boot` a tutto schermo mostrato a OGNI apertura dell'app, prima della schermata Quest.
- Immagine: la faccia del Monarca fornita dall'utente, **incorporata in base64 nel CSS** (regola `#boot .face`, ~90 KB). Nessun file esterno da caricare su GitHub: l'app resta `index.html` + `config.js`.
- Effetti: zoom lento (`bootzoom`), flash iniziale, scanline, raggio di scansione, vignettatura, scritte "⚠ SISTEMA · CONNESSIONE IN CORSO" e "IL SISTEMA SI RISVEGLIA".
- Si chiude **al tocco** o **dopo 3,6 secondi** (`bootHide`). Viene chiusa anche in caso di errore di avvio o config mancante, per non lasciare l'app bloccata dietro l'immagine.
- Il popup di benvenuto giornaliero resta sotto e compare quando l'overlay sparisce (z-index: `#boot` 100, `#special` 60).
- Per cambiare l'immagine in futuro: sostituire la stringa base64 dentro `url(data:image/jpeg;base64,...)` nella regola `#boot .face`.

### 2. STATUS — le caratteristiche
- Si apre **toccando il pannello Livello/Grado in Home** (o il pannello viola in cima al Profilo) → `tab='status'`, funzione `viewStatus()`.
- Sette caratteristiche (`STAT_DEF`): **FORZA · AGILITÀ · VELOCITÀ · VITALITÀ · INTELLIGENZA · PERCEZIONE · SPIRITO**.
  (SPIRITO è il nome scelto per la meditazione, tra le alternative Sensibilità / Anima / Mente.)
- Ogni caratteristica parte da `STAT_BASE = 10` e sale di +1 ogni `STAT_STEP = 25` punti. Barra di avanzamento verso il punto successivo su ogni scheda.
- Pannello superiore in stile Solo Leveling: livello grande, **CLASSE** (Nessuna sotto il livello 20, poi Cacciatore), **TITOLO** (`titleForLevel`), barre **HP** (`100 + VIT×80 + FOR×10`), **MP** (`50 + INT×10 + SPI×15`) e **FATICA** (percentuale di quest di oggi ancora da fare: 0 = riposato).
- Collegamento attività → caratteristica (oggetto `ACT`, campo `pts` = punti per unità):

| Caratteristica | Attività | Punti |
|---|---|---|
| FORZA | allenamenti in palestra (**automatico**: giorni distinti da `workout_logs` ∪ `calendar_events`) | 10 a sessione |
| AGILITÀ | push-up · squat · trazioni · verticali al muro (HSPU) | 0,2 · 0,15 · 1 · 2 a ripetizione |
| VELOCITÀ | corsa | 4 al km |
| VITALITÀ | passi giornalieri | 0,0025 a passo (2,5 ogni 1000) |
| INTELLIGENZA | libri finiti (**automatico** da `books`) + pagine lette | 30 a libro · 0,1 a pagina |
| PERCEZIONE | lezioni Duolingo + portoghese | 3 a lezione |
| SPIRITO | meditazione | 0,3 al minuto |

- Funzioni: `loadStats()` (carica `stat_logs`, riempie `statRows`, `statTotals`, `regToday`), `statPoints()`, `statValues()`.
- Le attività con `auto:true` in `ACT` (`palestra`, `libri`) NON si registrano a mano: si contano da `metricNow.trainings` e `metricNow.books`.
- Da v5.0 la quest "Sessione allenamento" conta anche per FORZA e barra settimanale.

### 3. REGISTRO — inserimento della giornata
- Si apre dallo STATUS con "✎ REGISTRA LA GIORNATA" → `tab='reg'`, funzione `viewRegistro()`.
- Una riga per attività, raggruppate per caratteristica: campo numerico + bottoni **−** e **+** con passo diverso per attività (`step`: 1, 10 o 1000).
- Si scrive il **totale della giornata**: il salvataggio fa `upsert` su `stat_logs` con chiave `user_id + log_date + activity`, quindi sostituisce il valore di oggi e non tocca i giorni passati.
- Il salvataggio (`saveRegistro`) scrive solo le righe effettivamente cambiate, poi ricarica le statistiche e, se una caratteristica è salita, apre il popup **CARATTERISTICA AUMENTATA** (`statUpModal`) con suono `sfxCombo`.
- **Trazioni a rotazione automatica**: costante `GRIPS = ['Pull-up · presa prona', 'Chin-up · presa supina', 'Trazioni · presa neutra']`. `gripIndex()` conta i giorni passati in cui sono state registrate trazioni e ruota; `gripToday()` mostra l'impugnatura del giorno e la salva nella colonna `variant`. Se oggi le trazioni sono già state registrate, l'impugnatura resta quella salvata.
- **Verticali al muro** = *Strict Handstand Push-Up*, voce separata dai push-up (piegamenti sulle braccia normali).
- Se la tabella `stat_logs` non esiste ancora o non è leggibile, STATUS e REGISTRO mostrano un avviso giallo invece di rompersi (`statsLoaded=false`).
- ⚠ **Percorso poco evidente**: Home → riquadro Livello/Grado → STATUS → "✎ REGISTRA LA GIORNATA" → compilare → **"SALVA LA GIORNATA"** in fondo. Senza quell'ultimo bottone non parte niente. Al 6 ago 2026 Fabrizio non l'aveva ancora trovato e `stat_logs` era vuota.

## XP a prova di errore (v2.5, 6 ago 2026)

### Cosa era successo
Il 5 agosto 2026 Fabrizio completa 4 quest su 6 (Duolingo +20, Lezione portoghese +25, Sessione allenamento +50, Meditazione +10: 105 XP in totale). Le righe in `quest_logs` e tutti e quattro i movimenti in `xp_events` risultano salvati correttamente, ma il giorno dopo il profilo mostra **35 XP invece di 120**: 85 XP persi.

### La causa
`commitXp` calcolava il nuovo totale partendo dalla **copia in memoria** del profilo (`profile.current_xp`) e scriveva in `profiles` un valore **assoluto**. Se quella copia era vecchia — app iPhone ripresa dal background senza ricaricare, pagina rimasta aperta sul portatile, risposta in cache — il salvataggio sovrascriveva il totale buono con uno calcolato su una base superata. Le quest restavano registrate, gli XP no. Nessun messaggio d'errore, perché l'esito dell'`update` non veniva controllato.

### La soluzione
Il registro `xp_events` è append-only e non si era mai sbagliato: da v2.5 è **l'unica fonte di verità**.
- **`stateFromLedger()`** rilegge tutti gli `xp_events` in ordine di `created_at` e rigioca `applyXp` dal primo all'ultimo, ottenendo livello, XP, livello massimo e grado reali.
- **`syncXpFromLedger()`** viene chiamata in `load()` subito dopo aver letto il profilo: se il valore salvato non coincide, lo corregge nel database. Effetto collaterale voluto: **eventuali danni passati si riparano da soli alla prima apertura** (il 6 ago 2026 il profilo è tornato da 35 a 120 XP da solo).
- **`commitXp()`** ora inserisce prima l'evento nel registro, poi ricalcola il totale dal registro e scrive quello. Il valore in memoria non viene più usato per fare il conto.
- **`milestoneCrossed(prevMax,newMax)`**: nuova funzione per capire se si è superata una soglia da 20, dato che il confronto non passa più da `applyXp` su un singolo delta.
- Se la rete non risponde, `stateFromLedger()` torna `null` e `commitXp` usa il vecchio comportamento come rete di sicurezza: l'app non si blocca e il conto verrà comunque risistemato alla prossima apertura.
- `max_level_reached` non scende mai: si prende sempre il massimo tra il valore ricalcolato e quello già salvato, così le foto milestone non si ri-bloccano.

### Conseguenza pratica
**Per correggere gli XP a mano non si modifica più `profiles`**: qualunque valore scritto lì verrebbe sovrascritto al primo avvio. Si aggiunge invece una riga in `xp_events`:
```sql
insert into xp_events (user_id, delta, reason)
values ('00000000-0000-0000-0000-000000000001', 50, 'manual');
```

## Aggiornamento automatico (v2.6, 6 ago 2026)
- Safari conserva in memoria la copia scaricata dell'app: senza controllo, il telefono mostra la versione vecchia finché non si toglie e rimette l'icona dalla schermata Home.
- File **`versione.txt`** nella cartella: contiene solo il numero dell'ultima versione pubblicata. È l'unica eccezione alla regola "un solo file": non è codice, è un segnalibro.
- `checkUpdate()` gira all'avvio, rilegge `versione.txt` saltando la cache (`?t=` + orario) e se non coincide con `APP_VERSION` ricarica l'app con `location.replace(pathname + '?v=numero')`. Indirizzo nuovo = Safari costretto a riscaricare.
- Protezione anti-ciclo con `sessionStorage` (`rv_upd`). In locale (`file://`) la lettura fallisce e viene ignorata.
- **`pubblica.bat`**: doppio clic e fa tutto — legge `APP_VERSION` da index.html, riscrive `versione.txt`, poi `git add -A`, `commit`, `push`. Niente più Prompt dei comandi.
- **`.nojekyll`**: file vuoto che dice a GitHub Pages di non rielaborare il sito con Jekyll.

## Schede allenamento riscritte (v2.7, 6 ago 2026)
Le schede erano tre, fisse, scritte a mano nel database il primo giorno. Ora si gestiscono dall'app e i carichi si registrano **serie per serie**.

- **Modello scelto** (ispirato a Strong / Hevy, semplificato): lista delle proprie schede → dentro la scheda gli esercizi → per ogni esercizio una riga per serie con il peso.
- **Le ripetizioni si impostano una volta sola**, quando si crea l'esercizio (`4` serie × `8` ripetizioni), e restano l'obiettivo scritto nella scheda. In palestra si scrive **solo il peso**, una casella per serie.
- **Ogni casella arriva già riempita con il carico della volta precedente**, e a destra c'è il promemoria in grigio. È il cuore della funzione: si decide se caricare o scaricare senza cercare niente.
- **Un esercizio aperto alla volta**: gli altri restano righe chiuse che mostrano comunque i carichi dell'ultima volta. Con 6 esercizi × 4 serie, tutti aperti farebbero 24 caselle in una pagina infinita.
- Esercizio salvato = riga verde con la spunta.
- **Storico per esercizio** toccando il nome: sessioni precedenti, carico più alto, volume (peso totale spostato) e differenza rispetto alla volta prima.
- Modifica separata dall'uso (bottone in fondo): in palestra non si deve poter cancellare niente per sbaglio.
- Colonne aggiunte: `workout_logs.set_no`, `workout_exercises.sets_n` e `reps_txt`. **Nessuna tabella nuova.**
- Funzioni: `loadWorkout`, `saveExerciseLogs`, `planForm`/`savePlanForm`/`delPlan`, `exForm`/`saveExForm`/`delExercise`/`moveExercise`, viste `viewPlanList` `viewPlanUse` `viewPlanEdit` `viewExHistory`.
- L'oggetto `draft` tiene in memoria i pesi digitati, così ridisegnare la schermata non cancella quello che si sta scrivendo.
- Le tre schede vecchie (A-Spinta, B-Tirata, C-Gambe), 10 esercizi e l'unico carico registrato del 18 luglio sono stati eliminati su richiesta: si riparte da zero.

## Progettato per iPhone (regola trasversale, 6 ago 2026)
**Risveglio si usa al 99% dall'iPhone**, spesso in palestra, in piedi, con una mano sola e le mani sudate. Il PC serve solo a scrivere il codice. Ogni scelta futura va valutata così: *funziona con il pollice, su uno schermo da 6 pollici, mentre sono in mezzo a una serie?*

Principi da rispettare sempre:
1. **Gesti prima dei bottoni.** Per eliminare si usa lo **scorrimento laterale** (swipe) sulla riga, come fa iOS in Mail e Promemoria — non un bottone ✕ piccolo in mezzo agli altri.
2. **Bersagli grandi.** Ogni cosa toccabile deve essere almeno 44×44 punti (regola Apple). I bottoni da 26px con le frecce ▲▼ sono sotto la soglia.
3. **Niente zoom involontario.** Un campo di testo con carattere sotto i 16px fa ingrandire la pagina da solo quando lo tocchi, su iOS. Tutti gli `input` devono stare a 16px.
4. **Zona del pollice.** Le azioni frequenti stanno in basso; quelle rare e pericolose in alto o dietro una conferma.
5. **Niente finestre di sistema.** Il `confirm()` del browser su iPhone appare come avviso di Safari e rompe l'atmosfera: le conferme vanno fatte con un pannello dell'app.
6. **Pannelli che salgono dal basso** (bottom sheet) invece di finestrelle centrate: è il modo in cui iOS presenta le scelte, e restano raggiungibili col pollice.
7. **Niente stati "al passaggio del mouse"**: sul telefono non esistono.
8. **Rispettare le zone sicure** (`env(safe-area-inset-*)`): notch in alto, barra gesti in basso.
9. **Tastiera giusta**: `inputmode="decimal"` per i pesi, `numeric` per i contatori.
10. **Il PC è solo per sviluppare.** Se una cosa è comoda sul portatile ma scomoda sul telefono, vince il telefono.

## Revisione iPhone (v2.8, 6 ago 2026)
Prima applicazione pratica della regola dell'iPhone. Nessuna modifica al database.

### Eliminare scorrendo, con ANNULLA
- Riga avvolta in `.sw` (`swipeRow(kind,id,html)`): sotto c'è il pannello rosso ELIMINA, sopra il contenuto che scorre.
- Gesto gestito con i **pointer events** delegati su `#screen` (funzionano sia col dito che col mouse, così si prova anche dal PC). `touch-action:pan-y` sulla riga lascia libero lo scorrimento verticale.
- `justSwiped` impedisce che il rilascio del dito venga interpretato come un tocco sulla riga.
- **Niente finestra "sei sicuro?"**: l'elemento sparisce subito dalla schermata, compare la barra `#undo` con ANNULLA per 5 secondi, e solo allo scadere parte la cancellazione vera (`flushDelete`). Così ANNULLA non deve ricreare niente nel database.
- L'eliminazione diventa definitiva anche cambiando pagina, chiudendo l'app o mettendola in background (`visibilitychange`, `pagehide`).
- Attivo su: **esercizi**, **schede**, **libri**. Non sulle quest (lì la cosa giusta è "disattiva", che esiste già e non rompe lo storico).
- I bottoni "elimina" in fondo alle schermate ora chiamano lo stesso meccanismo.

### Conferme e pannelli
- `askConfirm(titolo,testo,etichetta)` restituisce una Promise e disegna un pannello dell'app. Ha sostituito tutti i `confirm()` di Safari (foto milestone e scelta della sfida speciale).
- `#special` non è più una finestrella centrata: **sale dal basso** (`place-items:end center`, animazione `translateY`, maniglia grigia in cima, `padding-bottom:env(safe-area-inset-bottom)`).

### Correzioni invisibili ma quotidiane
- `input,select,textarea{font-size:16px!important}` — sotto i 16px iOS ingrandisce la pagina da solo quando tocchi un campo. L'`!important` serve perché molti input hanno lo stile scritto nel tag.
- `touch-action:manipulation` su tutto: niente zoom col doppio tocco.
- `button{min-height:44px; -webkit-touch-callout:none; user-select:none}` — bersagli secondo la regola Apple, e niente menù "Copia" tenendo premuto.
- Tutti i caratteri sotto gli 11px portati a 11px, e `--dim` schiarito da `#7C8AAE` a `#93A2C4`: in palestra con la luce forte le scritte piccole grigie sparivano.
- Frecce di riordino da 26 a 44 pixel.
- **Schermo tenuto acceso** mentre una scheda è aperta (`keepAwake`, Screen Wake Lock API, con ripristino al rientro nell'app).

### Cosa NON si può fare su iPhone (verificato)
- **La vibrazione non esiste** nelle web app su iOS: `navigator.vibrate` non è supportato da Safari. Era tra le proposte, va tolta dalle idee.

## Penalità che recuperano i giorni saltati · icona iPhone (v2.9, 10 ago 2026)

### Come funzionava prima (e perché non andava)
`checkDailyPenalty` guardava **solo il giorno precedente**, e solo se la giornata era completamente vuota.
Due buchi:
- **Non aprire l'app equivaleva a non essere puniti.** Fabrizio è rimasto fermo dal 6 al 10 agosto: tre giorni vuoti, ma il controllo ne avrebbe visto uno solo.
- **Una quest su sei bastava a evitare tutto.** La penalità scattava solo a zero quest completate.

### Come funziona adesso
- Il controllo parte da `last_penalty_check` e arriva **fino a ieri**, un giorno alla volta. Ogni giornata scoperta viene valutata e produce **una riga distinta** in `xp_events` (reason `penalty_auto`), con la sua data.
- **Penalità proporzionale**: `round(SKIP_PENALTY * quest_mancate / quest_attive)`. Con 6 quest attive → 0/6 = −70, 2/6 = −47, 4/6 = −23, 6/6 = nessuna penalità.
- **Tetto di 30 giorni** (`PENALTY_MAX_DAYS`): dopo una lunga assenza non arrivano novanta penalità in faccia.
- Il segnaposto `last_penalty_check` **avanza giorno per giorno dentro il ciclo**: se la connessione cade a metà, i giorni già pagati non vengono ripresentati alla riapertura. Niente doppie penalità.
- La streak si azzera solo se almeno una giornata era **completamente** vuota.
- Il popup non mostra più una riga sola: elenca le giornate (`07/08 · 0/6 → −70`) con il totale in fondo.

### Icona della schermata Home
`<link rel="apple-touch-icon" sizes="180x180" href="data:image/png;base64,…">` in `<head>`: la faccia del Monarca, ritagliata quadrata e ridotta a 180×180.
**iOS legge l'icona una sola volta, quando si preme "Aggiungi a Home".** Non la ricontrolla mai più, nemmeno dopo un aggiornamento automatico: per cambiarla bisogna rimuovere l'icona dalla Home e riaggiungerla da Safari.
⚠ L'immagine è materiale protetto di Solo Leveling e il repository è **pubblico**. Stessa questione delle musiche (tenute fuori dal repo). Se si vuole essere coerenti, il repository va reso privato: GitHub Pages continua a funzionare.

### `shift_overrides`: la tabella che non c'era (10 ago 2026)
Il calendario interrogava `shift_overrides` a ogni apertura e riceveva **404**: la tabella non era mai stata creata, pur essendo citata in questo documento fin dall'inizio come "in uso". Le eccezioni ai turni — ferie, richiami, permessi — non hanno quindi mai funzionato, e il contatore ferie è sempre rimasto a zero. Il difetto è emerso leggendo i log dell'API di Supabase, non dall'app: **il codice ignora l'errore e prosegue in silenzio**, quindi dall'iPhone non si vedeva nulla di rotto.

Struttura creata:
- `id` uuid, `user_id` uuid, `day` **date**, `kind` **text con vincolo** (`ferie` / `richiamo` / `libero`), `created_at`
- **UNIQUE (user_id, day)** — indispensabile: `setOverride` scrive con `upsert(..., {onConflict:'user_id,day'})` e senza quel vincolo fallirebbe comunque
- RLS disattivata, `grant all` a `anon`, `notify pgrst, 'reload schema'` (regola 11)
- `auto` non è un valore salvato: significa "nessuna eccezione" e nel codice corrisponde a una `delete`

Provata subito con scrittura, riscrittura sullo stesso giorno (per verificare che l'upsert sostituisca invece di duplicare) e cancellazione; poi confermata da Fabrizio sull'iPhone. **Nessuna modifica a `index.html`**: il codice cercava già questa tabella, mancava solo lei.

**Lezione**: questo documento elencava `shift_overrides` come "✅ in uso" senza che esistesse. Quando si dichiara una tabella in uso, va verificata contro il database, non contro il codice.

### L'anomalia del 10 agosto (non spiegata, ma neutralizzata)
Alle 02:31 del 10 agosto, aprendo ancora la **v2.8**, `last_penalty_check` è passato da `2026-08-07` a `2026-08-10` **senza che venisse scritta alcuna riga in `xp_events`**: nessuna penalità applicata, XP fermi a 140. Il segnaposto è avanzato a vuoto, "consumando" 7-8-9 agosto senza valutarli.
La causa non è stata individuata: i log dell'API coprono solo poche decine di minuti e quel momento era già fuori portata. Resta agli atti come comportamento osservato della v2.8.
Su decisione di Fabrizio i tre giorni arretrati sono stati **condonati**: `last_penalty_check` riportato a `2026-08-10`, profilo lasciato a 140 XP, livello 1. Il sistema nuovo parte pulito dal 10 agosto.
**Se un giorno ricapitasse** (segnaposto avanzato senza righe di penalità), il rimedio è una riga SQL: riportare `last_penalty_check` alla data da cui si vuole ricontrollare e riaprire l'app — con la v2.9 il recupero fa il resto da solo.

## Correzioni nascoste · Inizio del percorso · Carichi abituali (v3.0, 25 dic 2026)

### Quattro errori che l'app non segnalava
- **Penalità automatiche e bonus settimanale non venivano mai salvati**: il codice scriveva `penalty_auto` e `weekly_bonus`, motivi che il tipo `xp_reason` del database non conosce. Ora usa `penalty` e `weekly`. È quasi certamente la causa dell'anomalia del 10 agosto.
- **Foto milestone**: le vecchie colonne `milestone_level` e `storage_path` erano obbligatorie e bloccavano il salvataggio. Ora sono facoltative; la foto Lv.1 caricata il 5 agosto è stata ricollegata.
- **Nuova quest dall'app**: mancava `user_id`.
- `commitXp` ora controlla l'esito: se gli XP non si salvano compare un avviso, la quest torna da fare e la penalità viene ritentata alla prossima apertura.

### Inizio del percorso
- Colonna `profiles.start_date`. Finché è vuota le penalità sono ferme e in Home c'è il bottone **INIZIA OGGI** (`startPath`).
- Le penalità restano **piene** (−70 XP per giornata vuota): Fabrizio non vuole ammorbidirle.

### Quest e schede
- Categoria nuova `cura` (Cura di sé): Pulizia viso +10, Non fumare +25.
- 11 schede caricate dai file di Fabrizio ("3 giorni", "Ipertrofia", "4 giorni") e 6 schede "I miei pesi" con i suoi esercizi abituali.
- Colonna `workout_exercises.start_kg` (una cifra per serie): carico abituale, proposto nelle caselle finché non esiste una sessione vera. Non conta come allenamento.
- `workout_plans.notes` ora si vede sotto la scheda (riscaldamento, circuiti, prossimi aumenti).
- Peso **0 = corpo libero**, prima non si poteva salvare.

### Icona anche sul Mac (v3.0.1)
L'icona non è più in base64: ora sono file veri (`icona.png`, `icona-512.png`) richiamati da `<head>` e da `manifest.webmanifest`. Il Mac non mostrava quella incorporata e usava la lettera R. Sul Mac, come sull'iPhone, per vederla bisogna togliere l'app dal Dock e riaggiungerla.

### Login e protezione dei dati (v3.1)
- Schermata di accesso (`showLogin`), sessione ricordata sul dispositivo, tasto "Esci da questo dispositivo" nel Profilo (`logout`).
- `OWNER_ID` resta l'identificativo dei dati; le regole `solo_fabrizio` controllano invece l'utente che ha fatto l'accesso (`auth.uid()`).
- Archivio foto privato: le foto si aprono con indirizzi temporanei (`createSignedUrl`).
- **Nuove tabelle, sostituisce la regola 11**: RLS **attiva**, `grant all ... to authenticated` e una policy `solo_fabrizio` uguale a quella delle altre tabelle. Non disattivare mai RLS.
- Password dimenticata: si cambia dal pannello Supabase, Authentication → Users.

### Agenda (v3.2)
- La scheda Calendario è diventata **Agenda**: vista Giorno (settimana con turni), vista Mese, "Scrivi un appuntamento". Ferie, richiami e allenamento segnato sono in "Opzioni giorno".
- Tabella `appointments`: `day` + `at_time` locali, `kind` lavoro/personale/allenamento, `remind` none/1h/1d (avvisi su Telegram, v3.5), `source` + `external_id` per le visite di NutriGest o altri programmi (sola lettura nell'app).
- Gli appuntamenti di tipo Allenamento sono un programma: **non** contano per FORZA né per la barra settimanale. Contano solo `calendar_events` e `workout_logs`.
- `parseAppt` capisce la frase libera; `shiftClash` avvisa se si è di turno e `freeDaysNear` propone i giorni liberi vicini.
- In Home, sotto il turno di oggi, compaiono gli appuntamenti del giorno.

### Allenamento serie per serie (v3.3, ispirato al funzionamento di Hevy)
- Ogni serie ha peso, ripetizioni e spunta. La spunta salva subito (`toggleSet`), avvia il recupero (`startRest`) e a esercizio finito apre il successivo. Togliere la spunta cancella la serie.
- `workout_logs.reps` ora viene usato; vincolo di una riga per esercizio, giorno e serie. `workout_exercises.rest_s` = recupero in secondi (predefinito 90).
- Record: peso più alto o massimale stimato (Epley, fino a 12 ripetizioni) rispetto allo storico dello stesso esercizio nella stessa scheda; la prima volta non conta.
- "Fine allenamento" mostra minuti, serie, kg spostati e record.
- Allenamenti di gennaio 2027 già in agenda: 4 a settimana dal 6 al 31.

### Super serie, riscaldamento, grafici (v3.4)
- Super serie: `workout_exercises.ss_prev` = legato all'esercizio sopra (`groupOf`). Il gruppo si apre insieme e il recupero parte solo a giro finito.
- Riscaldamento: serie con `set_no` negativo in `workout_logs` (fino a 3, proposte al 50, 70 e 85%). Non contano per serie, kg spostati, record e storico (`work` / `warm`).
- Storico unico (`histOf`): stesso nome = stesso esercizio anche in schede diverse. Per questo le spinte per le spalle si chiamano "Spinte manubri spalle".
- Grafico nello Storico: carico, kg spostati, ripetizioni (ultimi 24 allenamenti).
- **Nike Run Club**: nessun collegamento diretto. Strada scelta: NRC → Salute dell'iPhone → Comando rapido → Risveglio (da costruire).

### Avvisi Telegram (v3.5)
- Funzione Supabase `telegram` (codice in `supabase/functions/telegram`), chiamata ogni 5 minuti da `pg_cron` (`risveglio-telegram`) con una chiave nel Vault. Legge l'agenda e invia; `telegram_sent` evita i doppioni.
- Segreti da inserire SOLO nel pannello Supabase, mai nel repository o in chat: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. Finche' mancano, la funzione resta in attesa.
- Il giorno prima = alle 18. Un'ora prima = 60 minuti, o alle 8 se l'appuntamento non ha orario.
- Promemoria mensile dal 25 alle 10, e di nuovo negli ultimi due giorni, solo se il mese dopo non ha allenamenti in agenda.
- Prova: Profilo, "Prova Telegram". Il turnario e' ricopiato in `logic.ts`: se cambia nell'app, cambiarlo anche li'.

### Riepiloghi Telegram (v3.6)
- Attivo e provato da Fabrizio il 25 dicembre 2026, nella chat del bot di Patrimonio.
- Ogni mattina alle 7: appuntamenti di oggi (non gli allenamenti), solo se ce ne sono.
- Ogni sera alle 20:30: turno, appuntamenti e allenamento di domani.
- Ogni sera alle 19: quest non ancora fatte e XP a rischio. Solo dopo INIZIA OGGI, solo se ne manca almeno una.
- Domenica alle 18: allenamenti, kg, km, quest, XP, record, agenda della settimana dopo.
- Nei giorni di turno arrivano come sempre (scelta di Fabrizio).
- Gli appuntamenti nuovi con un orario hanno l'avviso un'ora prima gia' acceso, si puo' togliere.
- Testi e orari in `riepiloghi.ts`; dati da `telegram_day(date)` e `telegram_week(date)`, riservate a service_role. `SKIP_PENALTY` e' ricopiato li'.

### Turni e appuntamenti (v3.7)
- Viaggio casa-caserma: un'ora e mezza ad andare e a tornare (detto da Fabrizio).
- Diurno 8-20: fuori casa 6:30-21:30, mai appuntamenti nutrizionali, a nessuna ora.
- Notte 20-8: di giorno puo' avere visite, deve partire alle 18:30; il mattino dopo e' a casa alle 9:30.
- Giorni senza turno: puo' lavorare come nutrizionista.
- `shiftClash(ds,t,tipo)` e `freeDaysNear` applicano queste regole; il giorno della notte e' proposto tra le alternative.

### Durata delle visite (v3.8)
- Controllo 30 minuti, prima visita un'ora. Visite a Matera, a 10 minuti da casa, una dopo l'altra senza pausa.
- Colonna `appointments.minutes` (null = calcolata dal titolo, 0 = nessuna). Funzioni `autoDur`, `durOf`, `overlapOf`, `nextFree`, `kindOf`.
- Giorno della notte: ultima visita finita entro le 18:00. Mattina dopo la notte: visite dalle 10:00.
- Se due appuntamenti si accavallano, avviso e bottone "Sposta alle ...".

### Allenamento di mattina e calendario NutriGest (v3.9)
- Fabrizio preferisce allenarsi di mattina: se mette un impegno prima delle 13 in un giorno con un allenamento senza orario, l'agenda avvisa.
- Su Telegram i pazienti restano con nome e cognome (scelta di Fabrizio).
- NutriGest, controllato in sola lettura il 26 dicembre 2026: tabella `eventi`, un `data` jsonb con `data`, `ora`, `tipo` (visita, controllo), `pazNome`. Nessun evento futuro e quasi tutti senza ora: le visite nascono dalla scheda paziente a cose fatte.
- Collegamento da fare solo dopo che Fabrizio sceglie dove segnare le visite future. Mai scrivere in NutriGest senza il suo si': l'app riscrive tutti gli eventi a ogni salvataggio.
- NutriGest 2.0 e' all'inizio e non ha ancora il calendario.

### Widget iPhone (v4.0)
- Si fa con l'app gratuita Scriptable. Profilo, "Widget iPhone", crea e copia il testo (`widget.js` con la chiave dentro).
- La chiave nasce sul telefono; in `widget_key` c'e' solo l'impronta sha256. Crearne una nuova annulla la vecchia. Mai scriverla nel repository o in chat.
- Funzione Supabase `widget`, sola lettura. Misure: piccolo, medio, grande, schermata di blocco (li' le visite sono solo "Lavoro", senza nomi).

### Agenda e NutriGest (deciso da Fabrizio il 26 dicembre 2026)
- Agenda principale: Risveglio. NutriGest resta separato, niente collegamento automatico.
- Ogni tanto si riportano gli appuntamenti in NutriGest, soprattutto per la parte economica: controllo 30 euro, prima visita 70 euro.
- Promemoria Telegram (`sincro.ts`): il primo del mese alle 10, la prima volta il 2 gennaio 2027. Conta controlli e prime visite del mese finito e il totale previsto. Si sincronizzano NutriGest e Patrimonio, in chat con Claude.
- Gli eventi passati non interessano. Prima di scrivere in NutriGest: elenco mostrato a Fabrizio e suo si'.

### Annullati, rimandati e messaggio mensile (v4.1)
- `appointments.status`: `previsto` o `annullato`. L'annullato resta barrato in agenda, senza avvisi, widget e conteggi. Rimandato = stessa riga con il giorno nuovo. Elimina = cancella la riga.
- Chi legge gli appuntamenti deve filtrare `status='previsto'` (l'app con `apOfDay`).
- Il messaggio mensile elenca nome, cognome e giorno di controlli e prime visite, e a parte le annullate.
- Fabrizio registra ogni giorno le entrate in Patrimonio appena paga o riceve un pagamento: Patrimonio e' la fonte degli incassi. Risveglio non ci scrive.
- Widget: misura piu' grande con prossimi impegni e quest su due colonne.

### Visite dei pazienti (v4.2, 26 dicembre 2026)
- In "Nuovo appuntamento" due pulsanti, `Controllo` e `Prima visita`, poi "Nome e cognome" con i nomi gia' usati. Il titolo resta "Controllo Nome Cognome", tipo Lavoro, durata 30 o 60 minuti.
- Nomi completi, scritti come in Patrimonio.
- Messaggio mensile: gli euro restano. Nuova lista "Da controllare" (impegni di tipo Lavoro senza "controllo" o "prima visita", non contati).
- In Patrimonio, Entrate -> "Controllo visite": si incolla il messaggio e si confrontano i nomi con gli incassi. Il testo del messaggio e' letto da li': se cambia il formato in `sincro.ts`, va aggiornato anche `vcLeggi()` in Patrimonio.

### Prossimi lavori, in ordine
1. ~~Login e protezione dei dati~~ ✅ (v3.1)
2. ~~Agenda appuntamenti~~ ✅ (v3.2)
3. Programma mensile: 2 forza (alta, bassa), 1 corsa (fondo e ripetute a settimane alterne), 1 skill calisthenics, nei giorni senza turno.
4. ~~Telegram: promemoria mensile, avvisi degli appuntamenti, riepiloghi~~ ✅ (v3.6)
5. Visite di NutriGest nell'agenda.

## Guasto GitHub del 6 agosto 2026 — CHIUSO

**Non è un problema del progetto.** GitHub ha dichiarato ufficialmente sulla propria pagina di stato:
- **Actions — Major Outage** (agg. 18:46): *"Workflow runs are still failing, and jobs may remain queued for an extended period before starting or may time out."*
- **Pages — Major Outage** (agg. 15:53)

Sintomi osservati, identici su **entrambi** i repository di Fabrizio (Risveglio e NutriGest — è stata questa la prova decisiva):
- fase `build` regolarmente riuscita in 25 secondi, fase `deploy` fallita dopo 10–30 minuti con *"Timeout reached, aborting!"*
- oppure run che restano `Queued` per ore senza mai partire (il #16 di Risveglio è rimasto in coda oltre 6 ore)
- le pubblicazioni di Pages avvengono una alla volta: un run incastrato blocca tutti quelli successivi

Cosa NON fare durante un guasto del genere: annullare e rilanciare a ripetizione (si allunga solo la coda), e soprattutto **non toccare Settings → Pages**: con i server in avaria non risolve nulla e si rischia di rovinare un'impostazione che funzionava.

Cosa fare: aspettare. Il run in coda parte da solo quando il servizio si riprende; al massimo serve una pubblicazione in più.

**Com'è finita** (verificato il 10 ago 2026): esattamente così. Nessun intervento è servito. Il deploy della **2.8 è andato a buon fine l'8 agosto**, due giorni dopo il commit, mentre nessuno guardava. Nella pagina Deployments si legge la sequenza: run #14 e #15 (v2.5) falliti, #16 (v2.6) fallito, **#18 (v2.8) riuscito e Active**. Lezione confermata: durante un guasto dichiarato di GitHub non si tocca niente e non si rilancia a ripetizione.

**Verifica veloce dall'esterno** (funziona anche da un'altra sessione, senza aprire GitHub):
apri `https://giannandreafabrizio-dotcom.github.io/Risveglio/versione.txt`.
Se risponde "non trovato" o mostra un numero vecchio, online non c'è l'ultima versione.

## Stato alla chiusura della sessione del 10 agosto 2026
- **Repository, cartella locale e online**: versione **2.9**, allineate. Commit `de410d6`.
- **Database**: sano. Profilo a **140 XP, livello 1, grado E**, streak 0, `last_penalty_check = 2026-08-10`.
- **Registro `xp_events`**: 9 movimenti, dal 18 luglio al 6 agosto. Nessuna riga di penalità automatica finora.
- **App sull'iPhone**: reinstallata da Safari, versione 2.9 confermata sul telefono, icona nuova visibile.
- **Backup**: primo export completo del database (12 tabelle) consegnato a Fabrizio il 10 ago 2026 in formato JSON. È l'unica copia esistente fuori da Supabase. ⚠ Il backup è **precedente** alla creazione di `shift_overrides`: il prossimo export avrà 13 tabelle.
- **`shift_overrides`**: creata e funzionante, vuota (0 righe). Le eccezioni ai turni funzionano per la prima volta dall'inizio del progetto.
- **Mai provate sul telefono**: le funzioni introdotte da v2.5 a v2.8 restano in gran parte non collaudate sul campo (schede in palestra, barra ANNULLA, pannelli dal basso). La v2.9 non è stata vista lavorare: il condono dei giorni arretrati ha tolto l'occasione di collaudarla. **Il primo vero collaudo sarà la mattina dell'11 agosto**, quando il controllo valuterà il 10 agosto.

## Cambio di PC (7–10 agosto 2026)
Il PC su cui era nato Risveglio si è rotto il 7 agosto (disco integro, macchina che non si avvia). Non conteneva nulla di irrecuperabile:
- **il codice** era su GitHub, `config.js` incluso;
- **i dati** erano e sono su Supabase;
- nel browser del PC rotto c'erano solo due preferenze (`rv_music`, `rv_welcome`), l'unica cosa realmente persa e del tutto irrilevante;
- l'unico file forse rimasto solo su quel disco è `musica.mp3`, che è facoltativo e comunque fuori dal repository.

Il lavoro è ripreso su un vecchio PC Windows, attrezzato da zero il 10 agosto: Git 2.53 già presente, credenziali GitHub già valide, VS Code presente. Cartella ricreata con
`git clone https://github.com/giannandreafabrizio-dotcom/Risveglio.git Routine` sul Desktop.
**Il nuovo percorso è `C:\Users\User\Desktop\Routine`** (prima era `C:\Users\giann\Desktop\Routine`).
⚠ Mai scaricare lo ZIP dal bottone verde di GitHub: non è collegato al repository e `pubblica.bat` non riuscirebbe a rimandare indietro le modifiche.

⚠ **Su questo PC convivono più progetti**: Risveglio e NutriGest hanno entrambi un `index.html` e un `config.js`, che puntano a database Supabase diversi. Guardare sempre il nome della **cartella**, mai solo quello del file, e non copiare mai un `config.js` da una cartella all'altra.

## Punti in sospeso (da riprendere alla prossima sessione)
1. **La "terza cosa"**: nel messaggio del 3 agosto Fabrizio ne annunciava tre ma ne ha scritte due (immagine di apertura + STATUS/caratteristiche). La terza non è mai stata detta: chiedergliela.
2. **XP dalle caratteristiche**: oggi registrare attività NON dà XP (scelta per non alterare l'economia dei livelli). Da decidere se aggiungere un piccolo XP anche al registro.
3. ✅ (v5.0) **Registro poco raggiungibile**: il bottone "SALVA LA GIORNATA" è in fondo a una schermata che si apre da un pannello non ovvio. Valutare una scorciatoia diretta dalla Home o dalla barra in basso.
4. ✅ (v5.0) **Allenamento contato a metà**: completare la quest "Sessione allenamento" non fa salire né FORZA né la barra settimanale 0/3. Valutare se la quest debba creare in automatico anche il `calendar_events` del giorno.
5. **Lista modifiche di agosto 2026**: Fabrizio ha annunciato una serie di modifiche da affrontare una alla volta. Punto 1 (XP persi) chiuso con la v2.5; gli altri sono ancora da farsi dettare.
6. **Collaudo della v2.9**: la penalità di recupero non è mai stata vista lavorare. Il primo controllo utile è quello dell'11 agosto sul 10 agosto.
7. **Repository pubblico con materiale protetto**: l'icona e l'immagine di apertura sono di Solo Leveling. Da decidere se rendere il repository privato.
8. **Backup**: da chiedere periodicamente a Claude, il piano gratuito di Supabase non ne fa.
9. **Passaggio a Mac** (Fabrizio lo sta valutando): `pubblica.bat` è uno script Windows e non funzionerà. Va riscritto come file `.command`. Git, GitHub Desktop e VS Code esistono identici su Mac.
10. Idee già emerse: grafico storico delle caratteristiche; sfide speciali basate sulle caratteristiche (es. "porta AGILITÀ a 20"); import automatico dei passi dall'app Salute dell'iPhone (richiederebbe una scorciatoia iOS).

## Roadmap
1. ~~Libreria collegata al DB~~ ✅ (v1.4)
2. ~~Foto milestone~~ ✅ (v1.5)
3. ~~Penalità automatica~~ ✅ (v1.6)
4. ~~Quest settimanali reali~~ ✅ (v1.7)
5. ~~Quest speciali dal DB~~ ✅ (v1.9)
6. ~~Modifica quest dall'app~~ ✅ (v1.8)
7. ~~Personalizzazione "Sistema" (audio, popup, effetti)~~ ✅ (v2.0–v2.2)
8. ~~Caratteristiche stile Solo Leveling + registro attività + schermata di risveglio~~ ✅ (v2.4)
9. ~~XP a prova di errore (ricalcolo dal registro)~~ ✅ (v2.5)
10. ~~Aggiornamento automatico + pubblicazione con un doppio clic~~ ✅ (v2.6)
11. ~~Schede create dall'utente + carichi serie per serie~~ ✅ (v2.7)
12. ~~Revisione iPhone (swipe per eliminare, bersagli 44px, input 16px, conferme dell'app, pannelli dal basso)~~ ✅ (v2.8)
13. ~~Penalità che recuperano i giorni saltati + penalità proporzionale~~ ✅ (v2.9)
14. ~~Icona vera sulla schermata Home dell'iPhone~~ ✅ (v2.9)
15. Comodità da palestra ancora aperte: bottoni −2,5 / +2,5 accanto al peso, ritorno indietro scorrendo dal bordo, timer di recupero
16. Idee future (aperte): vedi "Punti in sospeso"; grafico carichi per esercizio; storico XP (da `xp_events`); statistiche streak.

17. ~~Correzione errori nascosti, inizio del percorso, carichi abituali~~ ✅ (v3.0)

## Regole di sviluppo — SEMPRE
1. **Non rompere mai quello che funziona** — prima di modificare una funzione, leggerla tutta
2. Un solo file `index.html` per l'app + `config.js` per le sole chiavi — mai altri file CSS/JS separati (le immagini vanno incorporate in base64, vedi `#boot .face`)
3. Prima di sostituire index.html, tenere copia del precedente (`index_vecchio.html`). In alternativa vale il commit git della versione precedente, che è già una copia di sicurezza.
4. **Le chiavi NON si toccano più**: stanno in `config.js`. Sostituire index.html direttamente. Alzare `APP_VERSION` a ogni consegna.
5. Testare in locale (doppio clic) PRIMA del push; warning console "Unsafe attempt to load URL file:" in locale è innocuo.
6. `node --check` sul blocco script prima di consegnare (regola ereditata da NutriGest)
7. URL Supabase: SOLO `https://zxuexfhuxxmsleiqkoaz.supabase.co` — senza barra finale, senza `/rest/v1`
8. Commit: `git add index.html && git commit -m "descrizione" && git push`. **Nel Prompt dei comandi bisogna prima spostarsi nella cartella con `cd C:\Users\User\Desktop\Routine`** (percorso aggiornato il 10 ago 2026 dopo il cambio di PC): scrivere solo il percorso dà l'errore "non è riconosciuto come comando interno o esterno". L'avviso `LF will be replaced by CRLF` è normale su Windows.
8-bis. **`git pull` PRIMA di ogni sessione di lavoro**, dentro la cartella `Routine`. Da quando esiste più di un computer nella storia del progetto la regola è: prima si prende, poi si dà. Saltarlo porta prima o poi a due versioni in conflitto.
9. GitHub Pages si aggiorna in ~30 secondi. Se l'iPhone mostra la versione vecchia: rimuovere l'icona dalla Home e riaggiungerla da Safari. Verificare `APP_VERSION` nel Profilo.
10. I file `.js` su Windows NON si aprono col doppio clic: tasto destro → Apri con. **Usare VS Code, non il Blocco note**: `index.html` supera i 300.000 caratteri e contiene due righe lunghissime di base64, il Blocco note si impalla.
11. **(SUPERATA dalla v3.1: vedi "Login e protezione dei dati")** Nuove tabelle: RLS disattivata + `grant all ... to anon` + `notify pgrst, 'reload schema';`. All'avviso **"Potential issue detected / creates a table without RLS"** premere SEMPRE il bottone **giallo "Run without RLS"**, mai il verde. Il verde ("Run and enable RLS") accende la protezione e l'app, che entra con la chiave `anon` senza login, non riesce più a leggere né scrivere quella tabella. **Rimedio se succede** (capitato il 3 ago 2026 con `stat_logs`): eseguire `alter table public.<tabella> disable row level security;` seguito da `notify pgrst, 'reload schema';` — nessun dato viene perso.
12. Aggiornare QUESTO file quando cambia qualcosa di strutturale.
13. Testare penalità/rollover settimanale in locale: cambiare temporaneamente la data del PC o modificare `last_penalty_check`/`last_weekly_bonus_week` da SQL; ripristinare la data dopo.
14. Le quest giornaliere si gestiscono dall'app (Profilo → "⚙ Gestisci Quest"): niente più SQL manuale.
15. Le sfide speciali sono nel catalogo `CHALLENGES` in `index.html`; le metriche devono restare tra quelle misurate da `measureMetrics`.
16. Le caratteristiche si tarano solo modificando `STAT_DEF`, `ACT`, `STAT_BASE` e `STAT_STEP` in `index.html`: nessuna modifica al database. Cambiare i `pts` non riscrive lo storico, ricalcola tutto al volo dai dati già salvati in `stat_logs`.
17. **Gli XP si correggono SOLO aggiungendo righe a `xp_events`** (reason `manual`), mai scrivendo dentro `profiles`: da v2.5 quel valore viene ricalcolato dal registro a ogni avvio e qualunque modifica manuale verrebbe cancellata.
18. **Ogni modifica si valuta sull'iPhone, non sul PC** (vedi "Progettato per iPhone"). Prima di consegnare una schermata nuova, chiedersi: i bersagli sono almeno 44px? gli input sono a 16px? per cancellare c'è lo scorrimento laterale? le conferme sono dell'app e non di Safari?
19-bis. **`pubblica.bat` è legato a Windows.** Legge `APP_VERSION` da `index.html`, riscrive `versione.txt`, poi fa add/commit/push. Al passaggio a Mac va rifatto come file `.command` con gli stessi comandi git.
19-ter. **Una tabella "in uso" va verificata sul database, non sul codice.** `shift_overrides` è rimasta dichiarata come esistente per tre settimane senza esserci, perché nessuno aveva confrontato l'elenco di questo documento con l'elenco reale delle tabelle. Il controllo è una riga: `select table_name from information_schema.tables where table_schema='public';`
20. **Backup periodico dei dati.** Supabase sul piano gratuito non fa backup: l'unica copia dei dati è il database. Chiedere a Claude, tramite il connettore Supabase, un export JSON di tutte le tabelle a ogni sessione di lavoro, e conservarlo in due posti diversi.
21. **Le penalità non si correggono a mano.** Se un giorno risulta valutato per errore, si sposta `last_penalty_check` alla data da cui ricontrollare e si riapre l'app: da v2.9 il recupero ricalcola da solo. Non scrivere mai penalità a mano dentro `profiles` (vedi regola 17).
19. **Prima di dare la colpa all'app, guardare i dati**: `xp_events` racconta ogni variazione con data e ora, `quest_logs` dice cosa è stato completato, `profiles.updated_at` dice quando il profilo è stato toccato l'ultima volta. Con il connettore Supabase questa verifica la fa Claude da solo.

## Storia essenziale
- 18 lug 2026: progettazione, mockup, database, app online su GitHub Pages, installata su iPhone. Home + Schede + Calendario turnario collegati. Incidenti risolti: chiave incollata male (SyntaxError riga 139), URL con `/rest/v1` doppio (404).
- 18 lug 2026 (v1.4): **Libreria** collegata al DB. Roadmap punto 1 chiuso.
- 18 lug 2026 (v1.5): **Foto milestone**. Roadmap punto 2 chiuso.
- 18 lug 2026 (v1.6): **Penalità automatica**. Roadmap punto 3 chiuso.
- 18 lug 2026 (v1.7): **Quest settimanale 3 allenamenti**. Roadmap punto 4 chiuso.
- 18 lug 2026 (v1.8): **Gestisci Quest dall'app**. Roadmap punto 6 chiuso.
- 18 lug 2026 (v1.9): **Quest speciali dal DB**. Roadmap punto 5 chiuso.
- 19 lug 2026 (v2.0–v2.2): **Personalizzazione "Sistema"**: effetti visivi e sonori, popup benvenuto e LEVEL UP, pannello turno in Home, musica locale + playlist Spotify. Roadmap punto 7 chiuso.
- 21 lug 2026 (v2.3): **Fix layout iPhone** con `env(safe-area-inset-top)`.
- 3 ago 2026 (v2.4): **Risveglio del Sistema** (schermata di apertura con la faccia del Monarca in base64), **STATUS** con 7 caratteristiche collegate ad attività reali, **REGISTRO** giornaliero con nuova tabella `stat_logs`, trazioni a rotazione automatica (pull-up → chin-up → presa neutra), verticali al muro (HSPU) e passi giornalieri come nuove attività tracciate. Roadmap punto 8 chiuso. Pubblicata con commit `3eeecd4` e verificata sull'iPhone. Incidente risolto in corsa: premuto per errore "Run and enable RLS" alla creazione di `stat_logs` → sistemato disattivando RLS (vedi regola 11).
- 5 ago 2026: **primo giorno di uso reale**. 4 quest su 6 completate (mancano "Leggi 10 pagine" e "Cultura finanziaria"), quindi niente combo e niente streak. Il Registro delle caratteristiche non viene usato: il bottone "SALVA LA GIORNATA" non era stato trovato.
- 6 ago 2026 (v2.6): **aggiornamento automatico** (`versione.txt` + `checkUpdate`), **`pubblica.bat`** per pubblicare con un doppio clic, `.nojekyll`. Roadmap punto 10 chiuso. Pubblicata con commit `800c759` ma **il deploy di GitHub Pages è fallito**, vedi "Incidente GitHub Pages".
- 6 ago 2026 (v2.7): **schede allenamento riscritte**. Schede ed esercizi creati dall'app, carichi registrati serie per serie con i valori della volta precedente già proposti, storico e volume per esercizio. Aggiunte le colonne `set_no`, `sets_n`, `reps_txt`. Svuotate le vecchie schede su richiesta. Roadmap punto 11 chiuso.
- 6 ago 2026 (v2.8): **revisione iPhone**. Eliminazione con scorrimento laterale e ANNULLA al posto delle conferme, pannelli che salgono dal basso, addio agli avvisi di Safari, input a 16px (niente più zoom involontario), bersagli a 44px, caratteri minimi a 11px, schermo tenuto acceso in palestra. Roadmap punto 12 chiuso.
- 6 ago 2026: Fabrizio stabilisce la **regola dell'iPhone**: l'app si usa al 99% dal telefono, quindi grafica e comandi vanno progettati per quello. Nasce la sezione "Progettato per iPhone" e la revisione della roadmap al punto 12.
- 7 ago 2026: **il PC si rompe** (Fabrizio rientra da New York). Disco integro, macchina che non parte. L'app sull'iPhone continua a funzionare senza accorgersene: il telefono prende il codice da GitHub Pages e i dati da Supabase, il PC serviva solo a scrivere.
- 8 ago 2026: **GitHub si riprende da solo** e pubblica la 2.8 rimasta in coda dal 6. Nessun intervento.
- 10 ago 2026: **cambio di PC**. Verificato che nulla dei dati stava nel browser del PC rotto (solo `rv_music` e `rv_welcome`). Primo **backup completo del database** in JSON. Vecchio PC Windows attrezzato da zero, cartella `Routine` ricreata con `git clone`, ciclo scaricare-modificare-pubblicare provato per intero.
- 10 ago 2026: **creata `shift_overrides`**, la tabella delle eccezioni ai turni che il codice cercava dal primo giorno e che non era mai esistita (404 a ogni apertura del calendario, in silenzio). Nessuna modifica al codice. Provata sull'iPhone: ferie e ripristino funzionano.
- 10 ago 2026 (v2.9): **penalità che recuperano i giorni saltati** e **penalità proporzionale**, **icona del Monarca** sulla schermata Home. Pubblicata con commit `de410d6`, deploy riuscito. Roadmap punti 13 e 14 chiusi. Scoperti per strada: `shift_overrides` mancante nel database (404 a ogni apertura, poi creata lo stesso giorno) e Supabase senza backup automatici sul piano gratuito. I tre giorni arretrati (7-8-9 agosto) sono stati condonati su decisione di Fabrizio.
- 6 ago 2026 (v2.5): **collegato il connettore Supabase a Claude** e fatta la diagnosi direttamente sul database. Scoperti 85 XP persi per il bug della copia in memoria in `commitXp`. Riscritta la gestione XP con `stateFromLedger` / `syncXpFromLedger`: il registro `xp_events` diventa l'unica fonte di verità. Profilo tornato da solo a 120 XP alla prima apertura. Pubblicata con commit `5fdc775`. Roadmap punto 9 chiuso.

### Disposizione per computer (v4.3, 26 dicembre 2026)

- Solo su schermi larghi almeno 1100 px con mouse (`hover` e puntatore fine). iPhone e finestre strette: invariati.
- Menu a sinistra, schermate in 2 o 3 colonne, finestre al centro. Stesso stile.
- `deskLayout()` in `index.html` sposta i blocchi in colonne dopo ogni `render()`; il CSS è tutto sotto `html.desk`. Se si cambia la struttura di una schermata, controllare anche lì.
- Widget: in "Prossimi" prima visite e lavoro, poi il resto (funzione `widget`, versione 3).

### Dungeon della vita (v4.4, 26 dicembre 2026)

- I cinque obiettivi di quando era piccolo, come Dungeon con grado, tappe e Boss. Dalla v5.1 sono tutti aperti e uno è in evidenza in Home (prima: al massimo due, `DG_MAX`). Nessuna penalità sui sogni; quelle delle quest restano piene.
- Tappa +50 XP (`DG_XP`), Boss +100 XP (`DG_BOSS`), motivo `dungeon` in `xp_events`. "Non è ancora superata" toglie gli stessi XP.
- Tabelle: `dungeons`, `dungeon_steps` (`places` = paesi da accendere, `days` = giorni minimi del viaggio), `visited_places` (codice del paese a due lettere, oppure `X-DXB` Dubai e `X-BOB` Bora Bora; `year`; `trip` = nome del viaggio uguale a quello di Patrimonio). RLS `solo_fabrizio`.
- Foto delle tappe nel bucket privato `progress-photos`, nome `dung-...`, rimpicciolite sul telefono.
- Finestre di viaggio: calcolate dal salto turno con 0, 2, 4 o 6 turni di ferie (`dgFinestre`). Scegliere una finestra non segna le ferie in agenda.
- Per aggiungere un Dungeon: una riga in `dungeons` e le sue tappe in `dungeon_steps`; icone in `DG_IC` (`gate` è quella generica).
- Mappa incorporata (`MAPPA`), dati Natural Earth, pubblico dominio.
- Patrimonio: i viaggi si confrontano per nome e anno durante la sincronizzazione mensile. I costi restano solo in Patrimonio.

### L'Esploratore: tutto il mondo (v4.5, 26 dicembre 2026)

- L'obiettivo non è più visitare 7 posti, ma vedere tutto il mondo. I 7 posti restano come sogni, in oro.
- Tre viste: Globo (si gira, zoom, tocco sul paese), Mappa piatta, Europa.
- Il globo è in `mondo.js`, scaricato solo quando si apre l'Esploratore. Si rigenera da `sorgenti/`: `npx esbuild mondo.mjs --bundle --minify --charset=utf8 --outfile=../mondo.js` (servono `d3-geo` e `topojson-client`).
- Statistiche su 195 Stati (`DG_CONT`: 193 ONU, Vaticano, Palestina), 6 continenti e superficie (`DG_AREA`, Antartide esclusa). Gli altri territori si accendono ma non contano.
- Traguardi: colonna `target` in `dungeon_steps`. La tappa si può superare solo quando i paesi visitati arrivano al numero. Decisi: 20, 35 e Boss a 50 paesi.
- Giorni minimi dei viaggi sognati in `DG_METE`, usati da "Trova i giorni per un viaggio".
- Gesti del globo come in Mappe di Apple (v4.6): il punto resta sotto il dito, inerzia, pizzico sul punto toccato, rotazione con due dita e bussola, doppio tocco, tocco con due dita, tocca-tocca-trascina; sul Mac trackpad.

### Boss (v4.7, 26 dicembre 2026)

- Cinque Boss originali, immagini create da Fabrizio con Gemini, in `boss/` (`<codice>.jpg` 864x1536 e `<codice>-ombra.jpg` per la sagoma). Nomi, colori e posizione degli occhi in `DG_BOSSI`.
- Sigillato (sagoma e "???") finché mancano tappe; appare quando si supera l'ultima tappa prima del Boss (`dgApparso`), con l'evocazione a tutto schermo (`dgEvoca`, scena WebGL2 in `boss.js`, sorgente `sorgenti/boss.glsl`). Senza WebGL2 resta l'immagine ferma.
- Si può battere solo dopo che è apparso. Vinto, diventa la carta col ritratto nell'esercito.
- Per un Boss nuovo: due immagini con il cerchio nello stesso punto, più una riga in `DG_BOSSI`. Senza riga il Dungeon funziona come prima.

### Corse e camminate (v4.8, 26 dicembre 2026)

- Dungeon La Maratona, quattro schede: Milano, Mondo, Archivio, Allenatore. Tabella `runs` (`kind`: facile, ripetute, mezza, maratona, sfida, camminata; `source` ed `external_id` pronti per l'orologio). Note dell'allenatore in `coach_notes`.
- Strada 1, solo corse: Matera, Melfi, Napoli, Roma, Firenze, Bologna, Milano, circa 1080 km (`CO_MI`). Traguardi decisi: Melfi 105, Roma 485, Boss Milano 1080.
- Strada 2, corse più camminate: giro del mondo di circa 18.070 km via terra (`CO_GIRO`), passa per i sette sogni. Voli e navi non contano km. Nessun XP sul giro.
- Una corsa si scrive una volta: aggiorna Registro (`stat_logs` corsa), settimana, mappe e archivio. In agenda il pulsante "Segna la corsa" compila km e tipo dal titolo.
- Le camminate non contano come allenamento. Passi: 0,75 m l'uno (`CO_PASSO`).
- La riga "fare una maratona" della lista si accende solo con una maratona registrata.
- Le distanze sono indicative.

### Passi da Apple Salute (v4.9, 26 dicembre 2026)

- Comando rapido sull'iPhone: Trova campioni di Salute (Passi, ultimi 7 giorni, raggruppati per giorno), Testo, Ottieni contenuto dell'URL (POST, corpo File). Funzione Supabase `salute` (verify_jwt spento, controlla la chiave nella prima riga). Codice in `supabase/functions/salute/`.
- Chiave creata in Profilo, "Passi da Apple Salute"; in `health_key` solo l'impronta e l'ultimo arrivo. La riga PROVA nel testo controlla senza salvare.
- I passi vanno in `stat_logs` (`passi`, variant `salute`); si tiene il valore più alto del giorno.
- Giro del mondo: `coPiedi()` toglie i passi fatti correndo (circa 1.020 per km) e non somma le camminate scritte a mano se sono già nei passi.
- Le corse restano scritte a mano finché non c'è l'orologio.

### Allenamento solo se previsto, quest collegata, Registro in Home (v5.0, 31 dicembre 2026)

- Regola di Fabrizio: la penalità per l'allenamento arriva solo se quel giorno era in agenda (`appointments`, kind `allenamento`, status `previsto`) e non è stato fatto. Negli altri giorni la quest non si chiede: 7 quest, combo e streak possibili lo stesso.
- La quest è riconosciuta dal suo id (`TRAIN_ID`), non dal nome. Elenco del giorno: `questsDue()`. Non usare più `quests.length` per i conteggi di oggi.
- Penalità: `penOf(mancate, dovute)`, sempre fino a 70 XP. Se l'agenda non si legge, il controllo si rimanda alla prossima apertura.
- Rimandare o annullare l'allenamento entro la giornata toglie la penalità di quel giorno.
- `trainDone(giorno)`: spunta la quest con la prima serie di pesi (non il riscaldamento) o con una corsa (non le camminate), anche se non era prevista. Corsa segnata in ritardo, entro 7 giorni e dopo l'inizio del percorso: +50 XP e restituzione della quota di penalità.
- `trainUndo()`: tolte tutte le serie (o la corsa) di oggi, la quest torna da fare, se la combo non è già stata data e l'app non è stata riaperta.
- `checkCombo()`: combo una sola volta al giorno, ricontrollata anche quando cambia l'agenda.
- Quest spuntata a mano: vale per settimana, FORZA e sfide.
- Home: pulsante "Registra la giornata". Il Registro torna alla schermata da cui è stato aperto (`regFrom`).
- Database: `telegram_day` e `telegram_week` seguono le stesse regole (migrazione `allenamento_solo_se_previsto`); servono a Telegram e widget.

### Esploratore nuovo, tutti i Dungeon aperti, Ho fatto sport (v5.1, 31 dicembre 2026)

- **Dungeon**: tutti aperti, niente limite né stagioni. `dungeons.featured` dice quale sta in Home (stella in fondo alla pagina). Nuovi `moto`, `bici`, `nuo`: per ora pagina essenziale (`dgNuovo`), contenuti nelle prossime versioni. Restano separati per scelta di Fabrizio: gomme moto nella Moto, gomme bici nella Bici, scarpe nella Maratona.
- **L'Esploratore**, quattro schede (`dgE`): Globo, Diario, Mappe, Traguardi. Il globo resta sempre. I paesi visitati sono tenui, si accendono solo le zone viste.
- **Tabelle nuove** (RLS `solo_fabrizio`): `places` (città e isole; `kind` `luogo` o `zona`), `trips` (diario: paesi, `place_ids`, anno e mese facoltativi, `note`, `photos` nel bucket `progress-photos`), `sports` (`calcetto`, `nuoto`, `bici`, `altro`).
- **Traguardi con regola**, `dungeon_steps.rule`: `cont:Asia` (un paese del continente), `reg:IT` (regioni italiane, su 20), `sogno` (uno dei 7 sogni). Il Boss ha regola `sogno`: si sveglia al primo sogno realizzato e il Dungeon resta aperto.
- **Domande guidate** (`domApri`): un paese alla volta, solo quelli senza posti (`luManca`). Si può uscire e riprendere.
- **Ho fatto sport** (Home, riquadro Allenamenti): spunta la quest allenamento una volta sola (+50 XP), anche se non era previsto. Se quel giorno c'era un allenamento propone di spostarlo. Corsa e camminata aprono la scheda di `runs`. Segnato il giorno dopo, recupera la penalità.
- **Mappe**: un file per paese in `luoghi/XX.json` (caricato solo quando serve). Per rigenerarli: `node luoghi.mjs ../luoghi` in una cartella con `sorgenti/luoghi.mjs`, `codici.json`, i confini `a1.json` (Natural Earth, admin 1, 10m) e `pp.json` (Natural Earth, populated places) e i pacchetti npm `d3-geo topojson-server topojson-simplify topojson-client all-the-cities`. Nel riquadro grande va il gruppo con più regioni, le parti lontane in riquadri piccoli.
- **Fonti**: confini Natural Earth (pubblico dominio); città [GeoNames](https://www.geonames.org), licenza CC BY 4.0, con nomi italiani adattati.
- Globo: `npx esbuild sorgenti/mondo.mjs --bundle --minify --charset=utf8 --outfile=mondo.js`.
