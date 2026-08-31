import { Navigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";

/** Stuurt een ingelogde gebruiker door naar het startscherm dat bij de rol hoort. */
export default function HomeRedirect() {
  const { employee } = useAuth();
  if (!employee) return <Navigate to="/login" replace />;
  return <Navigate to={employee.rol === "planner" ? "/planner" : "/mijn-dag"} replace />;
}
