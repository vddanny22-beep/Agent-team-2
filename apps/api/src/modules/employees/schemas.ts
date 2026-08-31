import { z } from "zod";
import { EMPLOYEE_ROLES } from "@service-scheduling/shared";

export const createEmployeeSchema = z.object({
  naam: z.string().trim().min(1, "Naam is verplicht"),
  email: z.email("Ongeldig e-mailadres"),
  rol: z.enum(EMPLOYEE_ROLES),
  telefoonnummer: z.string().trim().min(1).nullish(),
  dagdoel: z.number().int().positive().max(20).optional(),
});

export const updateEmployeeSchema = z.object({
  naam: z.string().trim().min(1).optional(),
  email: z.email().optional(),
  rol: z.enum(EMPLOYEE_ROLES).optional(),
  telefoonnummer: z.string().trim().min(1).nullish(),
  actief: z.boolean().optional(),
  dagdoel: z.number().int().positive().max(20).optional(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
