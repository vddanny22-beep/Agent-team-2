import { z } from "zod";

export const createPostalAreaSchema = z.object({
  medewerkerId: z.uuid(),
  // Bewust variabele prefix-lengte (§5/§10.4 PLAN.md) — geen vaste-lengte-restrictie.
  postcodePrefix: z
    .string()
    .trim()
    .regex(/^[0-9]{1,4}$/, "Postcode-prefix moet 1 tot 4 cijfers zijn"),
  actiefVanaf: z.iso.date().optional(),
  actiefTot: z.iso.date().nullish(),
  notitie: z.string().trim().min(1).nullish(),
});

export const updatePostalAreaSchema = z.object({
  postcodePrefix: z
    .string()
    .trim()
    .regex(/^[0-9]{1,4}$/, "Postcode-prefix moet 1 tot 4 cijfers zijn")
    .optional(),
  actiefVanaf: z.iso.date().optional(),
  actiefTot: z.iso.date().nullish(),
  notitie: z.string().trim().min(1).nullish(),
});

export type CreatePostalAreaInput = z.infer<typeof createPostalAreaSchema>;
export type UpdatePostalAreaInput = z.infer<typeof updatePostalAreaSchema>;
