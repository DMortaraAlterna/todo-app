# Analisi tecnica: Todo App

**Stato:** proposta in attesa di validazione.

## Obiettivo e perimetro

Realizzare un'applicazione locale per gestire una lista di TODO. L'utente può
creare, modificare ed eliminare elementi, cercarli, filtrarli e consultarli
tramite una lista paginata.

L'applicazione è destinata a un singolo utente, non richiede autenticazione e
prevede una sola istanza backend. Priorità, scadenze e funzionalità multiutente
non sono incluse.

## Modello dei dati

| Campo | Tipo | Regole |
| --- | --- | --- |
| Id | Identificativo | Generato dal sistema, univoco e stabile. |
| Title | Testo su una riga | Obbligatorio, massimo 200 caratteri. Gli spazi iniziali e finali sono rimossi; un valore contenente solo spazi non è valido. |
| Description | Testo multilinea | Facoltativa, massimo 2.000 caratteri. |
| Status | Valore enumerato | `Todo`, `Doing` o `Done`; inizializzato automaticamente a `Todo` alla creazione. |
| Creation Date | Data e ora | Generata automaticamente alla creazione, non modificabile; memorizzata in UTC e visualizzata nell'ora locale del browser. |

## Funzionalità

- Visualizzazione della lista ordinata per data di creazione decrescente, con
  l'identificativo come criterio secondario stabile.
- Creazione con stato iniziale `Todo` e modifica di titolo, descrizione e stato,
  con validazione esplicita.
- Eliminazione con richiesta di conferma.
- Ricerca testuale su titolo e descrizione, senza distinzione tra maiuscole e
  minuscole.
- Filtro per intervallo della data di creazione, inclusivo per entrambe le date
  selezionate nel fuso orario locale del browser.
- Filtro per stato, combinabile con ricerca e filtro per data.
- Paginazione di 10 elementi per pagina. Dopo un'eliminazione, se la pagina
  corrente non è più valida, l'interfaccia torna a una pagina valida.
- Gestione esplicita di caricamento, assenza di risultati ed errori.

## Architettura

### Frontend

- React e TypeScript, con Vite 8 e struttura organizzata per funzionalità.
- Interfaccia in italiano; termini tecnici e nomi utilizzati nello sviluppo in
  inglese.
- Accesso ai dati esclusivamente tramite API backend.
- Conversione delle date per visualizzazione e filtri nel fuso orario locale
  del browser. Per il filtro, i confini locali vengono convertiti in UTC,
  tenendo conto dei cambi di offset, e il limite superiore viene inviato come
  istante esclusivo corrispondente all'inizio del giorno successivo.
- Pacchetti selezionati durante lo sviluppo nelle versioni più recenti
  compatibili con Vite 8.

### Backend

- .NET 10 con Minimal API.
- Clean Architecture e organizzazione per funzionalità.
- Mediator e CQRS per separare comandi e query.
- Repository per isolare i casi d'uso dalla persistenza.
- Binding locale, senza esposizione pubblica prevista.

### Persistenza

I dati sono conservati localmente in file JSON gestiti dal backend. Le scritture
devono essere coordinate e protette da aggiornamenti parziali. Errori di
lettura o scrittura e dati JSON malformati devono essere segnalati
esplicitamente; non devono essere sostituiti silenziosamente da una lista
vuota. Questa soluzione è progettata per una sola istanza backend.

## Contratto API proposto

| Metodo e percorso | Funzione |
| --- | --- |
| `GET /api/todos` | Restituisce gli elementi filtrati e paginati, con numero di pagina e totale. Accetta ricerca testuale, stato e limiti UTC dell'intervallo. |
| `POST /api/todos` | Crea un elemento e ne assegna identificativo, data di creazione e stato iniziale `Todo`. |
| `PUT /api/todos/{id}` | Modifica titolo, descrizione e stato, preservando la data di creazione. |
| `DELETE /api/todos/{id}` | Elimina un elemento. |

L'API distingue le risposte per dati non validi, elemento inesistente ed
errori di archiviazione. Ricerca, filtro, ordinamento e paginazione sono
eseguiti sul backend; il totale si riferisce ai risultati filtrati prima della
paginazione.

## Verifica

- Test mirati per validazione e operazioni di creazione, modifica ed
  eliminazione, inclusi stato iniziale e valori di stato non validi.
- Test per ricerca, filtro dello stato e delle date, inclusi i confini e i
  cambi di offset, ordinamento stabile e paginazione.
- Test di persistenza, inclusi errori di lettura e scrittura e file malformati.
- Verifica dell'applicazione in esecuzione e della console, senza errori o
  avvisi.

## Validazione

L'analisi deve essere approvata dall'utente prima di iniziare lo sviluppo.
