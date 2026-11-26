# DRAFT PUNK – Product Requirements Document (PRD)

**Prodotto:** Stand By Me – AI Personal Assistant per la gestione delle email **Team:** DRAFT PUNK **Contesto:** Challenge / Hackathon – Traccia 3 "Stand By Me (Ben E. King)" **Versione:** 1.0 (MVP) **Data:** 26 novembre 2026

---

## 1. Sintesi esecutiva

**Stand By Me** è un assistente personale intelligente per manager che smista le email in arrivo, assegna priorità, estrae task operativi, genera bozze di appuntamenti e ricorda le scadenze. Tutto avviene con **limiti di autonomia trasparenti e configurabili**: l'agente propone, l'utente decide quanto delegare.

L'interfaccia centrale è il **Daily Briefing**: una vista unica in cui il manager vede in pochi secondi cosa è urgente, cosa può aspettare e cosa è già stato gestito.

**Obiettivo dell'MVP:** una demo funzionante entro le 14:00, basata su un database simulato di email aziendali in JSON, un LLM per classificazione e generazione di risposte e un prototipo snello (es. Next.js + API AI).

---

## 2. Contesto e problema

I manager ricevono decine o centinaia di email al giorno. Il rischio è doppio:

- **perdere comunicazioni cruciali** (clienti top, CEO, richieste di decisione);
- **perdere scadenze e risposte attese**, con impatto su relazioni e business.

Le soluzioni attuali (filtri, regole manuali, cartelle) richiedono manutenzione costante e non capiscono il contenuto: non distinguono una richiesta urgente da una newsletter, né trasformano un thread in azioni concrete.

---

## 3. Obiettivi e metriche di successo

| Obiettivo | Metrica | Target MVP |
| --- | --- | --- |
| Ridurre il tempo di triage della casella | Minuti giornalieri dedicati allo smistamento | Riduzione stimata ≥ 50% (da validare in demo) |
| Non perdere comunicazioni critiche | % email di clienti top/CEO correttamente prioritizzate | ≥ 90% sul dataset simulato |
| Non perdere scadenze | % scadenze rilevate e monitorate | ≥ 90% sul dataset simulato |
| Trasformare email in azioni | % thread con task estratti correttamente | ≥ 80% |
| Fiducia nell'agente | Azioni dell'agente sempre visibili e annullabili | 100% |

Le soglie sono obiettivi di progetto per la demo, non risultati già misurati.

---

## 4. Utenti target

**Persona primaria – Il manager sovraccarico** CEO, responsabile di area o account manager con molte relazioni esterne e interne. Vuole decidere in fretta, non perdere nulla di importante e mantenere il controllo su ciò che l'assistente fa a suo nome.

**Persona secondaria – Il team / assistente** Chi riceve i task assegnati dall'estrazione automatica e deve poterli seguire in una checklist condivisa.

---

## 5. Ambito del prodotto

### 5.1 Funzionalità (dalla traccia e dalle richieste del team)

