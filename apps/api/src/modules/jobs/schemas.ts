import { z } from "zod";
import { JOB_STATUSES, JOB_URGENCIES } from "@service-scheduling/shared";

/**
 * Een job heeft óf een klantId óf een los adres+postcode (zie §5/§10.6 PLAN.md).
 */
export const createJobSchema = z
  .object({
    klantId: z.uuid().nullish(),
    adres: z.string().trim().min(1).nullish(),
    postcode: z.string().trim().min(1).nullish(),
    omschrijving: z.string().trim().min(1, "Omschrijving is verplicht"),
    spoedniveau: z.enum(JOB_URGENCIES).optional(),
  })
  .refine((data) => Boolean(data.klantId) || Boolean(data.postcode), {
    message: "Geef óf een klantId óf een postcode/adres op",
    path: ["postcode"],
  });

export const updateJobSchema = z.object({
  klantId: z.uuid().nullish(),
  adres: z.string().trim().min(1).nullish(),
  postcode: z.string().trim().min(1).nullish(),
  omschrijving: z.string().trim().min(1).optional(),
  spoedniveau: z.enum(JOB_URGENCIES).optional(),
  status: z.enum(JOB_STATUSES).optional(),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
