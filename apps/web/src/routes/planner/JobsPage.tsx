import { useState, type FormEvent } from "react";
import type { JobStatus, JobUrgency } from "@service-scheduling/shared";
import { JOB_URGENCIES } from "@service-scheduling/shared";
import { useCancelJob, useCreateJob, useJobs } from "@/hooks/useJobs";
import { useCustomers } from "@/hooks/useCustomers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { JOB_STATUS_LABELS, JOB_URGENCY_LABELS, formatDate } from "@/lib/format";

const URGENCY_BADGE_VARIANT: Record<JobUrgency, "default" | "destructive" | "secondary"> = {
  normaal: "secondary",
  spoed: "default",
  zeer_spoed: "destructive",
};

function NewJobDialog() {
  const [open, setOpen] = useState(false);
  const [klantId, setKlantId] = useState<string>("");
  const [adres, setAdres] = useState("");
  const [postcode, setPostcode] = useState("");
  const [omschrijving, setOmschrijving] = useState("");
  const [spoedniveau, setSpoedniveau] = useState<JobUrgency>("normaal");
  const { data: customers } = useCustomers();
  const createJob = useCreateJob();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await createJob.mutateAsync({
      klantId: klantId || null,
      adres: klantId ? null : adres,
      postcode: klantId ? null : postcode,
      omschrijving,
      spoedniveau,
    });
    setKlantId("");
    setAdres("");
    setPostcode("");
    setOmschrijving("");
    setSpoedniveau("normaal");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Nieuwe job</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nieuwe job</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Bestaande klant (optioneel)</Label>
            <Select
              value={klantId || "none"}
              onValueChange={(v) => setKlantId(v === "none" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Geen klant — los adres" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Geen klant — los adres</SelectItem>
                {customers?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.naam} ({c.postcode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {!klantId && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="adres">Adres</Label>
                <Input
                  id="adres"
                  required
                  value={adres}
                  onChange={(e) => setAdres(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="postcode">Postcode</Label>
                <Input
                  id="postcode"
                  required
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value.toUpperCase())}
                />
              </div>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="omschrijving">Omschrijving</Label>
            <Textarea
              id="omschrijving"
              required
              value={omschrijving}
              onChange={(e) => setOmschrijving(e.target.value)}
              placeholder="Bijv. wespennest onder dakgoot"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="spoedniveau">Spoedniveau</Label>
            <Select value={spoedniveau} onValueChange={(v) => setSpoedniveau(v as JobUrgency)}>
              <SelectTrigger id="spoedniveau">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {JOB_URGENCIES.map((u) => (
                  <SelectItem key={u} value={u}>
                    {JOB_URGENCY_LABELS[u]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={createJob.isPending}>
              Job aanmaken
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function JobsPage() {
  const [statusFilter, setStatusFilter] = useState<JobStatus | "alle">("open");
  const { data: jobs, isLoading } = useJobs(
    statusFilter === "alle" ? {} : { status: statusFilter },
  );
  const cancelJob = useCancelJob();

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Jobs</CardTitle>
        <NewJobDialog />
      </CardHeader>
      <CardContent className="space-y-4">
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as JobStatus | "alle")}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="alle">Alle statussen</SelectItem>
            {Object.entries(JOB_STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isLoading && <p className="text-sm text-muted-foreground">Laden...</p>}
        {jobs && jobs.length === 0 && (
          <p className="text-sm text-muted-foreground">Geen jobs gevonden.</p>
        )}
        {jobs && jobs.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Omschrijving</TableHead>
                <TableHead>Postcode</TableHead>
                <TableHead>Spoed</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Aangemaakt</TableHead>
                <TableHead className="text-right">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="max-w-xs">{job.omschrijving}</TableCell>
                  <TableCell>{job.postcode ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={URGENCY_BADGE_VARIANT[job.spoedniveau]}>
                      {JOB_URGENCY_LABELS[job.spoedniveau]}
                    </Badge>
                  </TableCell>
                  <TableCell>{JOB_STATUS_LABELS[job.status]}</TableCell>
                  <TableCell>{formatDate(job.aangemaaktOp)}</TableCell>
                  <TableCell className="text-right">
                    {job.status !== "geannuleerd" && job.status !== "afgerond" && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={cancelJob.isPending}
                        onClick={() => {
                          if (confirm("Job annuleren?")) cancelJob.mutate(job.id);
                        }}
                      >
                        Annuleren
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
