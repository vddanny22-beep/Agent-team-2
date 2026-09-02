import { useEffect, useState } from "react";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { VisitDetail } from "@service-scheduling/shared";
import { useAuth } from "@/auth/AuthContext";
import { useMyDay, useReorderVisits } from "@/hooks/useVisits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, todayIso } from "@/lib/format";
import { SortableVisitCard } from "./SortableVisitCard";

export default function MyDayPage() {
  const { employee } = useAuth();
  const [datum, setDatum] = useState(todayIso());
  const { data, isLoading } = useMyDay(datum);
  const reorderVisits = useReorderVisits();
  const [items, setItems] = useState<VisitDetail[]>([]);

  useEffect(() => {
    setItems(data?.visits ?? []);
  }, [data]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id || !employee) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(items, oldIndex, newIndex);
    setItems(reordered);
    reorderVisits.mutate({
      medewerkerId: employee.id,
      geplandeDatum: datum,
      orderedVisitIds: reordered.map((i) => i.id),
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Mijn dag</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="mijn-dag-datum" className="text-sm text-muted-foreground">
            Datum
          </Label>
          <Input
            id="mijn-dag-datum"
            type="date"
            value={datum}
            onChange={(e) => setDatum(e.target.value)}
            className="w-40"
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{formatDate(datum)}</p>
        {isLoading && <p className="text-sm text-muted-foreground">Laden...</p>}
        {!isLoading && items.length === 0 && (
          <p className="text-sm text-muted-foreground">Geen bezoeken ingepland op deze dag.</p>
        )}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {items.map((visit) => (
                <SortableVisitCard key={visit.id} visit={visit} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </CardContent>
    </Card>
  );
}
