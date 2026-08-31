/**
 * Seed-script met realistische testdata: 12 medewerkers (2 planners + 10 buitendienst),
 * ~70 klanten met contracten (wisselende frequenties, deels achterstallig), een handvol
 * postcodegebied-toewijzingen (variabele prefix-lengte, zie §5/§10.4 PLAN.md) en een handvol
 * losse jobs met wisselend spoedniveau.
 *
 * Idempotent: verwijdert bestaande data (in FK-veilige volgorde) voordat opnieuw wordt gezaaid.
 */
import { PrismaClient, JobUrgency, JobStatus } from "@prisma/client";
import { frequencyFromNumber, intervalDaysForFrequency } from "../src/lib/frequency.js";
import type { ContractFrequency } from "@service-scheduling/shared";

const prisma = new PrismaClient();

const COMPANY_DOMAIN = "plaagexpert.nl";

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function toDateOnly(date: Date): Date {
  return new Date(date.toISOString().slice(0, 10));
}

function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const today = toDateOnly(new Date());

// Regio's met eigen postcode-prefix-reeks, zodat postcodeclustering (§6) zinvol te testen is.
const REGIONS = [
  { naam: "Rotterdam-centrum", prefix: "30", plaats: "Rotterdam" },
  { naam: "Rotterdam-zuid", prefix: "31", plaats: "Rotterdam" },
  { naam: "Schiedam", prefix: "312", plaats: "Schiedam" },
  { naam: "Delft", prefix: "26", plaats: "Delft" },
  { naam: "Den Haag-centrum", prefix: "25", plaats: "Den Haag" },
  { naam: "Den Haag-noord", prefix: "252", plaats: "Den Haag" },
  { naam: "Leiden", prefix: "23", plaats: "Leiden" },
  { naam: "Gouda", prefix: "28", plaats: "Gouda" },
  { naam: "Dordrecht", prefix: "33", plaats: "Dordrecht" },
  { naam: "Zoetermeer", prefix: "27", plaats: "Zoetermeer" },
] as const;

const STREETS = [
  "Dorpsstraat",
  "Kerkweg",
  "Molenlaan",
  "Industrieweg",
  "Stationsstraat",
  "Havenkade",
  "Parklaan",
  "Schoolstraat",
  "Nieuwstraat",
  "Vlietweg",
];

const CUSTOMER_TYPES = [
  "Restaurant",
  "Supermarkt",
  "Bakkerij",
  "Kantoorpand",
  "Loods",
  "Zorginstelling",
  "Horecabedrijf",
  "Woonhuis",
  "Hotel",
  "Sportschool",
];

function randomPostcode(prefix: string): string {
  const remainingDigits = Math.max(0, 4 - prefix.length);
  let digits = prefix;
  for (let i = 0; i < remainingDigits; i++) digits += randomInt(0, 9).toString();
  const letters =
    String.fromCharCode(65 + randomInt(0, 25)) + String.fromCharCode(65 + randomInt(0, 25));
  return `${digits}${letters}`;
}

