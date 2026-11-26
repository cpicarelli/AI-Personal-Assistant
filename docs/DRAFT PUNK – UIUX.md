# DRAFT PUNK – Stand By Me

**Documento UI/UX Design · AI Personal Assistant per la gestione delle email**

Team DRAFT PUNK · Traccia 3 "Stand By Me" · Versione MVP per la demo

## 1. Sintesi del design

**Stand By Me** è un assistente personale intelligente per manager che ricevono decine o centinaia di email al giorno. Smista la posta, individua ciò che conta davvero, trasforma i thread in azioni, propone risposte e bozze di appuntamento e ricorda le scadenze, sempre entro limiti di autonomia che l'utente decide e può vedere.

**Promessa di prodotto:** *"Apri una sola schermata e sai cosa fare oggi."*

**Idea guida del design:** il manager non deve leggere la casella, deve *decidere*. L'interfaccia è quindi costruita attorno al **Daily Briefing**: una vista unica, ordinata per priorità, in cui ogni email è già classificata, riassunta e accompagnata da un'azione suggerita da approvare con un clic.

### Obiettivi UX

- **Ridurre il tempo di triage**: dal leggere tutto al decidere in meno di 5 minuti.
- **Zero comunicazioni cruciali perse**: clienti top, CEO e scadenze sono sempre in evidenza.
- **Fiducia**: l'utente vede cosa ha fatto l'AI, perché, e può annullare.
- **Controllo**: i limiti di autonomia dell'agente sono parametri chiari e modificabili.
- **Demo-ready**: un prototipo snello e navigabile con dati simulati in JSON.

### Fuori ambito per l'MVP

Integrazione reale con server di posta, autenticazione aziendale, notifiche push native. Tutto viene simulato con dati JSON e mostrato come flusso nel prototipo.

## 2. Utenti e scenari

### Persona primaria: Marco, Direttore Commerciale

- 45 anni, 120–200 email al giorno, 6–8 riunioni a settimana.
- Teme di perdere una mail di un cliente chiave o una scadenza contrattuale.
- Usa spesso il telefono tra una riunione e l'altra e vuole decidere in pochi secondi.
- Non si fida di un'AI che agisce di nascosto: vuole poter spiegare e correggere.

### Persona secondaria: Giulia, Assistente di direzione

- Gestisce la casella di più manager, assegna task, monitora risposte mancanti.
- Ha bisogno della checklist condivisa e dei task con owner chiari.

### Scenari chiave

1. **Inizio giornata:** Marco apre il Daily Briefing e vede 3 email urgenti, 2 scadenze oggi e 14 newsletter già riassunte.
2. **Richiesta di meeting:** arriva una mail di un cliente top; l'assistente propone una bozza d'invito, Marco approva.
3. **Thread lungo:** l'assistente estrae 4 task con owner e scadenza e li inserisce nella checklist.
4. **Risposta mancante:** dopo 48 ore senza risposta l'assistente propone un sollecito.
5. **Fine giornata:** arriva il digest delle newsletter e la sintesi di ciò che è rimasto aperto.

## 3. Principi di design

1. **Priorità prima di tutto.** L'ordine visivo riflette l'importanza reale, non la data di arrivo.
2. **Un'azione suggerita per ogni elemento.** Ogni card propone il passo successivo (Rispondi, Pianifica, Delega, Archivia).
3. **L'AI è trasparente.** Ogni decisione mostra il motivo ("Cliente Top · menzione di scadenza") e il livello di confidenza.
4. **Approva, non scrivere.** Bozze di risposta e inviti sono pronti; l'utente modifica solo se serve.
5. **Tutto è annullabile.** Ogni azione automatica ha *Annulla* e compare nel registro attività.
6. **Calma visiva.** Pochi colori, il colore è usato solo per la priorità e lo stato.
7. **Mobile-first nel pensiero, desktop nella demo.** Le card funzionano anche a 390 px.

## 4. Architettura dell'informazione

### Mappa di navigazione

```
Stand By Me
├── Daily Briefing (home)
│   ├── Priorità del giorno
│   ├── Scadenze e risposte mancanti
│   ├── Meeting da pianificare
│   └── Digest newsletter
├── Posta (cartelle predefinite)
│   ├── Clienti Top · CEO
│   ├── Operativo
│   ├── Newsletter
│   └── Spam
├── Task e Checklist (per owner)
├── Calendario (bozze d'invito)
├── Chat con l'assistente
├── Registro attività
└── Impostazioni
    ├── Autonomia dell'agente
    ├── Clienti e contatti VIP
    ├── Cartelle e regole
    └── Privacy e dati
```

