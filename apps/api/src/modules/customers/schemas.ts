import { z } from "zod";

export const createCustomerSchema = z.object({
  naam: z.string().trim().min(1, "Naam is verplicht"),
  straat: z.string().trim().min(1, "Straat is verplicht"),
  huisnummer: z.string().trim().min(1, "Huisnummer is verplicht"),
  postcode: z.string().trim().min(1, "Postcode is verplicht"),
  plaats: z.string().trim().min(1, "Plaats is verplicht"),
  contactpersoon: z.string().trim().min(1).nullish(),
  telefoonnummer: z.string().trim().min(1).nullish(),
  email: z.email().nullish(),
  notities: z.string().trim().min(1).nullish(),
});

export const updateCustomerSchema = z.object({
  naam: z.string().trim().min(1).optional(),
  straat: z.string().trim().min(1).optional(),
  huisnummer: z.string().trim().min(1).optional(),
  postcode: z.string().trim().min(1).optional(),
  plaats: z.string().trim().min(1).optional(),
  contactpersoon: z.string().trim().min(1).nullish(),
  telefoonnummer: z.string().trim().min(1).nullish(),
  email: z.email().nullish(),
  notities: z.string().trim().min(1).nullish(),
  actief: z.boolean().optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
