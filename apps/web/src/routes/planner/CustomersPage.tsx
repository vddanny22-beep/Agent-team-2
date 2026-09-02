import { useState, type FormEvent } from "react";
import type { Contract, ContractFrequency, Customer } from "@service-scheduling/shared";
import { CONTRACT_FREQUENCIES } from "@service-scheduling/shared";
import {
  useCreateCustomer,
  useCustomers,
  useDeactivateCustomer,
  useUpdateCustomer,
} from "@/hooks/useCustomers";
import {
  useContracts,
  useCreateContract,
  useEndContract,
  useUpdateContract,
} from "@/hooks/useContracts";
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
import { CONTRACT_STATUS_LABELS, formatDate, formatFrequency } from "@/lib/format";

interface CustomerFormState {
  naam: string;
  straat: string;
  huisnummer: string;
  postcode: string;
  plaats: string;
  contactpersoon: string;
  telefoonnummer: string;
  email: string;
  notities: string;
}

const EMPTY_FORM: CustomerFormState = {
  naam: "",
  straat: "",
  huisnummer: "",
  postcode: "",
  plaats: "",
  contactpersoon: "",
  telefoonnummer: "",
  email: "",
  notities: "",
};

function CustomerFormDialog({
  customer,
  trigger,
}: {
  customer?: Customer;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CustomerFormState>(
    customer
      ? {
          naam: customer.naam,
          straat: customer.straat,
          huisnummer: customer.huisnummer,
          postcode: customer.postcode,
          plaats: customer.plaats,
          contactpersoon: customer.contactpersoon ?? "",
          telefoonnummer: customer.telefoonnummer ?? "",
          email: customer.email ?? "",
          notities: customer.notities ?? "",
        }
      : EMPTY_FORM,
  );
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();
  const isPending = createCustomer.isPending || updateCustomer.isPending;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      naam: form.naam,
      straat: form.straat,
      huisnummer: form.huisnummer,
      postcode: form.postcode,
      plaats: form.plaats,
      contactpersoon: form.contactpersoon || null,
      telefoonnummer: form.telefoonnummer || null,
      email: form.email || null,
      notities: form.notities || null,
    };
    if (customer) {
      await updateCustomer.mutateAsync({ id: customer.id, ...payload });
    } else {
      await createCustomer.mutateAsync(payload);
      setForm(EMPTY_FORM);
    }
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{customer ? "Klant bewerken" : "Nieuwe klant"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="naam">Naam</Label>
            <Input
              id="naam"
              required
              value={form.naam}
              onChange={(e) => setForm({ ...form, naam: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="col-span-2 grid gap-1.5">
              <Label htmlFor="straat">Straat</Label>
              <Input
                id="straat"
                required
                value={form.straat}
                onChange={(e) => setForm({ ...form, straat: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="huisnummer">Huisnr.</Label>
              <Input
                id="huisnummer"
                required
                value={form.huisnummer}
                onChange={(e) => setForm({ ...form, huisnummer: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="postcode">Postcode</Label>
              <Input
                id="postcode"
                required
                value={form.postcode}
                onChange={(e) => setForm({ ...form, postcode: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="plaats">Plaats</Label>
              <Input
                id="plaats"
                required
                value={form.plaats}
                onChange={(e) => setForm({ ...form, plaats: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="contactpersoon">Contactpersoon</Label>
              <Input
                id="contactpersoon"
                value={form.contactpersoon}
                onChange={(e) => setForm({ ...form, contactpersoon: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="telefoonnummer">Telefoon</Label>
              <Input
                id="telefoonnummer"
                value={form.telefoonnummer}
                onChange={(e) => setForm({ ...form, telefoonnummer: e.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="notities">Notities</Label>
            <Textarea
              id="notities"
              value={form.notities}
              onChange={(e) => setForm({ ...form, notities: e.target.value })}
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {customer ? "Opslaan" : "Klant aanmaken"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NewContractForm({ customerId }: { customerId: string }) {
  const [frequentie, setFrequentie] = useState<ContractFrequency>(12);
  const [startdatum, setStartdatum] = useState(new Date().toISOString().slice(0, 10));
  const [notities, setNotities] = useState("");
  const createContract = useCreateContract();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await createContract.mutateAsync({
      customerId,
      frequentie,
      startdatum,
      notities: notities || null,
    });
    setNotities("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2 rounded-md border p-3">
      <div className="grid gap-1.5">
        <Label>Frequentie</Label>
        <Select
          value={String(frequentie)}
          onValueChange={(v) => setFrequentie(Number(v) as ContractFrequency)}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONTRACT_FREQUENCIES.map((f) => (
              <SelectItem key={f} value={String(f)}>
                {formatFrequency(f)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5">
        <Label>Startdatum</Label>
        <Input type="date" value={startdatum} onChange={(e) => setStartdatum(e.target.value)} />
      </div>
      <div className="grid min-w-40 flex-1 gap-1.5">
        <Label>Notities</Label>
        <Input
          value={notities}
          onChange={(e) => setNotities(e.target.value)}
          placeholder="Type behandeling"
        />
      </div>
      <Button type="submit" disabled={createContract.isPending}>
        Contract toevoegen
      </Button>
    </form>
  );
}

function ContractRow({ contract }: { contract: Contract }) {
  const updateContract = useUpdateContract();
  const endContract = useEndContract();

  return (
    <TableRow>
      <TableCell>{formatFrequency(contract.frequentie)}</TableCell>
      <TableCell>{formatDate(contract.startdatum)}</TableCell>
      <TableCell>{formatDate(contract.laatsteBezoekDatum)}</TableCell>
      <TableCell>{formatDate(contract.volgendeVerwachteDatum)}</TableCell>
      <TableCell>
        <Badge variant={contract.status === "actief" ? "default" : "secondary"}>
          {CONTRACT_STATUS_LABELS[contract.status]}
        </Badge>
      </TableCell>
      <TableCell className="space-x-2 text-right">
        {contract.status === "actief" && (
          <Button
            size="sm"
            variant="outline"
            disabled={updateContract.isPending}
            onClick={() => updateContract.mutate({ id: contract.id, status: "gepauzeerd" })}
          >
            Pauzeren
          </Button>
        )}
        {contract.status === "gepauzeerd" && (
          <Button
            size="sm"
            variant="outline"
            disabled={updateContract.isPending}
            onClick={() => updateContract.mutate({ id: contract.id, status: "actief" })}
          >
            Hervatten
          </Button>
        )}
        {contract.status !== "beeindigd" && (
          <Button
            size="sm"
            variant="destructive"
            disabled={endContract.isPending}
            onClick={() => {
              if (confirm("Contract beëindigen?")) endContract.mutate(contract.id);
            }}
          >
            Beëindigen
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}

function ContractsDialog({ customer }: { customer: Customer }) {
  const [open, setOpen] = useState(false);
  const { data: contracts, isLoading } = useContracts(open ? customer.id : undefined);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Contracten
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Contracten — {customer.naam}</DialogTitle>
        </DialogHeader>
        <NewContractForm customerId={customer.id} />
        {isLoading && <p className="text-sm text-muted-foreground">Laden...</p>}
        {contracts && contracts.length === 0 && (
          <p className="text-sm text-muted-foreground">Nog geen contracten voor deze klant.</p>
        )}
        {contracts && contracts.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Frequentie</TableHead>
                <TableHead>Start</TableHead>
                <TableHead>Laatste bezoek</TableHead>
                <TableHead>Volgende verwacht</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contracts.map((c) => (
                <ContractRow key={c.id} contract={c} />
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const { data: customers, isLoading } = useCustomers(search || undefined);
  const deactivateCustomer = useDeactivateCustomer();

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Klanten &amp; contracten</CardTitle>
        <CustomerFormDialog trigger={<Button>Nieuwe klant</Button>} />
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          placeholder="Zoek op naam, postcode of plaats..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        {isLoading && <p className="text-sm text-muted-foreground">Laden...</p>}
        {customers && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Naam</TableHead>
                <TableHead>Adres</TableHead>
                <TableHead>Postcode</TableHead>
                <TableHead>Plaats</TableHead>
                <TableHead>Telefoon</TableHead>
                <TableHead className="text-right">Acties</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.naam}</TableCell>
                  <TableCell>
                    {customer.straat} {customer.huisnummer}
                  </TableCell>
                  <TableCell>{customer.postcode}</TableCell>
                  <TableCell>{customer.plaats}</TableCell>
                  <TableCell>{customer.telefoonnummer ?? "—"}</TableCell>
                  <TableCell className="space-x-2 text-right">
                    <ContractsDialog customer={customer} />
                    <CustomerFormDialog
                      customer={customer}
                      trigger={
                        <Button size="sm" variant="outline">
                          Bewerken
                        </Button>
                      }
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={deactivateCustomer.isPending}
                      onClick={() => {
                        if (confirm(`Klant "${customer.naam}" deactiveren?`)) {
                          deactivateCustomer.mutate(customer.id);
                        }
                      }}
                    >
                      Deactiveren
                    </Button>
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