async function main() {
  console.log("Bestaande data wissen...");
  await prisma.visit.deleteMany();
  await prisma.job.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.postalAreaAssignment.deleteMany();
  await prisma.employee.deleteMany();

  console.log("Medewerkers aanmaken...");
  const planners = await Promise.all(
    [
      { naam: "Iris Bakker", email: `iris.bakker@${COMPANY_DOMAIN}` },
      { naam: "Tom de Vries", email: `tom.devries@${COMPANY_DOMAIN}` },
    ].map((p) =>
      prisma.employee.create({
        data: { ...p, rol: "planner", telefoonnummer: `06${randomInt(10000000, 99999999)}` },
      }),
    ),
  );

  const veldNamen = [
    "Jan Jansen",
    "Piet Smit",
    "Karel de Groot",
    "Mo Amrani",
    "Sanne Visser",
    "Bram Mulder",
    "Nina de Boer",
    "Erik Peters",
    "Lotte Dekker",
    "Ahmed Yilmaz",
  ];
  const medewerkers = await Promise.all(
    veldNamen.map((naam, i) =>
      prisma.employee.create({
        data: {
          naam,
          email: `${naam.toLowerCase().replace(/\s+/g, ".")}@${COMPANY_DOMAIN}`,
          rol: "medewerker",
          telefoonnummer: `06${randomInt(10000000, 99999999)}`,
          dagdoel: i === 9 ? 5 : 7, // laatste medewerker werkt parttime, kleiner dagdoel
        },
      }),
    ),
  );

  console.log("Postcodegebied-toewijzingen aanmaken...");
  // Elke medewerker krijgt 1-2 regio's; prefix-lengte varieert bewust (2 t/m 4 cijfers).
  const shuffledRegions = [...REGIONS].sort(() => Math.random() - 0.5);
  for (let i = 0; i < medewerkers.length; i++) {
    const regio1 = shuffledRegions[i % shuffledRegions.length];
    await prisma.postalAreaAssignment.create({
      data: {
        medewerkerId: medewerkers[i].id,
        postcodePrefix: regio1.prefix,
        actiefVanaf: addDays(today, -180),
        notitie: `Hoofdgebied: ${regio1.naam}`,
      },
    });
    // Ongeveer de helft van de medewerkers krijgt een tweede, fijnmaziger gebied.
    if (i % 2 === 0) {
      const regio2 = shuffledRegions[(i + 3) % shuffledRegions.length];
      const finePrefix = regio2.prefix + randomInt(0, 9).toString();
      await prisma.postalAreaAssignment.create({
        data: {
          medewerkerId: medewerkers[i].id,
          postcodePrefix: finePrefix,
          actiefVanaf: addDays(today, -90),
          notitie: `Aanvullend, fijnmazig: ${regio2.naam}`,
        },
      });
    }
  }

  console.log("Klanten en contracten aanmaken...");
  const frequencies: ContractFrequency[] = [4, 6, 8, 12, 26, 52];
  const customerCount = 70;
  for (let i = 0; i < customerCount; i++) {
    const region = randomItem(REGIONS);
    const type = randomItem(CUSTOMER_TYPES);
    const customer = await prisma.customer.create({
      data: {
        naam: `${type} ${randomItem(STREETS)} ${i + 1}`,
        straat: randomItem(STREETS),
        huisnummer: String(randomInt(1, 250)),
        postcode: randomPostcode(region.prefix),
        plaats: region.plaats,
        contactpersoon: randomItem(["Dhr. Jansen", "Mevr. de Vries", "Dhr. Smit", "Mevr. Bakker"]),
        telefoonnummer: `010${randomInt(1000000, 9999999)}`,
        email: `klant${i + 1}@voorbeeld.nl`,
        actief: Math.random() > 0.05,
      },
    });

    const frequentie = randomItem(frequencies);
    const intervalDays = intervalDaysForFrequency(frequentie);
    const startdatum = addDays(today, -randomInt(200, 700));

    // Verdeling: ~40% duidelijk achterstallig, ~35% bijna aan de beurt, ~15% net bezocht,
    // ~10% nog nooit bezocht (nieuw contract, alleen startdatum).
    const bucket = Math.random();
    let laatsteBezoekDatum: Date | null;
    if (bucket < 0.1) {
      laatsteBezoekDatum = null;
    } else if (bucket < 0.5) {
      // Achterstallig: laatste bezoek langer geleden dan het interval.
      laatsteBezoekDatum = addDays(today, -(intervalDays + randomInt(3, 60)));
    } else if (bucket < 0.85) {
      // Bijna aan de beurt: net binnen het interval.
      laatsteBezoekDatum = addDays(today, -(intervalDays - randomInt(0, 10)));
    } else {
      // Recent bezocht, nog geen haast.
      laatsteBezoekDatum = addDays(today, -randomInt(1, Math.max(1, Math.floor(intervalDays / 3))));
    }

    const volgendeVerwachteDatum = laatsteBezoekDatum
      ? addDays(laatsteBezoekDatum, intervalDays)
      : addDays(startdatum, intervalDays);

    await prisma.contract.create({
      data: {
        customerId: customer.id,
        frequentie: frequencyFromNumber(frequentie),
        startdatum,
        status: Math.random() > 0.08 ? "actief" : "gepauzeerd",
        laatsteBezoekDatum,
        volgendeVerwachteDatum,
        notities: "Standaard ongediertebestrijding, geen bijzonderheden.",
      },
    });
  }

  console.log("Jobs aanmaken...");
  const allCustomers = await prisma.customer.findMany({ take: 20 });
  const jobsData: Array<{
    omschrijving: string;
    spoedniveau: JobUrgency;
    status: JobStatus;
    withCustomer: boolean;
  }> = [
    {
      omschrijving: "Wespennest onder dakgoot",
      spoedniveau: "zeer_spoed",
      status: "open",
      withCustomer: false,
    },
    {
      omschrijving: "Rattenoverlast in kelder",
      spoedniveau: "spoed",
      status: "open",
      withCustomer: true,
    },
    {
      omschrijving: "Muizen in keuken horeca",
      spoedniveau: "spoed",
      status: "open",
      withCustomer: true,
    },
    {
      omschrijving: "Wespennest bij schuur",
      spoedniveau: "zeer_spoed",
      status: "open",
      withCustomer: false,
    },
    {
      omschrijving: "Kakkerlakken gesignaleerd in magazijn",
      spoedniveau: "spoed",
      status: "open",
      withCustomer: true,
    },
    {
      omschrijving: "Preventieve inspectie na klacht buren",
      spoedniveau: "normaal",
      status: "open",
      withCustomer: false,
    },
    {
      omschrijving: "Duivenoverlast op dak",
      spoedniveau: "normaal",
      status: "open",
      withCustomer: true,
    },
    {
      omschrijving: "Mierenplaag in tuin",
      spoedniveau: "normaal",
      status: "open",
      withCustomer: false,
    },
    {
      omschrijving: "Wespennest bij kinderdagverblijf",
      spoedniveau: "zeer_spoed",
      status: "open",
      withCustomer: true,
    },
    {
      omschrijving: "Vlooien geconstateerd na verhuizing",
      spoedniveau: "normaal",
      status: "afgerond",
      withCustomer: false,
    },
  ];

  const createdJobs = [];
  for (const jobData of jobsData) {
    const region = randomItem(REGIONS);
    const customer = jobData.withCustomer ? randomItem(allCustomers) : null;
    const job = await prisma.job.create({
      data: {
        klantId: customer?.id ?? null,
        adres: customer ? null : `${randomItem(STREETS)} ${randomInt(1, 200)}`,
        postcode: customer ? customer.postcode : randomPostcode(region.prefix),
        omschrijving: jobData.omschrijving,
        spoedniveau: jobData.spoedniveau,
        status: jobData.status,
        bron: "email",
        aangemaaktDoor: randomItem(planners).id,
      },
    });
    createdJobs.push(job);
  }

  console.log("Voorbeeld-dagplanning aanmaken voor eerste medewerker...");
  const eersteMedewerker = medewerkers[0];
  const eersteMedewerkerContracten = await prisma.contract.findMany({
    where: { status: "actief" },
    take: 3,
    orderBy: { volgendeVerwachteDatum: "asc" },
  });
  let volgordePositie = 1;
  for (const contract of eersteMedewerkerContracten) {
    await prisma.visit.create({
      data: {
        type: "contract_bezoek",
        contractId: contract.id,
        medewerkerId: eersteMedewerker.id,
        geplandeDatum: today,
        volgordePositie: volgordePositie++,
        status: "gepland",
        aangemaaktDoor: planners[0].id,
      },
    });
  }
  const spoedJob = createdJobs.find((j) => j.spoedniveau === "zeer_spoed");
  if (spoedJob) {
    await prisma.visit.create({
      data: {
        type: "job",
        jobId: spoedJob.id,
        medewerkerId: eersteMedewerker.id,
        geplandeDatum: today,
        volgordePositie: volgordePositie++,
        status: "gepland",
        aangemaaktDoor: planners[0].id,
      },
    });
    await prisma.job.update({ where: { id: spoedJob.id }, data: { status: "ingepland" } });
  }

  console.log(
    `Klaar: ${planners.length + medewerkers.length} medewerkers, ${customerCount} klanten/contracten, ${jobsData.length} jobs, ${volgordePositie - 1} voorbeeld-bezoeken.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
