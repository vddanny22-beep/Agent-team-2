import { useQuery } from "@tanstack/react-query";
import type { SuggestedVisit } from "@service-scheduling/shared";
import { api } from "@/lib/api";

export interface SuggestedVisitDetail extends SuggestedVisit {
  klantNaam: string | null;
  adres: string | null;
  omschrijving: string | null;
}

export interface SuggestionsResult {
  datum: string;
  dailyTarget: number;
  matchedPrefixes: string[];
  suggestions: SuggestedVisitDetail[];
}

export function useSuggestions(employeeId?: string, datum?: string) {
  return useQuery({
    queryKey: ["suggestions", { employeeId, datum }],
    queryFn: () => api.get<SuggestionsResult>("/suggestions", { employeeId, datum }),
    enabled: false, // wordt handmatig getriggerd door de "Genereren"-knop
  });
}