### Navigazione

- **Desktop:** barra laterale sinistra con 6 voci principali, pannello dettaglio a destra.
- **Mobile:** barra a tab in basso (Briefing, Posta, Task, Chat) e menu per il resto.
- **Scorciatoie:** `A` approva, `E` modifica, `S` posticipa, `/` apre la chat.

## 5. Mappa feature → schermata

| Feature richiesta | Dove vive nell'interfaccia |
| --- | --- |
| Identificazione newsletter e spam | Etichette sulle card, cartelle Newsletter e Spam, digest di fine giornata |
| Prioritizzazione clienti importanti | Sezione Priorità del giorno, badge VIP, ordinamento per punteggio |
| Estrazione task con owner e dashboard checklist | Schermata Task e Checklist, task estratti nel dettaglio email |
| Monitoraggio scadenze | Widget Scadenze, solleciti proposti, indicatori di tempo trascorso |
| Ricezione mail e proposta risposta | Pannello dettaglio con bozza di risposta e toni selezionabili |
| Aggiunta al calendario | Card Meeting rilevato con bozza d'invito e conferma |
| Suddivisione in cartelle predefinite | Posta con cartelle e spostamento automatico spiegato |
| Analisi e riassunto allegati | Blocco Allegati nel dettaglio con sintesi e punti chiave |
| Creazione chat | Pannello Chat con l'assistente, richiamabile ovunque |
| Limiti di autonomia trasparenti | Impostazioni › Autonomia e Registro attività |
| Privacy | Impostazioni › Privacy, indicatori sui dati trattati, modalità demo con dati simulati |

## 6. Flussi principali

### Flusso A – Triage mattutino

1. L'utente apre il **Daily Briefing**.
2. Legge il riepilogo in alto (3 urgenti, 2 scadenze oggi, 1 meeting da pianificare).
3. Apre la prima card urgente, legge il riassunto in 2 righe.
4. Sceglie **Invia risposta** (bozza AI), **Modifica** o **Posticipa**.
5. La card passa a Gestito e il contatore si aggiorna.

### Flusso B – Richiesta di meeting

1. L'assistente riconosce una richiesta di incontro in una mail.
2. Nel Briefing compare la card Meeting rilevato con data, ora e partecipanti.
3. L'utente controlla la **bozza d'invito** e conferma.
4. L'evento entra nel calendario e viene proposta una risposta di conferma.

### Flusso C – Da thread a checklist

1. L'utente apre un thread lungo.
2. Clicca **Estrai task** o l'assistente li propone da solo.
3. Compare l'elenco dei task con **owner**, **scadenza** e frase originale citata.
4. L'utente conferma o corregge e i task entrano nella dashboard.

### Flusso D – Sollecito di risposta mancante

1. Una mail inviata non riceve risposta entro la soglia impostata (es. 48 ore).
2. L'avviso compare nel widget Scadenze.
3. L'assistente propone un sollecito cortese; l'utente approva o ignora.

### Flusso E – Impostazione dell'autonomia

1. Impostazioni › Autonomia dell'agente.
2. Per ogni tipo di azione l'utente sceglie il livello: **Suggerisci**, **Chiedi conferma**, **Agisci da solo**.
3. Un'anteprima mostra un esempio concreto di cosa cambierà.

## 7. Schermate e wireframe

### 7.1 Daily Briefing (home)

Obiettivo: dare in una sola vista lo stato della giornata e le decisioni da prendere.

