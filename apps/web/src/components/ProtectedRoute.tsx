import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { EmployeeRole } from "@service-scheduling/shared";
import { useAuth } from "@/auth/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: EmployeeRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { employee, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-muted-foreground">
        Laden...
      </div>
    );
  }

  if (!employee) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(employee.rol)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
