import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Employee, EmployeeRole } from "@service-scheduling/shared";
import { api } from "@/lib/api";

export interface EmployeeInput {
  naam: string;
  email: string;
  rol: EmployeeRole;
  telefoonnummer?: string | null;
  dagdoel?: number;
}

export function useEmployees(includeInactief = false) {
  return useQuery({
    queryKey: ["employees", { includeInactief }],
    queryFn: () =>
      api
        .get<{ employees: Employee[] }>("/employees", { includeInactief })
        .then((r) => r.employees),
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: EmployeeInput) => api.post<{ employee: Employee }>("/employees", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: Partial<EmployeeInput> & { id: string; actief?: boolean }) =>
      api.patch<{ employee: Employee }>(`/employees/${id}`, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["employees"] }),
  });
}

export function useDeactivateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<{ employee: Employee }>(`/employees/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["employees"] }),
  });
}
