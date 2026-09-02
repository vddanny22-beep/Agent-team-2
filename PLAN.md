# Bouwplan: Planningssysteem Plaagdierbeheersing (v1)

Status: klaar voor implementatie door Agent 2 (Coder), onder voorbehoud van bevestiging van de
open aannames aan het einde van dit document.

## 1. Doel en scope v1

Een centraal dispatch-planningssysteem voor een plaagdierbeheersingsbedrijf met ~12
buitendienst-medewerkers en ~2000 klanten/contracten. Een planner wijst bezoeken en losse jobs
toe aan medewerkers; medewerkers zien en voeren hun dagplanning uit via een mobiele/PWA-app. Het
systeem doet **geen** VRP-route-optimalisatie, maar geeft **suggesties** voor een logische
dagindeling (postcodeclustering + achterstand-prioritering), die de planner of medewerker kan
overnemen of aanpassen.

### Expliciet buiten scope v1
- Facturatie / financiële administratie.
- Klantportaal (self-service voor klanten).
- Wettelijke behandelregistratie / middelgebruik / compliance-rapportage van uitgevoerd werk.
- Geautomatiseerde e-mail-intake / parsing / AI-extractie van jobs uit e-mail.
- Volledige route-optimalisatie (VRP, reistijdmatrix, live navigatie).
- Dynamisch herverdelen van postcodegebieden over medewerkers (blijft handmatig CRUD-beheer).
- Google Calendar-sync (bezoeken als agenda-item) — bevestigd buiten scope v1, mogelijke latere
  uitbreiding. Google Workspace SSO voor inloggen zit wél in v1 (zie §4, bevestigd door gebruiker).

## 2. Rollen

| Rol | Rechten / functionaliteit |
|---|---|
| **Planner/Manager** | Klanten, contracten, jobs, medewerkers en postcodegebied-toewijzingen beheren (CRUD). Ziet planbord voor alle medewerkers, genereert suggesties, wijst bezoeken/jobs toe, verschuift/herplant, markeert spoed. |
| **Medewerker (buitendienst)** | Ziet alleen eigen dagplanning (vandaag + komende dagen), kan volgorde binnen eigen dag aanpassen (drag/verplaats), markeert bezoek als voltooid/niet-voltooid (met korte reden), ziet klant-/adresgegevens en jobomschrijving. Kan geen andermans planning zien of wijzigen, geen contracten/klanten aanmaken. |

Beide rollen loggen in met account + wachtwoord (v1); rolonderscheid via een `role`-veld op de
gebruiker (`planner` / `medewerker`). Geen fijnmazig permissiesysteem nodig in v1 — twee rollen
volstaan.

## 3. Architectuur (overzicht)

```
┌──────────────────────────────┐        ┌──────────────────────────────┐
│  PWA (React + Vite + TS)     │  HTTPS │  Backend API (Node/TS,        │
│  - Planner: bord/lijstweergave│◄──────►│  Fastify/Express)             │
│  - Medewerker: dagplanning   │  JSON  │  - REST-endpoints              │
│  - Offline-shell (cache)     │        │  - Suggestie-heuristiek        │
└──────────────────────────────┘        │  - Auth (JWT)                  │
                                         └───────────────┬────────────────┘
                                                          │
                                                 ┌────────▼────────┐
                                                 │ PostgreSQL       │
                                                 │ (relationeel)    │
                                                 └──────────────────┘
```

Eén monorepo met twee packages: `apps/web` (PWA-frontend) en `apps/api` (backend). Gedeelde
types in `packages/shared`.

## 4. Techstack en motivatie

Greenfield project, geen bestaande beperkingen behalve "mobiel/PWA-first". Keuzes zijn pragmatisch
gericht op: kleine schaal (12 medewerkers, 2000 klanten), snelheid van bouwen, één team dat het
moet onderhouden, en goede offline/mobiele ervaring.

- **Frontend: React + TypeScript + Vite, als PWA** (service worker via `vite-plugin-pwa`).
  React is de meest gangbare keuze met het grootste ecosysteem, TypeScript voorkomt
  data-mismatches tussen front- en backend. Vite geeft snelle dev-ervaring en eenvoudige
  PWA-integratie. PWA i.p.v. native app: één codebase, installeerbaar op telefoon, geen
  app-store-traject nodig, past bij "mobiel/PWA-first" eis. Geen offline-first
  data-synchronisatie in v1 (zie aanname), wel een basis app-shell caching zodat de app opstart
  bij slechte verbinding.
