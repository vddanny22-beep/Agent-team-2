import type { Employee as PrismaEmployee } from "@prisma/client";
import type { Employee } from "@service-scheduling/shared";

export function toEmployeeDto(employee: PrismaEmployee): Employee {
  return {
    id: employee.id,
    naam: employee.naam,
    email: employee.email,
    rol: employee.rol,
    telefoonnummer: employee.telefoonnummer,
    actief: employee.actief,
    dagdoel: employee.dagdoel,
    aangemaaktOp: employee.aangemaaktOp.toISOString(),
    gewijzigdOp: employee.gewijzigdOp.toISOString(),
  };
}
