import { useMemo, useState } from "react";
import { useEmployees } from "@/hooks/useEmployees";
import { useSuggestions, type SuggestedVisitDetail } from "@/hooks/useSuggestions";
import { useCreateVisit } from "@/hooks/useVisits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { todayIso } from "@/lib/format";

function suggestionKey(s: SuggestedVisitDetail): string {
  return s.contractId ?? s.jobId ?? String(s.volgordePositie);
}

export default function SuggestionsPage() {
  const { data: employees } = useEmployees();
  const medewerkers = useMemo(
    () => employees?.filter((e) => e.rol === "medewerker") ?? [],
    [employees],
  );
  const [medewerkerId, setMedewerkerId] = useState("");
  const [datum, setDatum] = useState(todayIso());
  const [voorstel, setVoorstel] = useState<SuggestedVisitDetail[] | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const activeMedewerkerId = medewerkerId || medewerkers[0]?.id || "";
  const suggestionsQuery = useSuggestions(activeMedewerkerId, datum);
  const createVisit = useCreateVisit();

  async function handleGenerate() {
    setSavedMessage(null);
    const result = await suggestionsQuery.refetch();
    if (result.data) setVoorstel(result.data.suggestions);
  }

  function removeItem(key: string) {
    setVoorstel((prev) => prev?.filter((s) => suggestionKey(s) !== key) ?? null);
  }

  function moveItem(index: number, direction: -1 | 1) {
    setVoorstel((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleSave() {
    if (!voorstel || voorstel.length === 0 || !activeMedewerkerId) return;
    for (let i = 0; i < voorstel.length; i++) {
      const item = voorstel[i];
      // Bewust sequentieel (niet Promise.all) zodat volgordePositie gegarandeerd 1..n blijft.
      await createVisit.mutateAsync({
        type: item.type,
        contractId: item.contractId,
        jobId: item.jobId,
        medewerkerId: activeMedewerkerId,
        geplandeDatum: datum,
        volgordePositie: i + 1,
      });
    }
    setSavedMessage(`${voorstel.length} bezoek(en) ingepland op ${datum}.`);
    setVoorstel(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dagplanning genereren</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="suggesties-medewerker">Medewerker</Label>
            <Select value={activeMedewerkerId} onValueChange={setMedewerkerId}>
              <SelectTrigger id="suggesties-medewerker" className="w-56">
                <SelectValue placeholder="Kies medewerker" />
              </SelectTrigger>
              <SelectContent>
                {medewerkers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.naam} (dagdoel {m.dagdoel})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="datum">Datum</Label>
            <Input
              id="datum"
              type="date"
              value={datum}
              onChange={(e) => setDatum(e.target.value)}
            />
          </div>
          <Button
            onClick={handleGenerate}
            disabled={!activeMedewerkerId || suggestionsQuery.isFetching}
          >
            Genereren
          </Button>
        </div>

        {savedMessage && <p className="text-sm text-green-700">{savedMessage}</p>}

        {voorstel && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Voorstel ({voorstel.length} bezoek{voorstel.length === 1 ? "" : "en"}) — controleer,
              pas eventueel aan en sla op.
            </p>
            {voorstel.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Geen kandidaten gevonden voor deze medewerker/datum.
              </p>
            )}
            {voorstel.map((item, index) => (
              <div
                key={suggestionKey(item)}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2"
              >
                <div>
                  <p className="font-medium">
                    {index + 1}. {item.klantNaam ?? "Onbekende klant"}
                  </p>
                  <p className="text-sm text-muted-foreground">{item.adres ?? item.postcode}</p>
                  {item.omschrijving && <p className="text-sm">{item.omschrijving}</p>}
                  <p className="text-sm text-muted-foreground italic">{item.reden}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{item.type === "job" ? "Job" : "Contractbezoek"}</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => moveItem(index, -1)}
                    disabled={index === 0}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => moveItem(index, 1)}
                    disabled={index === voorstel.length - 1}
                  >
                    ↓
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => removeItem(suggestionKey(item))}
                  >
                    Verwijderen
                  </Button>
                </div>
              </div>
            ))}
            {voorstel.length > 0 && (
              <Button onClick={handleSave} disabled={createVisit.isPending}>
                Opslaan als dagplanning
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