- **UI-componenten:** een lichte component-library (bv. Mantine of shadcn/ui met Tailwind) voor
  snelle, mobielvriendelijke UI zonder veel custom CSS-werk. Keuze concreet: **Tailwind CSS +
  shadcn/ui** i.v.m. flexibiliteit en goede mobiele responsiveness.
- **State/data-fetching:** TanStack Query voor server-state (caching, refetch, optimistic
  updates bij bv. drag-herordenen).
- **Backend: Node.js + TypeScript + Fastify.** Zelfde taal als frontend (één team, minder
  contextwissel), Fastify is lichtgewicht, snel genoeg voor deze schaal (2000 klanten is klein),
  goede TypeScript-ondersteuning en plugin-ecosysteem (auth, validatie via zod).
- **Database: PostgreSQL.** Relationele data (klant→contract→bezoek, medewerker→postcodegebied)
  past goed bij een relationeel model; Postgres is gratis, robuust, goed te hosten (bv. Supabase,
  Neon, Railway, of eigen VPS/Docker). Geen NoSQL nodig — er is geen behoefte aan schema-vrije
  documenten of extreme schaal.
- **ORM: Prisma.** Type-safe queries die aansluiten op TypeScript, eenvoudige migraties,
  goed leesbaar datamodel-bestand (`schema.prisma`) dat als levende documentatie dient.
- **Auth: Google Workspace SSO (OAuth 2.0 "Sign in with Google"), gebonden aan het
  bedrijfsdomein.** Bevestigd: het bedrijf gebruikt Google Workspace, dus medewerkers en planner
  loggen in met hun bestaande Google-account — geen eigen wachtwoordbeheer/bcrypt nodig. Backend
  verifieert het Google ID-token, geeft een eigen JWT/sessie-token uit (met `role`-claim,
  gekoppeld aan het Employee-record via e-mailadres), en beperkt inloggen tot geverifieerde
  accounts binnen het bedrijfsdomein (`hd`-claim-check). Simpel refresh-token-mechanisme voor
  langere sessies op mobiel (medewerkers loggen niet elke dag opnieuw in). Google Calendar-sync
  blijft losstaand en buiten scope v1 (zie §1).
- **Hosting (voorstel, niet hard):** backend + Postgres op één managed platform (bv. Railway of
  Render), frontend als static PWA build (bv. Vercel/Netlify of vanaf dezelfde backend
  geserveerd). Dit is een implementatiedetail dat de Coder pragmatisch mag invullen; geen
  harde eis vanuit de gebruiker ontvangen.
- **Testing:** Vitest voor unit-tests (met name de suggestie-heuristiek, zie §6), Playwright voor
  een klein aantal end-to-end smoke tests (login, bezoek inplannen, medewerker ziet dagplanning).

## 5. Datamodel

Onderstaand de kernentiteiten met belangrijkste velden. Exacte Prisma-schema-syntax is aan de
Coder; dit is het conceptuele model.

### Employee (medewerker)
- id, naam, e-mail, wachtwoord-hash, rol (`planner` | `medewerker`), telefoonnummer, actief
  (boolean), aangemaakt/gewijzigd-op.

### PostalAreaAssignment (postcodegebied-toewijzing)
- id, medewerker_id (FK Employee), postcode_prefix (vrije-lengte string, bv. "3011" of "30"),
  actief-vanaf, actief-tot (nullable, voor historiek), notitie.
- **Prefix-lengte is bewust variabel per toewijzing** (bevestigd door gebruiker): standaard rond
  4 cijfers, maar de planner kan per gebied fijner (bv. 1 volledige postcode) of grover (bv. 2
  cijfers) instellen, afhankelijk van klantdichtheid/-waarde in dat gebied. Geen vaste
  schema-restrictie op lengte — matching gebeurt op string-prefix (`startsWith`) tegen de
  postcode van de klant/job.
- Eén medewerker kan meerdere postcodegebieden (met verschillende prefix-lengtes) hebben; CRUD
  volledig door planner beheerd.
- Gebruikt als **primair signaal** voor de suggestie-heuristiek (niet als harde regel: planner
  mag altijd buiten toewijzing plannen).

