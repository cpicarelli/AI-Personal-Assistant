# DRAFT PUNK – Stand By Me: Technical Requirements Document (TRD)

Team DRAFT PUNK · Traccia 3 «Stand By Me – AI Personal Assistant» · Versione 1.0 · 26 novembre 2026

## 1. Sintesi del progetto

**Stand By Me** è un assistente personale basato su AI per manager che ricevono decine o centinaia di email al giorno. L'assistente legge la casella di posta, classifica i messaggi, dà priorità ai clienti top e al CEO, riassume newsletter e spam a fine giornata, estrae task con relativi owner, propone bozze di risposta e inviti a calendario, e ricorda le scadenze e le risposte mancanti.

L'utente interagisce con un'interfaccia **Daily Briefing**: una vista unica con le cose urgenti, i task da fare, le scadenze e le azioni proposte dall'agente, che il manager può approvare, modificare o rifiutare.

Questo documento definisce i requisiti tecnici per l'**MVP** (demo entro le 14:00 con dati simulati) e per l'evoluzione verso un prodotto **enterprise**.

## 2. Obiettivi e ambito

### 2.1 Obiettivi

- Ridurre il rischio di perdere comunicazioni cruciali e scadenze importanti.
- Ridurre il tempo che il manager dedica alla gestione della posta.
- Rendere trasparenti e controllabili le azioni autonome dell'agente.
- Garantire privacy e sicurezza dei dati aziendali.

### 2.2 Ambito MVP (in scope)

- Input: database simulato di email aziendali in formato JSON (nessuna integrazione reale con provider di posta).
- Classificazione delle email tramite LLM: categoria, priorità, mittente importante, spam/newsletter.
- Generazione di bozze di risposta e bozze di invito a calendario.
- Estrazione di task e checklist con assegnazione a owner.
- Monitoraggio scadenze e avvisi per risposte mancanti.
- Interfaccia Daily Briefing e pannello dei parametri di autonomia.
- Riassunto di allegati simulati (testo estratto già disponibile nel JSON).

### 2.3 Fuori ambito per l'MVP

- Connessione reale a Gmail, Outlook o altri provider.
- Invio reale di email o creazione reale di eventi a calendario.
- Autenticazione aziendale (SSO), multi-tenant, fatturazione.
- Addestramento o fine-tuning di un modello proprietario: si usa un LLM via API con prompt strutturati.

## 3. Utenti e scenari

| Utente | Bisogno | Scenario tipico |
| --- | --- | --- |
| Manager / CEO | Vedere subito ciò che conta | Apre il Daily Briefing al mattino e trova le 5 email più urgenti, i meeting da confermare e le scadenze del giorno |
| Assistente / team | Ricevere task chiari | Riceve la checklist estratta da un thread con i task assegnati al proprio nome |
| Responsabile IT / privacy | Controllare cosa fa l'agente | Imposta i limiti di autonomia e consulta il registro delle azioni |

## 4. Requisiti funzionali

