-- CreateEnum
CREATE TYPE "EmployeeRole" AS ENUM ('planner', 'medewerker');

-- CreateEnum
CREATE TYPE "ContractFrequency" AS ENUM ('F4', 'F6', 'F8', 'F12', 'F26', 'F52');

-- CreateEnum
CREATE TYPE "ContractStatus" AS ENUM ('actief', 'gepauzeerd', 'beeindigd');

-- CreateEnum
CREATE TYPE "JobUrgency" AS ENUM ('normaal', 'spoed', 'zeer_spoed');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('open', 'ingepland', 'afgerond', 'geannuleerd');

-- CreateEnum
CREATE TYPE "JobSource" AS ENUM ('email');

-- CreateEnum
CREATE TYPE "VisitType" AS ENUM ('contract_bezoek', 'job');

-- CreateEnum
CREATE TYPE "VisitStatus" AS ENUM ('gepland', 'in_uitvoering', 'afgerond', 'niet_afgerond', 'geannuleerd');

-- CreateTable
CREATE TABLE "employees" (
    "id" TEXT NOT NULL,
    "naam" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "rol" "EmployeeRole" NOT NULL,
    "telefoonnummer" TEXT,
    "actief" BOOLEAN NOT NULL DEFAULT true,
    "dagdoel" INTEGER NOT NULL DEFAULT 7,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gewijzigdOp" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "postal_area_assignments" (
    "id" TEXT NOT NULL,
    "medewerkerId" TEXT NOT NULL,
    "postcodePrefix" TEXT NOT NULL,
    "actiefVanaf" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actiefTot" DATE,
    "notitie" TEXT,

    CONSTRAINT "postal_area_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "naam" TEXT NOT NULL,
    "straat" TEXT NOT NULL,
    "huisnummer" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "plaats" TEXT NOT NULL,
    "contactpersoon" TEXT,
    "telefoonnummer" TEXT,
    "email" TEXT,
    "notities" TEXT,
    "actief" BOOLEAN NOT NULL DEFAULT true,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gewijzigdOp" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contracts" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "frequentie" "ContractFrequency" NOT NULL,
    "startdatum" DATE NOT NULL,
    "einddatum" DATE,
    "status" "ContractStatus" NOT NULL DEFAULT 'actief',
    "laatsteBezoekDatum" DATE,
    "volgendeVerwachteDatum" DATE,
    "notities" TEXT,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gewijzigdOp" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contracts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" TEXT NOT NULL,
    "klantId" TEXT,
    "adres" TEXT,
    "postcode" TEXT,
    "omschrijving" TEXT NOT NULL,
    "spoedniveau" "JobUrgency" NOT NULL DEFAULT 'normaal',
    "status" "JobStatus" NOT NULL DEFAULT 'open',
    "bron" "JobSource" NOT NULL DEFAULT 'email',
    "aangemaaktDoor" TEXT NOT NULL,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visits" (
    "id" TEXT NOT NULL,
    "type" "VisitType" NOT NULL,
    "contractId" TEXT,
    "jobId" TEXT,
    "medewerkerId" TEXT NOT NULL,
    "geplandeDatum" DATE NOT NULL,
    "volgordePositie" INTEGER NOT NULL,
    "status" "VisitStatus" NOT NULL DEFAULT 'gepland',
    "redenNietAfgerond" TEXT,
    "aangemaaktDoor" TEXT NOT NULL,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gewijzigdOp" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "visits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employees_email_key" ON "employees"("email");

-- CreateIndex
CREATE INDEX "postal_area_assignments_medewerkerId_idx" ON "postal_area_assignments"("medewerkerId");

-- CreateIndex
CREATE INDEX "postal_area_assignments_postcodePrefix_idx" ON "postal_area_assignments"("postcodePrefix");

-- CreateIndex
CREATE INDEX "customers_postcode_idx" ON "customers"("postcode");

-- CreateIndex
CREATE INDEX "contracts_customerId_idx" ON "contracts"("customerId");

-- CreateIndex
CREATE INDEX "contracts_status_idx" ON "contracts"("status");

-- CreateIndex
CREATE INDEX "jobs_klantId_idx" ON "jobs"("klantId");

-- CreateIndex
CREATE INDEX "jobs_status_idx" ON "jobs"("status");

-- CreateIndex
CREATE INDEX "jobs_postcode_idx" ON "jobs"("postcode");

-- CreateIndex
CREATE UNIQUE INDEX "visits_jobId_key" ON "visits"("jobId");

-- CreateIndex
CREATE INDEX "visits_medewerkerId_geplandeDatum_idx" ON "visits"("medewerkerId", "geplandeDatum");

-- CreateIndex
CREATE INDEX "visits_contractId_idx" ON "visits"("contractId");

-- AddForeignKey
ALTER TABLE "postal_area_assignments" ADD CONSTRAINT "postal_area_assignments_medewerkerId_fkey" FOREIGN KEY ("medewerkerId") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_klantId_fkey" FOREIGN KEY ("klantId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_aangemaaktDoor_fkey" FOREIGN KEY ("aangemaaktDoor") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_medewerkerId_fkey" FOREIGN KEY ("medewerkerId") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_aangemaaktDoor_fkey" FOREIGN KEY ("aangemaaktDoor") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
