import type {
  Contract as PrismaContract,
  Customer as PrismaCustomer,
  Employee as PrismaEmployee,
  Job as PrismaJob,
  PostalAreaAssignment as PrismaPostalAreaAssignment,
  Prisma,
  Visit as PrismaVisit,
} from "@prisma/client";
import type {
  Contract,
  Customer,
  Employee,
  Job,
  PostalAreaAssignment,
  Visit,
  VisitDetail,
} from "@service-scheduling/shared";
import { frequencyToNumber } from "./frequency.js";

export function toDateOnlyString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function toEmployeeDto(employee: PrismaEmployee): Employee {
  return {
    id: employee.id,
    naam: employee.naam,
    email: employee.email,
    rol: employee.rol,
    telefoonnummer: employee.telefoonnummer,
    actief: employee.actief,
    dagdoel: employee.dagdoel,
    aangemaaktOp: employee.aangemaaktOp.toISOString(),
    gewijzigdOp: employee.gewijzigdOp.toISOString(),
  };
}

export function toPostalAreaAssignmentDto(
  assignment: PrismaPostalAreaAssignment,
): PostalAreaAssignment {
  return {
    id: assignment.id,
    medewerkerId: assignment.medewerkerId,
    postcodePrefix: assignment.postcodePrefix,
    actiefVanaf: toDateOnlyString(assignment.actiefVanaf),
    actiefTot: assignment.actiefTot ? toDateOnlyString(assignment.actiefTot) : null,
    notitie: assignment.notitie,
  };
}

export function toCustomerDto(customer: PrismaCustomer): Customer {
  return {
    id: customer.id,
    naam: customer.naam,
    straat: customer.straat,
    huisnummer: customer.huisnummer,
    postcode: customer.postcode,
    plaats: customer.plaats,
    contactpersoon: customer.contactpersoon,
    telefoonnummer: customer.telefoonnummer,
    email: customer.email,
    notities: customer.notities,
    actief: customer.actief,
  };
}

export function toContractDto(contract: PrismaContract): Contract {
  return {
    id: contract.id,
    customerId: contract.customerId,
    frequentie: frequencyToNumber(contract.frequentie),
    startdatum: toDateOnlyString(contract.startdatum),
    einddatum: contract.einddatum ? toDateOnlyString(contract.einddatum) : null,
    status: contract.status,
    laatsteBezoekDatum: contract.laatsteBezoekDatum
      ? toDateOnlyString(contract.laatsteBezoekDatum)
      : null,
    volgendeVerwachteDatum: contract.volgendeVerwachteDatum
      ? toDateOnlyString(contract.volgendeVerwachteDatum)
      : null,
    notities: contract.notities,
  };
}

export function toJobDto(job: PrismaJob): Job {
  return {
    id: job.id,
    klantId: job.klantId,
    adres: job.adres,
    postcode: job.postcode,
    omschrijving: job.omschrijving,
    spoedniveau: job.spoedniveau,
    status: job.status,
    bron: job.bron,
    aangemaaktDoor: job.aangemaaktDoor,
    aangemaaktOp: job.aangemaaktOp.toISOString(),
  };
}

export function toVisitDto(visit: PrismaVisit): Visit {
  return {
    id: visit.id,
    type: visit.type,
    contractId: visit.contractId,
    jobId: visit.jobId,
    medewerkerId: visit.medewerkerId,
    geplandeDatum: toDateOnlyString(visit.geplandeDatum),
    volgordePositie: visit.volgordePositie,
    status: visit.status,
    redenNietAfgerond: visit.redenNietAfgerond,
    aangemaaktDoor: visit.aangemaaktDoor,
    aangemaaktOp: visit.aangemaaktOp.toISOString(),
    gewijzigdOp: visit.gewijzigdOp.toISOString(),
  };
}

export type VisitWithDetails = Prisma.VisitGetPayload<{
  include: {
    contract: { include: { customer: true } };
    job: { include: { klant: true } };
  };
}>;

/** Verrijkt een Visit met klant-/adres-/omschrijvingsgegevens voor de "mijn dag"-weergave. */
export function toVisitDetailDto(visit: VisitWithDetails): VisitDetail {
  const base = toVisitDto(visit);

  if (visit.type === "contract_bezoek" && visit.contract) {
    const customer = visit.contract.customer;
    return {
      ...base,
      klantNaam: customer.naam,
      adres: `${customer.straat} ${customer.huisnummer}, ${customer.plaats}`,
      postcode: customer.postcode,
      omschrijving: visit.contract.notities,
      spoedniveau: null,
      contractFrequentie: frequencyToNumber(visit.contract.frequentie),
    };
  }

  if (visit.type === "job" && visit.job) {
    const customer = visit.job.klant;
    return {
      ...base,
      klantNaam: customer?.naam ?? null,
      adres: customer
        ? `${customer.straat} ${customer.huisnummer}, ${customer.plaats}`
        : visit.job.adres,
      postcode: visit.job.postcode,
      omschrijving: visit.job.omschrijving,
      spoedniveau: visit.job.spoedniveau,
      contractFrequentie: null,
    };
  }

  return {
    ...base,
    klantNaam: null,
    adres: null,
    postcode: null,
    omschrijving: null,
    spoedniveau: null,
    contractFrequentie: null,
  };
}