### Customer (klant)
- id, naam/bedrijfsnaam, adres (straat, huisnummer, postcode, plaats), contactpersoon,
  telefoonnummer, e-mail, notities, actief.

### Contract
- id, customer_id (FK Customer), frequentie (enum: 4/6/8/12/26/52 keer per jaar), startdatum,
  einddatum (nullable, doorlopend), status (actief/gepauzeerd/beëindigd), laatste_bezoek_datum
  (afgeleid/cache-veld, bijgewerkt bij afronden bezoek), volgende_verwachte_datum (afgeleid: op
  basis van laatste bezoek + interval uit frequentie), notities/type behandeling (vrije tekst,
  géén gestructureerde middelregistratie).

### Job (losse opdracht, bv. wespennest)
- id, klant_id (FK Customer, optioneel — zie aanname: kan ook los adres zonder bestaande klant
  zijn), adres/postcode (indien geen klant_id), omschrijving, spoedniveau (enum: normaal/spoed/
  zeer_spoed), status (open/ingepland/afgerond/geannuleerd), bron (enum: `email` als vast
  v1-label, ruimte voor uitbreiding), aangemaakt_door (FK Employee=planner), aangemaakt_op.

### Visit (geplande bezoek/afspraak) — koppelt Contract óf Job aan een dag/medewerker
- id, type (enum: `contract_bezoek` | `job`), contract_id (FK Contract, nullable),
  job_id (FK Job, nullable) — precies één van beide gevuld, medewerker_id (FK Employee),
  geplande_datum, volgorde_positie (integer, voor dagvolgorde), status (enum: gepland/
  in_uitvoering/afgerond/niet_afgerond/geannuleerd), reden_niet_afgerond (nullable, vrije tekst),
  aangemaakt_door, aangemaakt_op, gewijzigd_op.
- Een Visit representeert dus zowel een periodiek contractbezoek als een ingeplande losse job —
  gedeeld model zodat de dagplanning-view (§6) beide uniform kan tonen en ordenen.

### Relaties samengevat
```
Employee 1—N PostalAreaAssignment
Employee 1—N Visit (uitvoerder)
Customer 1—N Contract
Customer 1—N Job (optioneel)
Contract 1—N Visit
Job 1—1 Visit (max één actieve inplanning tegelijk)
```

## 6. "Slimme suggesties" voor dagindeling — functioneel ontwerp

Geen VRP-solver. Een heuristiek die per medewerker, per dag een **voorgestelde** volgorde van
bezoeken/jobs oplevert. De planner (of medewerker) kan dit altijd overschrijven; het is een
startpunt, geen dwingende planning.

### Input
- Alle nog niet-ingeplande contracten waarvan de "volgende_verwachte_datum" nadert of al
  verstreken is (achterstand), gefilterd op de postcodegebieden die aan de medewerker zijn
  toegewezen.
- Openstaande jobs binnen de postcodegebieden van de medewerker, met spoedniveau.
- Doelaantal bezoeken per dag: instelbaar per medewerker of globaal, standaard **7** (midden van
  de 6-8 range), als simpel config-veld (geen algoritme, gewoon een limiet).

### Suggestie-algoritme (eenvoudige, uitlegbare heuristiek — geen ML/VRP)
1. **Selecteer kandidaten** binnen de postcodegebieden van de medewerker.
2. **Bereken prioriteitsscore** per kandidaat:
   - Jobs met spoedniveau `zeer_spoed` altijd bovenaan, ongeacht rest van de score.
   - Jobs met spoedniveau `spoed` hoge prioriteit.
   - Contractbezoeken: score op basis van "dagen te laat" = vandaag − volgende_verwachte_datum.
     Hoe verder achterstallig, hoe hoger de score (contracten die nog niet aan de beurt zijn
     worden niet meegenomen, tenzij er ruimte over is — zie stap 4).
3. **Groepeer op postcodecluster**: sorteer resterende kandidaten (na spoed/achterstand-sortering
   binnen redelijke marge) zodanig dat bezoeken met dezelfde/aangrenzende postcode-prefix
   geclusterd worden — simpele string-sort/groepering op postcode-prefix (bv. eerste 4 cijfers),
   géén reisafstand- of routeberekening.
