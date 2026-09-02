import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Customer } from "@service-scheduling/shared";
import { api } from "@/lib/api";

export interface CustomerInput {
  naam: string;
  straat: string;
  huisnummer: string;
  postcode: string;
  plaats: string;
  contactpersoon?: string | null;
  telefoonnummer?: string | null;
  email?: string | null;
  notities?: string | null;
}

export function useCustomers(search?: string) {
  return useQuery({
    queryKey: ["customers", { search }],
    queryFn: () =>
      api.get<{ customers: Customer[] }>("/customers", { search }).then((r) => r.customers),
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CustomerInput) => api.post<{ customer: Customer }>("/customers", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] }),
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<CustomerInput> & { id: string; actief?: boolean }) =>
      api.patch<{ customer: Customer }>(`/customers/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] }),
  });
}

export function useDeactivateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ customer: Customer }>(`/customers/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customers"] }),
  });
}