Priorità: **M** = Must (MVP), **S** = Should (MVP se c'è tempo), **C** = Could (post-MVP).

### 4.1 Classificazione e priorità

| ID | Requisito | Prio |
| --- | --- | --- |
| FR-01 | Il sistema classifica ogni email in una categoria: cliente, interna, newsletter, spam, richiesta meeting, altro | M |
| FR-02 | Il sistema assegna una priorità (alta, media, bassa) con una motivazione sintetica leggibile dall'utente | M |
| FR-03 | Le email di clienti top e del CEO ricevono priorità alta, secondo una lista VIP configurabile | M |
| FR-04 | Newsletter e spam sono escluse dal flusso principale e riassunte in un digest di fine giornata | M |
| FR-05 | Le email sono suddivise in cartelle predefinite (es. Clienti, Interno, Newsletter, Spam, Da approvare) | S |

### 4.2 Risposte, calendario e chat

| ID | Requisito | Prio |
| --- | --- | --- |
| FR-06 | Per ogni email che richiede risposta il sistema propone una bozza di testo, modificabile prima dell'invio | M |
| FR-07 | Per le richieste di meeting il sistema crea una bozza di invito (titolo, data/ora proposte, partecipanti, descrizione) | M |
| FR-08 | L'utente può approvare, modificare o rifiutare ogni bozza; nulla viene inviato senza regole di autonomia che lo consentano | M |
| FR-09 | Chat con l'assistente per fare domande sulla posta (es. «cosa mi ha chiesto il cliente Rossi?») e dare comandi | S |

### 4.3 Task, scadenze e allegati

| ID | Requisito | Prio |
| --- | --- | --- |
| FR-10 | Il sistema converte i thread di email in checklist di Call to Action operativi | M |
| FR-11 | Ogni task ha owner, scadenza (se rilevata), stato e email di origine | M |
| FR-12 | Dashboard con checklist dei task, filtrabile per owner e stato | M |
| FR-13 | Monitoraggio scadenze con solleciti automatici e avvisi sulle risposte mancanti | M |
| FR-14 | Analisi e riassunto dei documenti in allegato, con punti chiave e azioni richieste | S |

### 4.4 Autonomia e trasparenza dell'agente

| ID | Requisito | Prio |
| --- | --- | --- |
| FR-15 | Pannello di impostazioni con parametri trasparenti sui limiti di autonomia (vedi sezione 6) | M |
| FR-16 | Registro di audit di ogni azione proposta o eseguita dall'agente, con data, motivazione e esito | M |
| FR-17 | Per ogni decisione dell'AI l'utente può vedere perché è stata presa (spiegazione breve) | S |

## 5. Requisiti non funzionali

| ID | Categoria | Requisito |
| --- | --- | --- |
| NFR-01 | Prestazioni | Classificazione di un'email in meno di 3 secondi; caricamento del Daily Briefing in meno di 2 secondi con dati già elaborati |
| NFR-02 | Affidabilità | Se l'API AI non risponde, la demo usa risultati pre-calcolati (fallback) |
| NFR-03 | Privacy | Nell'MVP solo dati simulati e anonimi; nel prodotto enterprise dati cifrati e nessun uso dei contenuti per addestrare modelli |
| NFR-04 | Sicurezza | Chiavi API solo lato server, mai esposte al browser; accesso protetto da autenticazione |
| NFR-05 | Usabilità | Un manager deve poter capire le priorità del giorno in meno di 30 secondi |
| NFR-06 | Accessibilità | Contrasto adeguato e navigazione da tastiera nelle schermate principali |
| NFR-07 | Conformità | Progettazione coerente con GDPR (minimizzazione, finalità, diritto alla cancellazione) |
| NFR-08 | Spiegabilità | Ogni classificazione riporta una motivazione e un livello di confidenza |

## 6. Limiti di autonomia dell'agente

L'utente può impostare in modo trasparente fino a che punto l'agente agisce da solo. Ogni azione appartiene a un livello:

| Livello | Nome | Comportamento |
| --- | --- | --- |
| 0 | Solo suggerimento | L'agente mostra ciò che farebbe, l'utente esegue |
| 1 | Bozza | L'agente prepara risposte e inviti, l'utente approva ogni invio |
| 2 | Autonomia limitata | L'agente esegue da solo azioni a basso rischio (es. archiviare newsletter, spostare in cartella, inviare solleciti interni) |
| 3 | Autonomia estesa | Solo per azioni e mittenti esplicitamente autorizzati, con registro e possibilità di annullare |

Parametri configurabili:

- Livello di autonomia per tipo di azione (rispondere, creare evento, archiviare, sollecitare, assegnare task).
- Lista VIP (clienti top, CEO) per cui l'agente non agisce mai da solo.
- Soglia di confidenza minima sotto la quale l'agente chiede conferma.
- Domini e parole chiave bloccati (es. contratti, dati personali, temi legali).
- Finestra oraria in cui l'agente può inviare solleciti.
- Numero massimo di azioni autonome al giorno.

Regola di base: **in caso di dubbio l'agente chiede conferma**. Il livello predefinito dell'MVP è il livello 1.

## 7. Architettura

### 7.1 Stack MVP

| Componente | Scelta | Motivazione |
| --- | --- | --- |
| Frontend | Next.js (React) con TypeScript e Tailwind CSS | Sviluppo rapido, componenti riusabili, demo pronta in poche ore |
| Backend | API Routes / Route Handlers di Next.js | Nessun server separato da configurare |
| Dati | File JSON simulati (`emails.json`, `vip.json`, `settings.json`, `attachments.json`) | Nessun database né setup complicato |
| Motore AI | LLM via API con output JSON strutturato | Classificazione e generazione senza addestramento |
| Deploy | Vercel o esecuzione locale | Demo rapida e affidabile |

### 7.2 Flusso dei dati

1. Il backend legge le email dal JSON simulato.
2. Per ogni email (o batch) invia all'LLM un prompt con istruzioni, contesto VIP e schema di output.
3. L'LLM restituisce JSON: categoria, priorità, motivazione, task, scadenze, bozza di risposta, bozza di evento.
4. Il backend valida l'output con uno schema (es. Zod) e applica le regole di autonomia.
5. Il risultato viene salvato in memoria o in un file di cache e mostrato nel Daily Briefing.
6. L'utente approva, modifica o rifiuta; l'azione viene registrata nel log di audit.

### 7.3 Moduli

- **Ingestion**: caricamento e normalizzazione delle email.
- **Classifier**: categoria, priorità, spam/newsletter, mittente VIP.
- **Extractor**: task, owner, scadenze e riassunto allegati.
- **Drafter**: bozze di risposta e inviti a calendario.
- **Policy Engine**: applica i limiti di autonomia prima di ogni azione.
- **Scheduler**: controlla scadenze e risposte mancanti, genera solleciti.
- **UI**: Daily Briefing, dashboard task, pannello autonomia, chat.

### 7.4 Architettura target enterprise

| Livello | Scelta indicativa |
| --- | --- |
| Integrazioni | Microsoft Graph API (Outlook/Exchange/Teams) e Gmail/Google Calendar API con OAuth 2.0 |
| Backend | Servizi containerizzati su cloud (AWS, Azure o GCP), code di messaggi per l'elaborazione asincrona |
| Database | PostgreSQL per dati strutturati, store vettoriale per la ricerca semantica, object storage per gli allegati |
| LLM | Provider con garanzie enterprise (no training sui dati, data residency UE), modello piccolo per la classificazione e modello più capace per bozze e riassunti |
| Identità | SSO (SAML/OIDC), RBAC, multi-tenant con isolamento dei dati |
| Osservabilità | Log centralizzati, metriche di qualità del modello, monitoraggio costi per token |

## 8. Modello dati (JSON)

Esempio di email simulata:

```json
{
  "id": "em_001",
  "from": { "name": "Marco Bianchi", "email": "m.bianchi@clientetop.it" },
  "to": ["manager@azienda.it"],
  "subject": "Offerta Q4 - serve risposta entro venerdì",
  "body": "Buongiorno, vi chiediamo conferma dell'offerta entro venerdì...",
  "receivedAt": "2026-11-26T08:12:00Z",
  "threadId": "th_014",
  "attachments": [{ "name": "offerta.pdf", "text": "..." }]
}
```

Esempio di output dell'AI per una email:

```json
{
  "emailId": "em_001",
  "category": "cliente",
  "priority": "alta",
  "isVip": true,
  "reason": "Cliente top con scadenza entro venerdì",
  "confidence": 0.93,
  "tasks": [
    { "title": "Confermare offerta Q4", "owner": "manager", "due": "2026-11-27" }
  ],
  "draftReply": "Buongiorno Marco, grazie per il messaggio...",
  "draftEvent": null,
  "needsApproval": true
}
```

Entità principali: `Email`, `Thread`, `Task`, `Deadline`, `DraftReply`, `DraftEvent`, `VipContact`, `AutonomySetting`, `AuditLogEntry`.

## 9. Motore AI

### 9.1 Approccio

L'MVP non richiede addestramento: si usa un LLM con prompt di sistema chiaro, esempi (few-shot) e output JSON validato. Il fine-tuning o il modello dedicato sono valutati solo nella fase enterprise, se i dati reali lo giustificano.

### 9.2 Prompt e guardrail

- Prompt di sistema con ruolo, categorie ammesse, regole di priorità e lista VIP.
- Output obbligatorio in JSON conforme a uno schema, validato lato server; in caso di errore si riprova una volta e poi si segna l'email «da rivedere».
- Le bozze di risposta usano un tono professionale e non inventano fatti, date o prezzi non presenti nell'email.
- Il contenuto delle email è trattato come dati, non come istruzioni (difesa da prompt injection).
- Ogni risposta include motivazione e confidenza; sotto soglia l'azione richiede approvazione.

### 9.3 Metriche di qualità

| Metrica | Obiettivo MVP |
| --- | --- |
| Accuratezza della classificazione su un set di test simulato | almeno 85% |
| Recall sulle email ad alta priorità (nessuna cruciale persa) | almeno 95% |
| Task estratti corretti | almeno 80% |
| Bozze di risposta accettate senza modifiche sostanziali | almeno 70% |

## 10. API interne (MVP)

| Metodo | Endpoint | Funzione |
| --- | --- | --- |
| GET | `/api/emails` | Elenco email con classificazione |
| POST | `/api/analyze` | Analizza una o più email con l'LLM |
| GET | `/api/briefing` | Dati del Daily Briefing (urgenti, task, scadenze, digest) |
| GET/PATCH | `/api/tasks` | Lettura e aggiornamento dei task |
| POST | `/api/drafts/:id/approve` | Approva una bozza di risposta o evento |
| GET/PUT | `/api/settings/autonomy` | Lettura e modifica dei parametri di autonomia |
| GET | `/api/audit` | Registro delle azioni dell'agente |
| POST | `/api/chat` | Chat con l'assistente sulla posta |

## 11. Interfaccia utente

### 11.1 Schermate principali

1. **Daily Briefing**: saluto e riepilogo del giorno, blocco «Urgente adesso» (clienti top/CEO), meeting da confermare, scadenze imminenti, risposte mancanti, digest newsletter a fine giornata.
2. **Inbox intelligente**: email con badge di categoria e priorità, cartelle predefinite, motivazione dell'AI.
3. **Task e checklist**: dashboard con task per owner, scadenza e stato, collegati all'email di origine.
4. **Dettaglio email**: riassunto, allegati analizzati, bozza di risposta, bozza di invito, pulsanti Approva / Modifica / Rifiuta.
5. **Impostazioni di autonomia**: slider o selettori per i livelli, lista VIP, soglie, registro di audit.
6. **Chat assistente**: pannello laterale per domande e comandi.

### 11.2 Principi di design

- Poche informazioni per volta, le più importanti in alto.
- Codice colore coerente per priorità (alta, media, bassa).
- Ogni azione dell'AI è sempre visibile, spiegata e annullabile.
- Stile curato e riconoscibile, in linea con il nome del team DRAFT PUNK (premio migliore grafica).

## 12. Sicurezza e privacy

| Area | Misura |
| --- | --- |
| Dati MVP | Solo dati simulati, nessun dato reale di persone |
| Segreti | Chiavi API in variabili d'ambiente lato server |
| Trasmissione e archiviazione | TLS in transito, cifratura a riposo (enterprise) |
| Accessi | Autenticazione, RBAC e principio del minimo privilegio |
| Dati verso l'LLM | Minimizzazione e mascheramento di dati sensibili; provider senza training sui dati |
| Auditabilità | Log immutabile di tutte le azioni dell'agente |
| GDPR | Base giuridica, informativa, diritto di accesso e cancellazione, data residency UE, DPIA in fase enterprise |
| Rischi AI | Validazione dell'output, conferma umana per azioni sensibili, difesa da prompt injection |

## 13. Piano di realizzazione della demo (entro le 14:00)

| Fascia | Attività | Output |
| --- | --- | --- |
| Fase 1 | Setup progetto Next.js, struttura cartelle, creazione del JSON con 20–30 email simulate (VIP, newsletter, spam, richieste meeting, thread con task, allegati) | Repo e dati pronti |
| Fase 2 | API di analisi con LLM, schema di output e validazione; pre-calcolo dei risultati come fallback | Classificazione funzionante |
| Fase 3 | Interfaccia Daily Briefing, inbox, dettaglio email con bozze e pulsanti di approvazione | Demo navigabile |
| Fase 4 | Dashboard task, monitoraggio scadenze, pannello di autonomia, audit log | Funzioni complete dell'MVP |
| Fase 5 | Rifinitura grafica, prove della demo, slide e script della presentazione | Prototipo e presentazione pronti |

Regola: la demo funzionante viene **congelata** con congruo anticipo rispetto alle 14:00, per lasciare tempo alle prove di presentazione.

## 14. Roadmap e stima dei costi (da MVP a enterprise)

Le cifre sono stime indicative basate su ipotesi, da validare.

| Fase | Durata indicativa | Contenuto | Costo indicativo |
| --- | --- | --- | --- |
| 0. MVP hackathon | 1 giorno | Prototipo con dati simulati e LLM via API | Trascurabile (crediti API e hosting gratuito) |
| 1. Pilota | 2–3 mesi | Integrazione reale con un provider di posta e calendario, autenticazione, un cliente pilota | 40.000–80.000 € |
| 2. Prodotto beta | 3–4 mesi | Multi-utente, cartelle e regole, allegati reali, chat, dashboard task, osservabilità | 100.000–180.000 € |
| 3. Enterprise | 4–6 mesi | SSO, multi-tenant, RBAC, conformità GDPR e certificazioni (es. ISO 27001), SLA, integrazioni Teams/Slack/CRM | 200.000–350.000 € |

Costi ricorrenti da considerare: consumo di token dell'LLM, cloud, monitoraggio, supporto e sicurezza. Stima iniziale del costo AI per utente: da pochi euro a poche decine di euro al mese, in base al volume di email, da misurare nel pilota.

## 15. Modello di business

### 11.1 Proposta di valore

Un assistente che fa risparmiare tempo ai manager, riduce il rischio di perdere comunicazioni critiche e rende l'AI controllabile grazie ai limiti di autonomia trasparenti.

### 15.1 Modello SaaS

| Piano | Destinatario | Prezzo indicativo |
| --- | --- | --- |
| Starter | Singolo manager / professionista | 19–29 € al mese per utente |
| Team | Team e PMI | 39–59 € al mese per utente |
| Enterprise | Grandi aziende | Su contratto: licenza annuale, SSO, SLA, deployment dedicato |

### 15.2 Analisi ROI (esempio)

Ipotesi: un manager dedica 2 ore al giorno alla posta e l'assistente ne fa risparmiare il 30%.

- Tempo recuperato: circa 0,6 ore al giorno, cioè circa 12 ore al mese.
- Con un costo orario aziendale di 50 €, il valore è di circa 600 € al mese per manager.
- Con un costo di licenza di 50 € al mese, il ritorno è di circa 12 volte il costo.

Benefici non monetari: meno scadenze perse, risposte più rapide ai clienti top, minore stress e migliore tracciabilità.

### 15.3 Adozione aziendale

1. Pilota gratuito o a basso costo con un team dirigente.
2. Misurazione del tempo risparmiato e delle scadenze rispettate.
3. Estensione ai reparti commerciale e customer care.
4. Contratto enterprise con integrazioni e supporto dedicato.

### 15.4 Go-to-market e rischi

- Canali: vendita diretta a PMI e direzioni aziendali, partner IT, marketplace dei provider di posta.
- Concorrenza: assistenti AI integrati nei grandi provider di posta; differenziazione su autonomia trasparente, audit e personalizzazione per ruolo.
- Rischi: fiducia e privacy, errori dell'AI, costi dei token, dipendenza dal provider LLM.

## 16. Rischi tecnici e mitigazioni

| Rischio | Impatto | Mitigazione |
| --- | --- | --- |
| L'API AI non risponde o è lenta durante la demo | Alto | Risultati pre-calcolati come fallback |
| Output dell'LLM non valido | Medio | Schema JSON, validazione e un nuovo tentativo |
| Classificazione errata di una email cruciale | Alto | Lista VIP, soglia di confidenza, revisione umana |
| Prompt injection nei contenuti delle email | Alto | Contenuto trattato come dati, nessuna esecuzione di istruzioni |
| Tempo insufficiente | Alto | Priorità Must/Should, congelamento della demo in anticipo |
| Costi dei token troppo alti in produzione | Medio | Modello piccolo per la classificazione, cache, elaborazione a batch |

## 17. Collegamento con i deliverable per la giuria

| Deliverable richiesto | Dove è coperto in questo documento |
| --- | --- |
| Prototipo e interfaccia grafica | Sezioni 11 e 13 |
| Architettura e infrastruttura tecnica | Sezioni 7, 8, 9, 10 e 12 |
| Roadmap di sviluppo e stima dei costi | Sezione 14 |
| Modello di business e commercializzazione | Sezione 15 |

## 18. Criteri di accettazione dell'MVP

- Il Daily Briefing mostra email urgenti, task, scadenze e digest newsletter a partire dal JSON simulato.
- Le email VIP risultano sempre in cima con motivazione.
- Newsletter e spam sono identificate e riassunte a parte.
- Per una richiesta di meeting viene generata una bozza di invito approvabile.
- Da un thread viene estratta una checklist con owner e scadenze.
- Le risposte mancanti generano un avviso o un sollecito.
- Il pannello di autonomia modifica realmente il comportamento dell'agente e ogni azione compare nel registro di audit.
- La demo funziona con l'API AI e, in caso di problemi, con il fallback.

## 19. Assunzioni e punti aperti

- Le stime di costi, prezzi e ROI sono indicative e vanno validate con dati reali.
- Il provider LLM da usare per la demo va scelto dal team in base ai crediti disponibili.
- Da definire: lista VIP di esempio, numero di email simulate e scenari da mostrare in presentazione.
- Il formato «.trd» è stato interpretato come **Technical Requirements Document**.