4. **Vul aan tot dagdoel**: neem bovenste N (standaard 7) kandidaten volgens
   spoed → achterstand → clustering-volgorde. Als er te weinig achterstallige/spoedjobs zijn,
   vul aan met contracten die het dichtst bij hun volgende_verwachte_datum zitten (nog niet
   formeel te laat) binnen hetzelfde postcodegebied, zodat de medewerker toch een volle dag heeft.
5. **Output**: een voorgestelde, genummerde lijst (volgorde_positie) van Visits (nog concept,
   niet opgeslagen) die de planner met één actie kan "toepassen" (waarna ze als Visit-records met
   status `gepland` worden aangemaakt), of individueel kan aanpassen/verwijderen vóór opslaan.
6. Medewerker kan zelf, binnen de reeds toegewezen dag, de volgorde nog verslepen
   (`volgorde_positie` wijzigen) — dit beïnvloedt niets aan het achterliggende algoritme, puur UI.

Dit is bewust simpel (O(n log n) sortering, geen zwaar rekenwerk) en volledig uitlegbaar aan de
planner: "waarom staat dit bovenaan" is altijd te herleiden tot spoedniveau of achterstand-dagen.

### Herbruikbaarheid
De heuristiek wordt als losse, pure functie in de backend geïmplementeerd
(`suggestDailySchedule(employeeId, date): SuggestedVisit[]`) zodat hij goed unit-testbaar is
(Vitest) zonder database-afhankelijkheid in de kernlogica (data wordt vooraf opgehaald, de
functie krijgt platte lijsten kandidaten mee).

## 7. Kernschermen (PWA)

### Planner
1. **Dashboard/planbord** — week- of dagweergave per medewerker, met filter op postcodegebied,
   status en achterstand-indicator.
2. **Klanten & contracten** — lijst, detail, CRUD, frequentie-instelling, contractgeschiedenis
   (bezoeken).
3. **Jobs** — lijst openstaande jobs, nieuw-job-formulier (klant koppelen of los adres, postcode,
   omschrijving, spoedniveau), status.
4. **Medewerkers & postcodegebieden** — CRUD medewerkers, CRUD postcodegebied-toewijzingen.
5. **Dagplanning genereren** — kies medewerker + datum → toon suggestie → accepteer/wijzig/opslaan.

### Medewerker
1. **Mijn dag** — lijst van vandaag toegewezen bezoeken/jobs in volgorde, met klantgegevens,
   adres, omschrijving, actieknoppen (afronden / niet afgerond + reden).
2. **Komende dagen** — read-only overzicht komende ingeplande dagen.
3. **Volgorde aanpassen** — drag-and-drop binnen eigen dag.

## 8. Belangrijkste technische keuzes samengevat (met reden)

| Keuze | Reden |
|---|---|
| Monorepo (web + api + shared types) | Kleine team/schaal, gedeelde TypeScript-types voorkomen contractdrift tussen front/back. |
| PWA i.p.v. native app | Eén codebase, direct installeerbaar, past bij expliciete eis "mobiel/PWA-first", geen store-review nodig. |
| Geen offline-sync in v1 | Voorkomt grote complexiteit (conflict-resolutie); medewerkers werken meestal met (mobiel) internet; expliciete aanname, zie §9. |
| Postgres + Prisma | Relationeel domein (klant→contract→bezoek), type-veiligheid, kleine schaal (2000 klanten) heeft geen NoSQL-schaal nodig. |
| Eigen JWT-auth i.p.v. externe provider | Geen bevestigde eis voor Google SSO; snel te bouwen; makkelijk later te vervangen/aan te vullen. |
| Simpele heuristiek i.p.v. VRP | Expliciet gevraagd: "slimme suggesties", geen volledige route-optimalisatie in v1; sneller te bouwen, uitlegbaar aan planner. |
| Gedeeld Visit-model voor contractbezoek én job | Voorkomt duplicatie van dagplanning-logica/UI voor twee soorten werk die functioneel hetzelfde in een dagplanning staan. |

## 9. Stappenplan voor Agent 2 (Coder)

Uit te voeren in onderstaande volgorde; elke stap moet los te committen/testen zijn.

1. **Project-setup**: monorepo-structuur (`apps/web`, `apps/api`, `packages/shared`), TypeScript-
   configuratie, linting (ESLint + Prettier), root `package.json` met workspaces.