```
┌──────────────────────────────────────────────────────────────┐
│ ☰  Stand By Me             Buongiorno Marco      🔍  💬  👤  │
├────────────┬─────────────────────────────────────────────────┤
│ Briefing   │  Oggi, giovedì 26 novembre                      │
│ Posta      │  ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐        │
│ Task       │  │ 3     │ │ 2     │ │ 1     │ │ 14    │        │
│ Calendario │  │urgenti│ │scad.  │ │meeting│ │newsl. │        │
│ Chat       │  └───────┘ └───────┘ └───────┘ └───────┘        │
│ Registro   │                                                 │
│ Impostaz.  │  PRIORITÀ DEL GIORNO                            │
│            │  ┌────────────────────────────────────────────┐ │
│ Autonomia: │  │ 🔴 CEO · Rossi SpA            09:12        │ │
│ ● Conferma │  │ Chiede conferma del contratto entro le 17  │ │
│            │  │ Perché qui: cliente Top + scadenza oggi    │ │
│            │  │ [Rispondi con bozza] [Modifica] [Posticipa]│ │
│            │  └────────────────────────────────────────────┘ │
│            │  ┌────────────────────────────────────────────┐ │
│            │  │ 🟠 Cliente Top · Bianchi Srl   08:40       │ │
│            │  │ Richiede incontro la prossima settimana    │ │
│            │  │ [Crea invito] [Rispondi] [Delega]          │ │
│            │  └────────────────────────────────────────────┘ │
│            │  SCADENZE E RISPOSTE MANCANTI                   │
│            │  ⏰ Offerta Verdi – scade domani                │
│            │  ✉ Nessuna risposta da Neri (3 giorni) [Sollecita]│
│            │  DIGEST NEWSLETTER (14)           [Leggi ▾]      │
└────────────┴─────────────────────────────────────────────────┘
```

**Elementi:** riepilogo a 4 contatori, card di priorità, widget scadenze, digest newsletter comprimibile, indicatore di autonomia sempre visibile nella barra laterale.

### 7.2 Dettaglio email

```
┌─────────────────────────────────┬────────────────────────────┐
│ Da: Rossi SpA · CEO             │ ASSISTENTE                 │
│ Oggetto: Conferma contratto     │ Riassunto                  │
│                                 │ Chiede conferma entro 17:00│
│ Testo originale…                │ Priorità: Urgente (96%)    │
│                                 │ Motivo: cliente Top        │
│ 📎 Contratto_v3.pdf             │ Task estratti (2)          │
│  Sintesi allegato: 12 pagine…   │ ☐ Verificare clausola 4    │
│                                 │ ☐ Firmare entro oggi       │
│                                 │ Bozza di risposta          │
│                                 │ Tono: [Formale|Cordiale]   │
│                                 │ [Invia] [Modifica] [Rigenera]│
└─────────────────────────────────┴────────────────────────────┘
```

### 7.3 Task e Checklist

- Vista per **owner** (colonne) o per **scadenza** (lista).
- Ogni task mostra: testo, owner, scadenza, email di origine (link), stato.
- Filtri: Miei, Del team, Scaduti, Oggi.
- Barra di avanzamento per giornata e per progetto.

### 7.4 Calendario e bozze d'invito

- Vista settimanale con eventi esistenti e **bozze** in stile tratteggiato.
- Card della bozza: titolo, partecipanti, orari alternativi proposti, testo dell'invito.
- Azioni: *Conferma e invia*, *Cambia orario*, *Scarta*.

### 7.5 Chat con l'assistente

- Pannello laterale richiamabile ovunque con `/`.
- Esempi di richieste: "Cosa è urgente oggi?", "Riassumi il thread con Rossi", "Prepara una risposta più breve".
- Le risposte mostrano le email o i task citati come chip cliccabili.
- Suggerimenti rapidi sotto il campo di testo.

### 7.6 Impostazioni › Autonomia dell'agente

```
Azione                         Livello
Classificare e spostare mail   ○ Suggerisci  ○ Chiedi  ● Da solo
Archiviare newsletter/spam     ○ Suggerisci  ○ Chiedi  ● Da solo
Bozze di risposta              ○ Suggerisci  ● Chiedi  ○ Da solo
Inviare risposte               ● Suggerisci  ○ Chiedi  ○ Da solo
Creare inviti di calendario    ○ Suggerisci  ● Chiedi  ○ Da solo
Inviare solleciti              ○ Suggerisci  ● Chiedi  ○ Da solo
```

Regole di sicurezza mostrate in chiaro: l'invio di risposte e inviti a destinatari esterni non è mai automatico nell'MVP. Ogni azione automatica finisce nel **Registro attività** con pulsante Annulla.

### 7.7 Registro attività

Elenco cronologico, ad esempio: 09:14 · Spostata in Newsletter · motivo: mittente in elenco newsletter · \[Annulla\]. Filtri per tipo di azione e livello di autonomia.

### 7.8 Privacy e dati

- Elenco di cosa viene letto (oggetto, corpo, allegati) e per quanto tempo.
- Interruttore per escludere mittenti o cartelle dall'analisi AI.
- Indicazione chiara che nella demo i dati sono simulati.

## 8. Design system

### 8.1 Palette

