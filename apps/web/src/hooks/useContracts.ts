import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Contract, ContractFrequency, ContractStatus } from "@service-scheduling/shared";
import { api } from "@/lib/api";

export interface ContractInput {
  customerId: string;
  frequentie: ContractFrequency;
  startdatum: string;
  einddatum?: string | null;
  status?: ContractStatus;
  laatsteBezoekDatum?: string | null;
  notities?: string | null;
}

export function useContracts(customerId?: string) {
  return useQuery({
    queryKey: ["contracts", { customerId }],
    queryFn: () =>
      api.get<{ contracts: Contract[] }>("/contracts", { customerId }).then((r) => r.contracts),
    enabled: Boolean(customerId),
  });
}

export function useCreateContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ContractInput) => api.post<{ contract: Contract }>("/contracts", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["contracts"] }),
  });
}

export function useUpdateContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<ContractInput> & { id: string }) =>
      api.patch<{ contract: Contract }>(`/contracts/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["contracts"] }),
  });
}

export function useEndContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ contract: Contract }>(`/contracts/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["contracts"] }),
  });
}
