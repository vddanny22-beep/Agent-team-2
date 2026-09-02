import { useMemo, useState } from "react";
import type { VisitDetail, VisitStatus } from "@service-scheduling/shared";
import { useEmployees } from "@/hooks/useEmployees";
import { useDeleteVisit, useUpdateVisitStatus, useVisits } from "@/hooks/useVisits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { VISIT_STATUS_LABELS, addDaysIso, formatDate, todayIso } from "@/lib/format";

const VISIT_STATUS_BADGE: Record<VisitStatus, "default" | "secondary" | "destructive" | "outline"> =
  {
    gepland: "outline",
    in_uitvoering: "default",
    afgerond: "secondary",
    niet_afgerond: "destructive",
    geannuleerd: "destructive",
  };

export default function PlanboardPage() {
  const { data: employees } = useEmployees();
  const medewerkers = useMemo(
    () => employees?.filter((e) => e.rol === "medewerker") ?? [],
    [employees],
  );
  const [medewerkerId, setMedewerkerId] = useState<string>("");
  const [weekStart, setWeekStart] = useState(todayIso());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysIso(weekStart, i)),
    [weekStart],
  );
  const activeMedewerkerId = medewerkerId || medewerkers[0]?.id || "";

  const { data: visits, isLoading } = useVisits({
    medewerkerId: activeMedewerkerId,
    van: weekDays[0],
    tot: weekDays[6],
  });
  const deleteVisit = useDeleteVisit();
  const updateStatus = useUpdateVisitStatus();

  const visitsByDay = useMemo(() => {
    const map = new Map<string, VisitDetail[]>();
    for (const v of visits ?? []) {
      const list = map.get(v.geplandeDatum) ?? [];
      list.push(v);
      map.set(v.geplandeDatum, list);
    }
    return map;
  }, [visits]);

  const dayVisits = selectedDate ? (visitsByDay.get(selectedDate) ?? []) : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Planbord</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={activeMedewerkerId}
            onValueChange={(v) => {
              setMedewerkerId(v);
              setSelectedDate(null);
            }}
          >
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Kies medewerker" />
            </SelectTrigger>
            <SelectContent>
              {medewerkers.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.naam}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekStart(addDaysIso(weekStart, -7))}
          >
            ← Vorige week
          </Button>
          <span className="text-sm text-muted-foreground">
            {formatDate(weekDays[0])} – {formatDate(weekDays[6])}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekStart(addDaysIso(weekStart, 7))}
          >
            Volgende week →
          </Button>
        </div>

        {isLoading && <p className="text-sm text-muted-foreground">Laden...</p>}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {weekDays.map((day) => {
            const dayItems = visitsByDay.get(day) ?? [];
            return (
              <button
                key={day}
                onClick={() => setSelectedDate(day)}
                className={cn(
                  "rounded-md border p-2 text-left text-sm transition-colors hover:bg-muted",
                  selectedDate === day && "border-primary bg-primary/5",
                )}
              >
                <div className="font-medium">{formatDate(day)}</div>
                <div className="text-muted-foreground">
                  {dayItems.length} bezoek{dayItems.length === 1 ? "" : "en"}
                </div>
              </button>
            );
          })}
        </div>

        {selectedDate && (
          <div className="space-y-2 rounded-md border p-3">
            <p className="text-sm font-medium">Bezoeken op {formatDate(selectedDate)}</p>
            {dayVisits.length === 0 && (
              <p className="text-sm text-muted-foreground">Geen bezoeken ingepland op deze dag.</p>
            )}
            {dayVisits.map((visit) => (
              <div
                key={visit.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2"
              >
                <div>
                  <p className="font-medium">
                    #{visit.volgordePositie} — {visit.klantNaam ?? "Onbekende klant"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {visit.adres ?? visit.postcode} — {visit.omschrijving ?? "Contractbezoek"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={visit.status}
                    onValueChange={(status) =>
                      updateStatus.mutate({ id: visit.id, status: status as VisitStatus })
                    }
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(VISIT_STATUS_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Badge variant={VISIT_STATUS_BADGE[visit.status]}>
                    {VISIT_STATUS_LABELS[visit.status]}
                  </Badge>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={deleteVisit.isPending}
                    onClick={() => {
                      if (confirm("Bezoek uit de planning halen?")) deleteVisit.mutate(visit.id);
                    }}
                  >
                    Verwijderen
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