**Core (da realizzare nell'MVP)**

1. **Identificazione newsletter e spam** – classificazione automatica; le newsletter vengono riassunte a fine giornata.
2. **Prioritizzazione email da clienti importanti** – priorità alta per clienti top e CEO, con elenco di contatti VIP configurabile.
3. **Estrazione task con assegnazione agli owner** – conversione dei thread in checklist di Call to Action operativi, con proposta di owner e scadenza; vista dashboard con checklist.
4. **Monitoraggio scadenze** – rilevamento di date e deadline nel testo, solleciti automatici e avvisi sulle risposte mancanti.
5. **Ricezione mail e proposta di testo di risposta** – bozza di risposta generata dall'LLM, sempre modificabile prima dell'invio.
6. **Aggiunta al calendario** – per le richieste di meeting ricevute via email, bozza automatica d'invito.
7. **Parametri trasparenti per i limiti di autonomia** – pannello in cui l'utente imposta cosa l'agente può fare da solo, cosa deve proporre e cosa gli è vietato.
8. **Privacy** – gestione dei dati sensibili e trasparenza su cosa viene inviato al modello (vedi sezione 9).

**Estensioni (se il tempo lo consente / roadmap)**

9. **Suddivisione delle mail in cartelle predefinite** (es. Clienti, Interni, Amministrazione, Newsletter).
10. **Analisi e riassunto dei documenti in allegato.**
11. **Creazione chat** – conversazione con l'assistente sulle proprie email ("Cosa devo rispondere oggi?", "Riassumi il thread con il cliente X").

### 5.2 Fuori ambito per l'MVP

- Connessione a caselle email reali (Gmail/Outlook) e invio effettivo di messaggi.
- Autenticazione utenti e multi-tenancy.
- Fine-tuning di un modello dedicato.
- App mobile nativa.

---

## 6. Requisiti funzionali

| ID | Requisito | Priorità |
| --- | --- | --- |
| RF-01 | Il sistema legge le email da un file JSON simulato e le mostra in elenco. | Must |
| RF-02 | Ogni email riceve una classificazione: cliente VIP / interna / richiesta di meeting / newsletter / spam / altro. | Must |
| RF-03 | Ogni email riceve un livello di priorità (alta, media, bassa) con una breve motivazione leggibile. | Must |
| RF-04 | Le email di clienti top e CEO sono sempre in cima al Daily Briefing. | Must |
| RF-05 | Le newsletter sono raggruppate e riassunte in un'unica sezione di fine giornata. | Must |
| RF-06 | Dai thread vengono estratti task con descrizione, owner proposto e scadenza (se presente). | Must |
| RF-07 | I task sono mostrati in una checklist spuntabile, filtrabile per owner. | Must |
| RF-08 | Le scadenze rilevate sono mostrate con avvisi (in scadenza, scaduto, risposta mancante). | Must |
| RF-09 | Per ogni email rilevante il sistema propone una bozza di risposta modificabile. | Must |
| RF-10 | Per le richieste di meeting il sistema genera una bozza di invito con data, ora e partecipanti. | Should |
| RF-11 | Un pannello Autonomia permette di impostare, per tipo di azione, il livello: "Solo suggerisci", "Chiedi conferma", "Agisci in autonomia". | Must |
| RF-12 | Un registro delle azioni mostra cosa ha proposto o fatto l'agente e permette di annullare. | Should |
| RF-13 | Le email possono essere assegnate a cartelle predefinite. | Could |
| RF-14 | Gli allegati simulati possono essere riassunti. | Could |
| RF-15 | Chat con l'assistente sul contenuto delle email. | Could |

---

## 7. Requisiti non funzionali

- **Semplicità di setup:** nessun database o configurazione complessa; dati in JSON locale.
- **Prestazioni:** classificazione e briefing mostrati con indicatori di caricamento; risposta attesa nell'ordine di pochi secondi per email nella demo.
- **Trasparenza:** ogni classificazione o decisione dell'AI è accompagnata da una motivazione.
- **Controllo umano:** nessuna azione irreversibile (invio, cancellazione) senza conferma, salvo diversa impostazione esplicita dell'utente.
- **Privacy:** dati simulati nell'MVP; in produzione, minimizzazione dei dati verso il modello e conformità al GDPR.
- **Accessibilità e usabilità:** contrasto adeguato, navigazione da tastiera, layout leggibile.

---

## 8. Esperienza utente e interfaccia (Daily Briefing)

### 8.1 Schermate dell'MVP

1. **Daily Briefing (home)**
   - Riepilogo in alto: n. email nuove, n. urgenti, n. task aperti, n. scadenze vicine.
   - Sezione "Da gestire ora": email prioritarie (clienti top/CEO, richieste di decisione) con azione rapida (Rispondi / Aggiungi al calendario / Crea task).
   - Sezione "Scadenze e risposte mancanti".
   - Sezione "Newsletter del giorno" con riassunto unico.
2. **Dettaglio email**
   - Testo originale, classificazione e motivazione, bozza di risposta, task estratti, eventuale invito calendario.
3. **Dashboard Task**
   - Checklist per owner, stato, scadenza.
4. **Pannello Autonomia**
   - Livelli di autonomia per azione, lista VIP, regole sulle newsletter.
5. **(Estensione) Chat con l'assistente.**

### 8.2 Linee guida di design (design system minimo)

- **Gerarchia visiva chiara:** priorità comunicata con colore **e** etichetta testuale (mai solo colore).
- **Componenti riutilizzabili:** card email, badge di priorità, badge di categoria, checklist item, banner di scadenza, toggle di autonomia.
- **Token di design:** palette coerente con l'identità del team (nome e grafica sono oggetto di premi), tipografia leggibile, spaziature uniformi.
- **Stati:** ogni componente prevede stato normale, hover, caricamento, errore e vuoto.
- **Tono:** professionale ma rassicurante; l'agente si presenta come assistente che propone, non che decide.

---

## 9. Architettura (sintesi)

Il dettaglio è nel documento tecnico dedicato; qui i punti rilevanti per il prodotto.

**Stack MVP proposto**

- **Frontend e API:** Next.js (React + TypeScript) con route API.
- **Dati:** file JSON con email, contatti VIP, allegati simulati.
- **Motore AI:** LLM tramite API, con prompt strutturati che restituiscono JSON (categoria, priorità, motivazione, task, scadenze, bozza di risposta).
- **Stato:** gestito in memoria / localStorage per la demo.

**Flusso**

1. Caricamento delle email dal JSON.
2. Per ogni email, chiamata all'LLM per classificazione, priorità, estrazione task e scadenze.
3. Aggregazione dei risultati nel Daily Briefing.
4. Generazione on-demand di bozze di risposta e inviti.
5. Applicazione delle regole di autonomia prima di qualunque azione.

**Sicurezza e privacy**

- Nessun dato reale nell'MVP.
- Chiavi API solo lato server, mai nel client.
- In produzione: cifratura in transito e a riposo, minimizzazione dei dati inviati all'LLM, registro di audit, scelta di regione e fornitore conformi al GDPR, politiche di non-retention dei dati verso il fornitore del modello.

---

## 10. Roadmap (da MVP a prodotto enterprise)

| Fase | Contenuto |
| --- | --- |
| **MVP (hackathon)** | Dati simulati, Daily Briefing, classificazione, task, scadenze, bozze di risposta, pannello Autonomia. |
| **Fase 1 – Beta** | Integrazione con Gmail/Microsoft 365, autenticazione, invio reale con conferma, cartelle e allegati. |
| **Fase 2 – Prodotto** | Chat assistente, calendario reale, apprendimento delle preferenze dell'utente, notifiche. |
| **Fase 3 – Enterprise** | Multi-tenant, SSO, ruoli e permessi, audit e conformità, deployment dedicato, integrazioni CRM. |

La stima dettagliata di tempi e budget è nel documento Roadmap e Costi; le cifre vanno definite dal team e non sono incluse qui per evitare numeri non verificati.

---

## 11. Modello di business (sintesi)

- **Modello:** SaaS in abbonamento per utente/mese, con piani Individuale, Team ed Enterprise.
- **Proposta di valore:** tempo risparmiato sul triage, meno comunicazioni e scadenze perse, maggiore controllo grazie all'autonomia configurabile.
- **Valutazione del ROI:** confronto tra il costo della licenza e il valore del tempo recuperato per manager; i valori vanno stimati con ipotesi esplicite nel documento di business.
- **Adozione aziendale:** pilot con un team ristretto, poi estensione a reparto e azienda.

---

## 12. Rischi e mitigazioni

| Rischio | Mitigazione |
| --- | --- |
| L'LLM classifica male un'email critica | Motivazione visibile, correzione da parte dell'utente, VIP list deterministica come regola prioritaria |
| Eccesso di autonomia dell'agente | Default "Solo suggerisci", conferma esplicita, registro azioni annullabili |
| Privacy dei dati aziendali | Minimizzazione, cifratura, fornitore conforme, opzione di deployment dedicato |
| Tempi stretti dell'hackathon | Ambito MVP ridotto, dati simulati, funzionalità Could solo se avanza tempo |
| Risposte lente dell'API AI | Pre-calcolo dei risultati sul dataset di demo e caricamento progressivo |

---

## 13. Criteri di accettazione dell'MVP

- Il Daily Briefing si carica dal dataset simulato e mostra priorità, scadenze, task e newsletter riassunte.
- Le email di clienti top e CEO appaiono sempre in evidenza.
- Per ogni email rilevante è disponibile una bozza di risposta modificabile.
- Una richiesta di meeting produce una bozza d'invito.
- Il pannello Autonomia modifica realmente il comportamento dell'agente (es. proposta vs azione).
- La demo è funzionante entro le 14:00, con tempo per provare presentazione e prototipo.

---

## 14. Allineamento con i deliverable per la giuria

| Deliverable | Dove è coperto |
| --- | --- |
| Prototipo e interfaccia grafica | Sezione 8 e prototipo Next.js |
| Architettura e infrastruttura tecnica | Sezione 9 e documento tecnico |
| Roadmap e stima dei costi | Sezione 10 e documento Roadmap e Costi |
| Modello di business e commercializzazione | Sezione 11 e documento di business |

---

## 15. Domande aperte per il team

- Quali due o tre funzionalità Could entrano nella demo (cartelle, allegati o chat)?
- Quale LLM e quale API useremo, e con quali limiti di velocità?
- Chi presenta quale parte, per puntare ai premi di sinergia e affiatamento?
- Quali ipotesi usare per prezzi e ROI nel modello di business?
