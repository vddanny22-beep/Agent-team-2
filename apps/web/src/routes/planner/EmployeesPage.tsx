import { Fragment, useState, type FormEvent } from "react";
import type { Employee, EmployeeRole } from "@service-scheduling/shared";
import { EMPLOYEE_ROLES } from "@service-scheduling/shared";
import {
  useCreateEmployee,
  useDeactivateEmployee,
  useEmployees,
  useUpdateEmployee,
} from "@/hooks/useEmployees";
import { useCreatePostalArea, useDeletePostalArea, usePostalAreas } from "@/hooks/usePostalAreas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

function NewEmployeeDialog() {
  const [open, setOpen] = useState(false);
  const [naam, setNaam] = useState("");
  const [email, setEmail] = useState("");
  const [rol, setRol] = useState<EmployeeRole>("medewerker");
  const [dagdoel, setDagdoel] = useState(7);
  const createEmployee = useCreateEmployee();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await createEmployee.mutateAsync({ naam, email, rol, dagdoel });
    setNaam("");
    setEmail("");
    setRol("medewerker");
    setDagdoel(7);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Nieuwe medewerker</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nieuwe medewerker</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="naam">Naam</Label>
            <Input id="naam" required value={naam} onChange={(e) => setNaam(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="email">E-mail (Google-account)</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Rol</Label>
              <Select value={rol} onValueChange={(v) => setRol(v as EmployeeRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EMPLOYEE_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r === "planner" ? "Planner" : "Medewerker"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dagdoel">Dagdoel</Label>
              <Input
                id="dagdoel"
                type="number"
                min={1}
                max={20}
                value={dagdoel}
                onChange={(e) => setDagdoel(Number(e.target.value))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={createEmployee.isPending}>
              Medewerker aanmaken
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PostalAreasSection({ employee }: { employee: Employee }) {
  const { data: areas } = usePostalAreas(employee.id);
  const createArea = useCreatePostalArea();
  const deleteArea = useDeletePostalArea();
  const [prefix, setPrefix] = useState("");
  const [notitie, setNotitie] = useState("");

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    await createArea.mutateAsync({
      medewerkerId: employee.id,
      postcodePrefix: prefix,
      notitie: notitie || null,
    });
    setPrefix("");
    setNotitie("");
  }

  return (
    <div className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">Postcodegebieden — {employee.naam}</p>
      <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2">
        <div className="grid gap-1.5">
          <Label htmlFor={`prefix-${employee.id}`}>Prefix (1-4 cijfers)</Label>
          <Input
            id={`prefix-${employee.id}`}
            required
            pattern="[0-9]{1,4}"
            className="w-28"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder="bv. 3011"
          />
        </div>
        <div className="grid min-w-40 flex-1 gap-1.5">
          <Label htmlFor={`notitie-${employee.id}`}>Notitie</Label>
          <Input
            id={`notitie-${employee.id}`}
            value={notitie}
            onChange={(e) => setNotitie(e.target.value)}
          />
        </div>
        <Button type="submit" size="sm" disabled={createArea.isPending}>
          Toevoegen
        </Button>
      </form>
      <div className="flex flex-wrap gap-2">
        {areas?.length === 0 && <p className="text-sm text-muted-foreground">Nog geen gebieden.</p>}
        {areas?.map((area) => (
          <Badge key={area.id} variant="secondary" className="gap-2">
            {area.postcodePrefix}
            {area.notitie ? ` — ${area.notitie}` : ""}
            <button
              type="button"
              aria-label="Verwijderen"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => deleteArea.mutate(area.id)}
            >
              ×
            </button>
          </Badge>
        ))}
      </div>
    </div>
  );
}

export default function EmployeesPage() {
  const { data: employees, isLoading } = useEmployees();
  const updateEmployee = useUpdateEmployee();
  const deactivateEmployee = useDeactivateEmployee();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Medewerkers &amp; postcodegebieden</CardTitle>
        <NewEmployeeDialog />
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Laden...</p>}
        {employees && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Naam</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Dagdoel</TableHead>
                <TableHead className="text-right">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((employee) => (
                <Fragment key={employee.id}>
                  <TableRow>
                    <TableCell className="font-medium">{employee.naam}</TableCell>
                    <TableCell>{employee.email}</TableCell>
                    <TableCell>{employee.rol === "planner" ? "Planner" : "Medewerker"}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        className="w-20"
                        defaultValue={employee.dagdoel}
                        onBlur={(e) => {
                          const value = Number(e.target.value);
                          if (value !== employee.dagdoel) {
                            updateEmployee.mutate({ id: employee.id, dagdoel: value });
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setExpandedId(expandedId === employee.id ? null : employee.id)
                        }
                      >
                        Postcodegebieden
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={deactivateEmployee.isPending}
                        onClick={() => {
                          if (confirm(`Medewerker "${employee.naam}" deactiveren?`)) {
                            deactivateEmployee.mutate(employee.id);
                          }
                        }}
                      >
                        Deactiveren
                      </Button>
                    </TableCell>
                  </TableRow>
                  {expandedId === employee.id && (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <PostalAreasSection employee={employee} />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
