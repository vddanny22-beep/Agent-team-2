import { useMemo } from "react";
import type { VisitDetail } from "@service-scheduling/shared";
import { useUpcomingVisits } from "@/hooks/useVisits";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, VISIT_STATUS_LABELS } from "@/lib/format";

export default function UpcomingDaysPage() {
  const { data, isLoading } = useUpcomingVisits();

  const byDay = useMemo(() => {
    const map = new Map<string, VisitDetail[]>();
    for (const visit of data?.visits ?? []) {
      const list = map.get(visit.geplandeDatum) ?? [];
      list.push(visit);
      map.set(visit.geplandeDatum, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Komende dagen</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Laden...</p>}
        {!isLoading && byDay.length === 0 && (
          <p className="text-sm text-muted-foreground">Geen aankomende bezoeken ingepland.</p>
        )}
        {byDay.map(([datum, visits]) => (
          <div key={datum} className="space-y-2">
            <h3 className="text-sm font-semibold">{formatDate(datum)}</h3>
            <div className="space-y-2">
              {visits
                .sort((a, b) => a.volgordePositie - b.volgordePositie)
                .map((visit) => (
                  <div key={visit.id} className="rounded-md border p-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        #{visit.volgordePositie} {visit.klantNaam ?? "Onbekende klant"}
                      </span>
                      <Badge variant="outline">{VISIT_STATUS_LABELS[visit.status]}</Badge>
                    </div>
                    <p className="text-muted-foreground">{visit.adres ?? visit.postcode}</p>
                    {visit.omschrijving && <p>{visit.omschrijving}</p>}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
