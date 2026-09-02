import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { VisitDetail } from "@service-scheduling/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useUpdateVisitStatus } from "@/hooks/useVisits";
import { JOB_URGENCY_LABELS, VISIT_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_BADGE_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  gepland: "outline",
  in_uitvoering: "default",
  afgerond: "secondary",
  niet_afgerond: "destructive",
  geannuleerd: "destructive",
};

function NietAfgerondDialog({ visitId }: { visitId: string }) {
  const [open, setOpen] = useState(false);
  const [reden, setReden] = useState("");
  const updateStatus = useUpdateVisitStatus();

  async function handleConfirm() {
    if (!reden.trim()) return;
    await updateStatus.mutateAsync({
      id: visitId,
      status: "niet_afgerond",
      redenNietAfgerond: reden,
    });
    setReden("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Niet afgerond
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Reden niet afgerond</DialogTitle>
        </DialogHeader>
        <div className="grid gap-1.5">
          <Label htmlFor="reden">Reden</Label>
          <Textarea
            id="reden"
            required
            value={reden}
            onChange={(e) => setReden(e.target.value)}
            placeholder="Bijv. klant niet aanwezig"
          />
        </div>
        <DialogFooter>
          <Button onClick={handleConfirm} disabled={!reden.trim() || updateStatus.isPending}>
            Bevestigen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SortableVisitCard({ visit }: { visit: VisitDetail }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: visit.id,
  });
  const updateStatus = useUpdateVisitStatus();
  const isActionable = visit.status === "gepland" || visit.status === "in_uitvoering";

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-start gap-3 rounded-lg border bg-background p-3 shadow-sm",
        isDragging && "opacity-60",
      )}
    >
      <button
        {...attributes}
        {...listeners}
        aria-label="Sleep om volgorde te wijzigen"
        className="mt-1 cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <div className="flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">
            #{visit.volgordePositie} {visit.klantNaam ?? "Onbekende klant"}
          </span>
          <Badge variant={STATUS_BADGE_VARIANT[visit.status]}>
            {VISIT_STATUS_LABELS[visit.status]}
          </Badge>
          {visit.spoedniveau && visit.spoedniveau !== "normaal" && (
            <Badge variant="destructive">{JOB_URGENCY_LABELS[visit.spoedniveau]}</Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{visit.adres ?? visit.postcode}</p>
        {visit.omschrijving && <p className="text-sm">{visit.omschrijving}</p>}
        {visit.redenNietAfgerond && (
          <p className="text-sm text-destructive">Reden: {visit.redenNietAfgerond}</p>
        )}
        {isActionable && (
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              disabled={updateStatus.isPending}
              onClick={() => updateStatus.mutate({ id: visit.id, status: "afgerond" })}
            >
              Afronden
            </Button>
            <NietAfgerondDialog visitId={visit.id} />
          </div>
        )}
      </div>
    </div>
  );
}
