# Agent-team: Architect → Coder → Tester → Manager

Vier subagent-definities voor gebruik met Claude Code / de Agent-tool, gericht op een simpel, herbruikbaar bouwproces.

## Bestanden

- `.claude/agents/architect.md` — Agent 1: zet ideeën om in een bouwplan, stelt kritische vragen.
- `.claude/agents/coder.md` — Agent 2: schrijft code op basis van het bouwplan.
- `.claude/agents/tester.md` — Agent 3: test wat de coder heeft gebouwd, stuurt problemen terug.
- `.claude/agents/manager.md` — Agent 4: reviewt alle drie de agents, geeft rode vlaggen door aan jou.

## Gebruik

1. Kopieer de map `.claude/agents/` naar de root van je eigen project (of laat deze repo je project zijn).
2. Roep de agents in Claude Code aan via de Agent-tool met hun naam (`architect`, `coder`, `tester`, `manager`), of laat de standaard-flow lopen:
   1. **architect** — geef je idee, laat 'm doorvragen en een `PLAN.md` opleveren.
   2. **coder** — laat 'm het plan implementeren.
   3. **tester** — laat 'm het resultaat testen; bij problemen terug naar de coder (stap 2).
   4. **manager** — laat 'm alles reviewen en rode vlaggen aan jou rapporteren voordat je het als "klaar" beschouwt.
3. Herhaal stap 2–4 zolang de tester of manager problemen vindt.

## Rechten per agent (bewust beperkt)

- Architect: leest/zoekt/schrijft alleen het plan — geen Bash, geen code-edits.
- Coder: volledige dev-tools (Read, Write, Edit, Bash, Grep, Glob).
- Tester: kan lezen, zoeken en dingen draaien (Bash) om te testen — kan **geen** code aanpassen.
- Manager: kan lezen, zoeken en dingen draaien om te verifiëren — kan **geen** code aanpassen of plannen herschrijven.

Deze scheiding is expliciet: de tester en de manager kunnen niet stiekem zelf dingen fixen, zodat hun controle onafhankelijk blijft.