| Ruolo | Token | Valore | Uso |
| --- | --- | --- | --- |
| Primario | `--color-primary` | `#4F46E5` | Azioni principali, link, selezione |
| Primario scuro | `--color-primary-dark` | `#3730A3` | Hover, intestazioni |
| Accento | `--color-accent` | `#14B8A6` | Elementi AI, suggerimenti |
| Sfondo | `--color-bg` | `#F8FAFC` | Fondo applicazione |
| Superficie | `--color-surface` | `#FFFFFF` | Card e pannelli |
| Testo | `--color-text` | `#0F172A` | Testo principale |
| Testo secondario | `--color-muted` | `#64748B` | Metadati |
| Bordo | `--color-border` | `#E2E8F0` | Divisori |

### 8.2 Colori di priorità e stato

| Livello | Colore | Significato |
| --- | --- | --- |
| Urgente | `#DC2626` | CEO, clienti top con scadenza oggi |
| Alta | `#EA580C` | Clienti top, richieste con scadenza vicina |
| Media | `#2563EB` | Operativo ordinario |
| Bassa | `#64748B` | Informativo |
| Newsletter | `#7C3AED` | Riassunte a fine giornata |
| Spam | `#94A3B8` | Nascoste, recuperabili |
| Successo | `#16A34A` | Gestito, completato |

Il colore non è mai l'unico segnale: ogni livello ha anche **icona e testo**.

### 8.3 Tipografia

- **Font:** Inter (interfaccia), JetBrains Mono (valori tecnici e codici).
- Titolo pagina 28/36 semibold · Titolo sezione 20/28 semibold · Titolo card 16/24 medium · Testo 14/22 regular · Metadati 12/18 regular.

### 8.4 Spaziatura, forme, ombre

- Griglia base **8 px**: 4, 8, 12, 16, 24, 32, 48.
- Raggio: card 12 px, pulsanti 8 px, chip 999 px.
- Ombre leggere: card `0 1px 3px rgba(15,23,42,.08)`, elementi sollevati `0 8px 24px rgba(15,23,42,.12)`.

### 8.5 Componenti

| Componente | Varianti e stati |
| --- | --- |
| **Card email** | Urgente, alta, media, bassa; espansa e compatta; gestita |
| **Badge priorità** | Con icona e testo, 4 livelli |
| **Chip motivo** | Cliente Top, Scadenza oggi, Newsletter |
| **Indicatore di confidenza** | Barra o percentuale, con tooltip esplicativo |
| **Pulsanti** | Primario, secondario, testuale, distruttivo; stati hover, focus, disabilitato, caricamento |
| **Bozza AI** | Campo modificabile con etichetta Generato dall'AI, selettore tono, rigenera |
| **Task item** | Checkbox, owner con avatar, scadenza, link all'email |
| **Widget scadenza** | Normale, in arrivo, scaduta |
| **Selettore autonomia** | Tre livelli segmentati con anteprima di esempio |
| **Toast con Annulla** | Successo, errore, azione automatica eseguita |
| **Stato vuoto** | Illustrazione semplice e messaggio, es. Briefing completato |
| **Chat** | Messaggio utente, messaggio assistente, chip citazione, suggerimenti rapidi |

### 8.6 Iconografia e tono

- Icone a linea (set Lucide), 20 px, spessore 1.5.
- Le sezioni e gli elementi generati dall'AI hanno un piccolo simbolo ✦ in colore accento, usato in modo coerente.
- **Tono di voce:** chiaro, calmo, diretto, in italiano. Esempi: Bozza pronta, Vuoi che la invii?, Ho spostato 14 newsletter nel digest.

## 9. Fiducia, trasparenza e privacy nell'interfaccia

- **Spiegabilità:** ogni classificazione ha un link Perché? con i segnali usati (mittente VIP, parole chiave di scadenza, storico).
- **Confidenza:** sotto una soglia (es. 70%) l'assistente non agisce da solo e chiede conferma, indicandolo in modo esplicito.
- **Reversibilità:** pulsante Annulla per ogni azione e registro completo.
- **Autonomia visibile:** il livello corrente è sempre mostrato nella barra laterale.
- **Correzione:** l'utente può correggere una classificazione (ad esempio Non è spam); l'assistente conferma di aver imparato per i casi simili.
- **Privacy:** minimizzazione dei dati, controllo di mittenti ed esclusioni, indicazione di cosa viene inviato al modello.

## 10. Stati e casi limite

