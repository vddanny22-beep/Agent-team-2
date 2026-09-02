import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Job, JobStatus, JobUrgency } from "@service-scheduling/shared";
import { api } from "@/lib/api";

export interface JobInput {
  klantId?: string | null;
  adres?: string | null;
  postcode?: string | null;
  omschrijving: string;
  spoedniveau?: JobUrgency;
}

export function useJobs(filters: { status?: JobStatus; spoedniveau?: JobUrgency } = {}) {
  return useQuery({
    queryKey: ["jobs", filters],
    queryFn: () => api.get<{ jobs: Job[] }>("/jobs", filters).then((r) => r.jobs),
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JobInput) => api.post<{ job: Job }>("/jobs", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });
}

export function useUpdateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<JobInput> & { id: string; status?: JobStatus }) =>
      api.patch<{ job: Job }>(`/jobs/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });
}

export function useCancelJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ job: Job }>(`/jobs/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });
}
