import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PostalAreaAssignment } from "@service-scheduling/shared";
import { api } from "@/lib/api";

export interface PostalAreaInput {
  medewerkerId: string;
  postcodePrefix: string;
  actiefVanaf?: string;
  actiefTot?: string | null;
  notitie?: string | null;
}

export function usePostalAreas(medewerkerId?: string) {
  return useQuery({
    queryKey: ["postalAreas", { medewerkerId }],
    queryFn: () =>
      api
        .get<{ postalAreas: PostalAreaAssignment[] }>("/postal-areas", { medewerkerId })
        .then((r) => r.postalAreas),
    enabled: Boolean(medewerkerId),
  });
}

export function useCreatePostalArea() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PostalAreaInput) =>
      api.post<{ postalArea: PostalAreaAssignment }>("/postal-areas", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["postalAreas"] }),
  });
}

export function useDeletePostalArea() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/postal-areas/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["postalAreas"] }),
  });
}