| Situazione | Comportamento dell'interfaccia |
| --- | --- |
| Caricamento del Briefing | Skeleton delle card, mai schermata vuota |
| Nessuna email urgente | Messaggio positivo e sintesi di cosa è stato gestito |
| Errore dell'AI | Messaggio chiaro, la mail resta visibile, azione manuale disponibile |
| Confidenza bassa | Badge Da verificare e richiesta di conferma |
| Email con allegato illeggibile | Avviso e link all'originale |
| Mittente sconosciuto con tono urgente | Segnalato come sospetto, nessuna azione automatica |
| Conflitto di calendario | La bozza mostra l'evento in conflitto e propone alternative |

## 11. Accessibilità e responsive

- Contrasto del testo conforme a **WCAG 2.1 AA** (minimo 4.5:1).
- Navigazione completa da tastiera, focus visibile, ordine logico.
- Etichette ARIA per badge, card e stati; il colore non è l'unico veicolo di significato.
- Aree di tocco di almeno 44 px.
- Rispetto della preferenza di movimento ridotto.
- **Breakpoint:** mobile 0–639 px (una colonna, tab in basso), tablet 640–1023 px (pannello dettaglio sovrapposto), desktop da 1024 px (barra laterale e dettaglio a due colonne).

## 12. Dati simulati per il prototipo

Il prototipo lavora con un file JSON, senza database. Struttura minima di un'email:

```json
{
  "id": "m-001",
  "from": { "name": "Luca Rossi", "company": "Rossi SpA", "role": "CEO", "vip": true },
  "subject": "Conferma contratto entro le 17",
  "body": "…",
  "receivedAt": "2026-11-26T09:12:00",
  "attachments": [{ "name": "Contratto_v3.pdf", "summary": "…" }],
  "ai": {
    "category": "cliente_top",
    "priority": "urgente",
    "confidence": 0.96,
    "reason": ["Cliente Top", "Scadenza oggi"],
    "summary": "Chiede conferma del contratto entro le 17.",
    "tasks": [{ "text": "Verificare clausola 4", "owner": "Marco", "due": "2026-11-26" }],
    "suggestedAction": "rispondi",
    "draftReply": "…"
  }
}
```

Si consiglia un set di circa **20–25 email** che coprano: CEO, clienti top, meeting, newsletter, spam, thread lunghi con task, mittente senza risposta e allegati.

## 13. Piano di realizzazione del prototipo

Prototipo snello (es. Next.js con API AI e dati JSON) per avere la demo funzionante entro le 14:00.

| Fase | Contenuto | Priorità |
| --- | --- | --- |
| 1 | Design token e layout base (barra laterale, intestazione) | Essenziale |
| 2 | **Daily Briefing** con card di priorità e contatori | Essenziale |
| 3 | Dettaglio email con riassunto, motivo, bozza di risposta | Essenziale |
| 4 | Task e checklist con owner | Essenziale |
| 5 | Impostazioni Autonomia con livelli | Molto utile |
| 6 | Bozza d'invito calendario | Molto utile |
| 7 | Chat con l'assistente | Se c'è tempo |
| 8 | Registro attività, Privacy | Se c'è tempo |

**Percorso di demo consigliato (3 minuti):** Briefing › apertura email del CEO › invio della bozza › card meeting con invito › estrazione task › cambio del livello di autonomia › registro con Annulla.

## 14. Come il design risponde ai criteri della giuria

| Criterio | Scelta di design |
| --- | --- |
| Prototipo e interfaccia grafica | Daily Briefing chiaro, design system coerente, flusso navigabile |
| Architettura e sicurezza | Trasparenza, autonomia configurabile, privacy visibili nell'interfaccia |
| Roadmap e costi | Schermate suddivise per priorità di sviluppo (sezione 13) |
| Modello di business | Metriche mostrate nel Briefing (tempo risparmiato, mail gestite) a supporto del ROI |
| Premio grafica | Palette sobria, tipografia curata, icone coerenti |
| Premio nome squadra | Identità visiva legata al gioco di parole DRAFT PUNK (simbolo ▶ e ✦) |
| Premio sinergia | Un'unica storia di demo, dallo scenario del manager alla soluzione |

## 15. Prossimi passi

1. Validare la struttura e le schermate con il team.
2. Realizzare i wireframe in Figma partendo dalle schermate della sezione 7.
3. Preparare il file JSON con 20–25 email simulate.
4. Implementare Briefing, Dettaglio e Task nel prototipo.
5. Provare il percorso di demo almeno due volte prima della presentazione.
