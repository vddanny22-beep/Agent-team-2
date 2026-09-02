import { describe, expect, it } from "vitest";
import type { ContractCandidate, JobCandidate } from "@service-scheduling/shared";
import { suggestDailySchedule } from "./suggestDailySchedule.js";

const TODAY = "2026-06-15";

function contract(overrides: Partial<ContractCandidate> = {}): ContractCandidate {
  return {
    kind: "contract",
    contractId: "contract-1",
    customerId: "customer-1",
    postcode: "3011AB",
    volgendeVerwachteDatum: TODAY,
    ...overrides,
  };
}

function job(overrides: Partial<JobCandidate> = {}): JobCandidate {
  return {
    kind: "job",
    jobId: "job-1",
    customerId: null,
    postcode: "3011AB",
    spoedniveau: "normaal",
    ...overrides,
  };
}

describe("suggestDailySchedule", () => {
  it("geeft een lege lijst terug bij lege input", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 7,
      contractCandidates: [],
      jobCandidates: [],
    });
    expect(result).toEqual([]);
  });

  it("zet een zeer_spoed job altijd bovenaan, ongeacht achterstand van contracten", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 7,
      contractCandidates: [
        contract({ contractId: "c-oud", volgendeVerwachteDatum: "2026-01-01" }), // sterk achterstallig
      ],
      jobCandidates: [job({ jobId: "j-spoed", spoedniveau: "zeer_spoed" })],
    });
    expect(result[0].jobId).toBe("j-spoed");
    expect(result[0].reden).toMatch(/zeer spoedeisend/i);
  });

  it("zet spoed-jobs vóór achterstallige contracten, maar ná zeer_spoed-jobs", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 7,
      contractCandidates: [contract({ contractId: "c-1", volgendeVerwachteDatum: "2026-01-01" })],
      jobCandidates: [
        job({ jobId: "j-zeerspoed", spoedniveau: "zeer_spoed" }),
        job({ jobId: "j-spoed", spoedniveau: "spoed" }),
      ],
    });
    expect(result.map((r) => r.jobId ?? r.contractId)).toEqual(["j-zeerspoed", "j-spoed", "c-1"]);
  });

  it("plaatst een achterstallig contract vóór een contract dat nog op tijd is", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 7,
      contractCandidates: [
        contract({ contractId: "c-op-tijd", volgendeVerwachteDatum: "2026-06-20" }), // nog niet zo ver
        contract({ contractId: "c-achterstallig", volgendeVerwachteDatum: "2026-06-01" }), // 14 dagen te laat
      ],
      jobCandidates: [],
    });
    expect(result.map((r) => r.contractId)).toEqual(["c-achterstallig", "c-op-tijd"]);
    expect(result[0].reden).toMatch(/achterstallig/i);
  });

  it("sorteert meer achterstallige contracten vóór minder achterstallige contracten", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 7,
      contractCandidates: [
        contract({ contractId: "c-5-dagen", volgendeVerwachteDatum: "2026-06-10" }),
        contract({ contractId: "c-40-dagen", volgendeVerwachteDatum: "2026-05-06" }),
        contract({ contractId: "c-20-dagen", volgendeVerwachteDatum: "2026-05-26" }),
      ],
      jobCandidates: [],
    });
    expect(result.map((r) => r.contractId)).toEqual(["c-40-dagen", "c-20-dagen", "c-5-dagen"]);
  });

  it("clustert kandidaten met dezelfde postcode-prefix binnen eenzelfde achterstand-band", () => {
    // Alle drie contracten zijn tussen 1 en 6 dagen te laat -> zelfde band (0-7 dagen).
    // Verwacht: geclusterd op postcode i.p.v. strikt op exacte achterstand-volgorde.
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 7,
      contractCandidates: [
        contract({ contractId: "c-a1", postcode: "3011AB", volgendeVerwachteDatum: "2026-06-14" }), // 1 dag
        contract({ contractId: "c-b1", postcode: "2511XY", volgendeVerwachteDatum: "2026-06-10" }), // 5 dagen
        contract({ contractId: "c-a2", postcode: "3011CD", volgendeVerwachteDatum: "2026-06-09" }), // 6 dagen
      ],
      jobCandidates: [],
    });
    // Beide 3011-postcodes staan bij elkaar (geclusterd), ondanks dat c-b1 (2511) een lagere
    // achterstand heeft dan c-a2 (3011) — clustering wint binnen dezelfde achterstand-band.
    const postcodeVolgorde = result.map((r) => r.postcode.slice(0, 4));
    expect(postcodeVolgorde).toEqual(["2511", "3011", "3011"]);
    expect(result.map((r) => r.contractId)).toEqual(["c-b1", "c-a2", "c-a1"]);
  });

  it("vult aan tot het dagdoel met normaal-jobs en nog-niet-achterstallige contracten", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 3,
      contractCandidates: [
        contract({ contractId: "c-bijna", volgendeVerwachteDatum: "2026-06-17" }), // over 2 dagen
      ],
      jobCandidates: [job({ jobId: "j-normaal", spoedniveau: "normaal" })],
    });
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.jobId ?? r.contractId)).toEqual(["j-normaal", "c-bijna"]);
    expect(result[1].reden).toMatch(/nog niet achterstallig/i);
  });

  it("beperkt de output tot het dagdoel, ook als er meer kandidaten zijn", () => {
    const contracts = Array.from({ length: 10 }, (_, i) =>
      contract({ contractId: `c-${i}`, volgendeVerwachteDatum: "2026-05-01" }),
    );
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 4,
      contractCandidates: contracts,
      jobCandidates: [],
    });
    expect(result).toHaveLength(4);
    expect(result.map((r) => r.volgordePositie)).toEqual([1, 2, 3, 4]);
  });

  it("laat contracten die nog niet aan de beurt zijn weg als het dagdoel al gehaald is met achterstallige/spoedkandidaten", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 1,
      contractCandidates: [
        contract({ contractId: "c-achterstallig", volgendeVerwachteDatum: "2026-06-01" }),
        contract({ contractId: "c-niet-aan-de-beurt", volgendeVerwachteDatum: "2026-08-01" }),
      ],
      jobCandidates: [],
    });
    expect(result).toHaveLength(1);
    expect(result[0].contractId).toBe("c-achterstallig");
  });

  it("nummert volgordePositie oplopend vanaf 1", () => {
    const result = suggestDailySchedule({
      today: TODAY,
      dailyTarget: 7,
      contractCandidates: [
        contract({ contractId: "c-1", volgendeVerwachteDatum: "2026-06-01" }),
        contract({ contractId: "c-2", volgendeVerwachteDatum: "2026-06-02" }),
      ],
      jobCandidates: [],
    });
    expect(result.map((r) => r.volgordePositie)).toEqual([1, 2]);
  });
});
