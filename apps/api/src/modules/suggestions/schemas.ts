import { z } from "zod";

export const suggestionsQuerySchema = z.object({
  employeeId: z.uuid(),
  datum: z.iso.date(),
});

export type SuggestionsQuery = z.infer<typeof suggestionsQuerySchema>;