2. **Database & datamodel**: Prisma-schema opzetten conform §5 (Employee, PostalAreaAssignment,
   Customer, Contract, Job, Visit + benodigde enums), eerste migratie, seed-script met
   realistische testdata (bv. 12 medewerkers, ~50-100 klanten/contracten met wisselende
   frequenties en achterstand, een handvol jobs) om de suggestie-heuristiek te kunnen testen.
3. **Auth**: Google OAuth 2.0-inlogflow ("Sign in with Google"), backend-verificatie van het
   Google ID-token + domeincheck (`hd`-claim), koppeling aan Employee-record via e-mailadres
   (planner maakt Employee-records vooraf aan; onbekend e-mailadres = geen toegang), eigen
   JWT/sessie-token na verificatie, middleware voor rolcontrole (`planner`/`medewerker`).
4. **API — CRUD-endpoints**: Employees, PostalAreaAssignments, Customers, Contracts, Jobs — met
   zod-validatie, rolgebaseerde autorisatie (planner-only voor beheer-CRUD).
5. **API — Visit-endpoints**: aanmaken/wijzigen/verwijderen van Visits, endpoint om
   `volgorde_positie` te herschikken, endpoint om status te wijzigen (afgerond/niet afgerond +
   reden), endpoint voor "mijn dag" (medewerker, gefilterd op ingelogde gebruiker + datum).
6. **Suggestie-heuristiek**: implementeer `suggestDailySchedule()` als pure, geïsoleerde functie
   conform §6, met uitgebreide unit tests (Vitest) die de scenario's dekken: spoedjob bovenaan,
   achterstallig contract vóór op-tijd contract, clustering op postcode, aanvullen tot dagdoel,
   lege input. Koppel daarna een API-endpoint (`GET /suggestions?employeeId=&date=`) dat deze
   functie aanroept met data uit de database.
7. **Frontend-basis**: React + Vite + PWA-config (`vite-plugin-pwa`, manifest, iconen), routing
   (bv. React Router), auth-flow (login-scherm, token-opslag, protected routes per rol), Tailwind
   + shadcn/ui-basis, TanStack Query-setup.
8. **Frontend — Plannerschermen**: klanten/contracten-CRUD-UI, jobs-CRUD-UI, medewerkers &
   postcodegebieden-CRUD-UI, planbord (dag/weekweergave), suggestie-flow (genereren → tonen →
   accepteren/aanpassen → opslaan als Visits).
9. **Frontend — Medewerkerschermen**: "Mijn dag"-view, drag-and-drop-volgorde (bv. met
   `@dnd-kit`), afronden/niet-afronden-actie met reden-invoer, komende-dagen-overzicht.
10. **Mobiele/PWA-polish**: responsief testen op smartphone-breedte, installeerbaarheid
    controleren (manifest/icons/service worker), basis app-shell caching zodat de app opstart bij
    slechte verbinding (geen volledige offline-data-sync, zie aanname).
11. **E2E smoke tests**: Playwright-scenario's — planner logt in en maakt klant/contract/job aan,
    genereert suggestie en plant een dag in; medewerker logt in en ziet exact die dag, rondt een
    bezoek af.
12. **Documentatie**: korte `README.md` met opstartinstructies (env-vars, migraties, seed,
    dev-servers), en een `.env.example` voor zowel `apps/api` als `apps/web`.

Deze stappen zijn bewust incrementeel en elk onafhankelijk testbaar — de Tester (Agent 3) kan na
elke stap (of in elk geval na stap 6, 9 en 11) al zinvol testen.

## 10. Open aannames — expliciet te bevestigen door de gebruiker

Onderstaande punten zijn door de Architect ingevuld omdat de gebruiker ze niet (volledig) heeft
gespecificeerd. Dit moet gecontroleerd worden vóór of vroeg tijdens de bouw, aangezien sommige
punten (met name 1 en 3) impact hebben op datamodel/architectuur.

1. **Google-integratie — BEVESTIGD.** Het bedrijf gebruikt Google Workspace. V1 gebruikt Google
   Workspace SSO ("Sign in met Google", domeingebonden) als enige inlogmethode (zie §4, §9 stap
   3) — geen eigen wachtwoordbeheer. Google Calendar-sync en Gmail-koppeling voor job-intake
   blijven expliciet buiten scope v1 (zie §1 en aanname 3).
