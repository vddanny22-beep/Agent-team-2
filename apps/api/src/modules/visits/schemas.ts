import { z } from "zod";
import { VISIT_STATUSES, VISIT_TYPES } from "@service-scheduling/shared";

export const createVisitSchema = z
  .object({
    type: z.enum(VISIT_TYPES),
    contractId: z.uuid().nullish(),
    jobId: z.uuid().nullish(),
    medewerkerId: z.uuid(),
    geplandeDatum: z.iso.date(),
    volgordePositie: z.number().int().positive().optional(),
  })
  .refine(
    (data) =>
      data.type === "contract_bezoek"
        ? Boolean(data.contractId) && !data.jobId
        : Boolean(data.jobId) && !data.contractId,
    {
      message:
        "Bij type contract_bezoek is contractId verplicht, bij type job is jobId verplicht (niet beide)",
      path: ["type"],
    },
  );

export const rescheduleVisitSchema = z.object({
  medewerkerId: z.uuid().optional(),
  geplandeDatum: z.iso.date().optional(),
  volgordePositie: z.number().int().positive().optional(),
});

export const reorderVisitsSchema = z.object({
  medewerkerId: z.uuid(),
  geplandeDatum: z.iso.date(),
  orderedVisitIds: z.array(z.uuid()).min(1),
});

export const updateVisitStatusSchema = z
  .object({
    status: z.enum(VISIT_STATUSES),
    redenNietAfgerond: z.string().trim().min(1).optional(),
  })
  .refine((data) => data.status !== "niet_afgerond" || Boolean(data.redenNietAfgerond), {
    message: "redenNietAfgerond is verplicht bij status niet_afgerond",
    path: ["redenNietAfgerond"],
  });

export const listVisitsQuerySchema = z.object({
  medewerkerId: z.uuid().optional(),
  datum: z.iso.date().optional(),
  van: z.iso.date().optional(),
  tot: z.iso.date().optional(),
  status: z.enum(VISIT_STATUSES).optional(),
});

export const mineQuerySchema = z.object({
  datum: z.iso.date().optional(),
});

export const upcomingQuerySchema = z.object({
  vanaf: z.iso.date().optional(),
  dagen: z.coerce.number().int().positive().max(60).optional(),
});

export type CreateVisitInput = z.infer<typeof createVisitSchema>;
export type RescheduleVisitInput = z.infer<typeof rescheduleVisitSchema>;
export type ReorderVisitsInput = z.infer<typeof reorderVisitsSchema>;
export type UpdateVisitStatusInput = z.infer<typeof updateVisitStatusSchema>;
