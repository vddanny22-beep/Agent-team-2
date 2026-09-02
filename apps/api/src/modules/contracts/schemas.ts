import { z } from "zod";
import { CONTRACT_FREQUENCIES, CONTRACT_STATUSES } from "@service-scheduling/shared";

const frequencySchema = z.union(CONTRACT_FREQUENCIES.map((f) => z.literal(f)));

export const createContractSchema = z.object({
  customerId: z.uuid(),
  frequentie: frequencySchema,
  startdatum: z.iso.date(),
  einddatum: z.iso.date().nullish(),
  status: z.enum(CONTRACT_STATUSES).optional(),
  laatsteBezoekDatum: z.iso.date().nullish(),
  notities: z.string().trim().min(1).nullish(),
});

export const updateContractSchema = z.object({
  frequentie: frequencySchema.optional(),
  startdatum: z.iso.date().optional(),
  einddatum: z.iso.date().nullish(),
  status: z.enum(CONTRACT_STATUSES).optional(),
  laatsteBezoekDatum: z.iso.date().nullish(),
  notities: z.string().trim().min(1).nullish(),
});

export type CreateContractInput = z.infer<typeof createContractSchema>;
export type UpdateContractInput = z.infer<typeof updateContractSchema>;