2. **Huidige webapp — wat mankeert er precies?** De gebruiker heeft niet toegelicht wat er niet
   werkt aan de bestaande planningswebapp. Dit plan neemt aan dat het hoofdprobleem is: geen
   ondersteuning voor postcode-clustering/suggesties en geen goede bewaking van
   contractfrequentie-achterstand — vandaar de wens voor centrale suggesties (§6). Dit is een
   aanname; als de werkelijke pijnpunten anders liggen (bv. performance, UX, geen mobiele
   toegang), kan dat de prioriteiten in het stappenplan verschuiven.
3. **Job-intake blijft handmatig in v1 — BEVESTIGD.** Een inkomende e-mail over een job (bv.
   wespennest) wordt door de planner handmatig als Job aangemaakt (klant/adres/postcode/
   omschrijving/spoedniveau). Geen e-mail-parsing, geen Gmail-API-koppeling, geen AI-extractie
   in v1.
4. **Postcodegebied-granulariteit — BEVESTIGD.** Werkt op basis van een postcode-**prefix**
   (string, geen polygonen). Standaard rond 4 cijfers, maar bewust **variabel per toewijzing**:
   de planner kiest per gebied een fijnere of grovere prefix afhankelijk van klantwaarde/-dichtheid
   in dat gebied (zie §5, PostalAreaAssignment). Geen technische restrictie op lengte nodig.
5. **Dagdoel van 6-8 bezoeken.** Aangenomen: standaard dagdoel van **7** bezoeken/jobs per
   medewerker, instelbaar als eenvoudig getal (evt. per medewerker), niet als complex
   capaciteitsmodel (bv. geen rekening met reistijd, bezoekduur per type contract, of deeltijd-
   medewerkers). Te bevestigen of sommige medewerkers deeltijd werken en dus een ander dagdoel
   nodig hebben.
6. **Job zonder bestaande klant.** Aangenomen dat een Job ook aangemaakt kan worden voor een
   adres dat nog geen Customer-record heeft (bv. eenmalige wespennestverwijdering bij een
   particulier die verder geen contract heeft) — vandaar `customer_id` optioneel op Job. Te
   bevestigen of dit klopt, of dat er altijd eerst een (lichte) klant aangemaakt moet worden.
7. **Contractbezoek-duur/tijdvenster.** Aangenomen dat Visits geen specifieke kloktijd
   (bv. "10:00-10:30") krijgen in v1, alleen een datum + volgorde-positie binnen de dag — dus
   geen tijdgebonden agenda-afspraken, puur een volgorde-lijst. Te bevestigen of klanten/
   medewerkers behoefte hebben aan een tijdstip-indicatie (ook relevant als Google Calendar-sync
   alsnog gewenst is, want dan is een tijdstip nodig).
8. **Gebruikersbeheer.** Aangenomen dat alleen de planner nieuwe medewerker-accounts aanmaakt
   (geen zelfregistratie); wachtwoord-reset-flow is basaal (geen e-mail-verificatieflow in v1,
   tenzij dit een blokkerende eis is).
9. **Meerdere planners.** Aangenomen dat er één of enkele planner-accounts kunnen zijn (geen
   aparte "manager boven planner"-rol nodig) — rolmodel blijft binair (planner/medewerker).
10. **Hosting/deployment.** Geen voorkeur ontvangen; dit plan stelt een pragmatische, goedkope
    managed-hosting-optie voor (§4). Te bevestigen of er een voorkeur is (on-premise, specifieke
    cloud, kostenlimiet).

## 11. Overdracht aan Agent 2 (Coder)

Dit document is zelfstandig leesbaar: architectuur (§3), techstack + motivatie (§4), datamodel
(§5), suggestie-heuristiek (§6), schermen (§7), en een genummerd stappenplan (§9) dat zonder
verdere ruggespraak uitgevoerd kan worden. Bij twijfel over een van de open aannames in §10 mag
de Coder de hier voorgestelde default aanhouden en doorbouwen — de aannames zijn primair bedoeld
om vroeg (niet per se vóór start) door de gebruiker bevestigd te worden, met name punt 1
(Google), 3 (job-intake handmatig) en 4 (postcode-granulariteit), omdat die het datamodel/scope
het meest raken.
