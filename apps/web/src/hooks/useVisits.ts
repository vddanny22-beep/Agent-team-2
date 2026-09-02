import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { VisitDetail, VisitStatus, VisitType } from "@service-scheduling/shared";
import { api } from "@/lib/api";

export interface VisitsFilter {
  medewerkerId?: string;
  datum?: string;
  van?: string;
  tot?: string;
  status?: VisitStatus;
}

export function useVisits(filter: VisitsFilter) {
  return useQuery({
    queryKey: ["visits", filter],
    queryFn: () => api.get<{ visits: VisitDetail[] }>("/visits", filter).then((r) => r.visits),
    enabled: Boolean(filter.medewerkerId),
  });
}

export function useMyDay(datum: string) {
  return useQuery({
    queryKey: ["visits", "mine", datum],
    queryFn: () => api.get<{ datum: string; visits: VisitDetail[] }>("/visits/mine", { datum }),
  });
}

export function useUpcomingVisits(vanaf?: string, dagen = 14) {
  return useQuery({
    queryKey: ["visits", "upcoming", vanaf, dagen],
    queryFn: () =>
      api.get<{ vanaf: string; tot: string; visits: VisitDetail[] }>("/visits/upcoming", {
        vanaf,
        dagen,
      }),
  });
}

export interface CreateVisitInput {
  type: VisitType;
  contractId?: string | null;
  jobId?: string | null;
  medewerkerId: string;
  geplandeDatum: string;
  volgordePositie?: number;
}

export function useCreateVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateVisitInput) => api.post<{ visit: VisitDetail }>("/visits", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visits"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}

export function useDeleteVisit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/visits/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visits"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}

export function useUpdateVisitStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      redenNietAfgerond,
    }: {
      id: string;
      status: VisitStatus;
      redenNietAfgerond?: string;
    }) => api.patch<{ visit: VisitDetail }>(`/visits/${id}/status`, { status, redenNietAfgerond }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visits"] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}

export function useReorderVisits() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      medewerkerId: string;
      geplandeDatum: string;
      orderedVisitIds: string[];
    }) => api.patch<{ visits: VisitDetail[] }>("/visits/reorder", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["visits"] }),
  });
}
