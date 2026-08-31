import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Employee } from "@service-scheduling/shared";
import { api, ApiError } from "@/lib/api";
import { clearSession, loadSession, saveSession } from "./tokenStorage";

interface AuthContextValue {
  employee: Employee | null;
  loading: boolean;
  loginWithGoogleIdToken: (idToken: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface GoogleLoginResponse {
  accessToken: string;
  refreshToken: string;
  employee: Employee;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = loadSession();
    if (!session) {
      setLoading(false);
      return;
    }
    setEmployee(session.employee);
    // Ververs het profiel op app-start om te controleren of het account nog actief is.
    api
      .get<{ employee: Employee }>("/auth/me")
      .then((res) => setEmployee(res.employee))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          setEmployee(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      employee,
      loading,
      async loginWithGoogleIdToken(idToken: string) {
        const res = await api.post<GoogleLoginResponse>("/auth/google", { idToken });
        saveSession(res);
        setEmployee(res.employee);
      },
      logout() {
        clearSession();
        setEmployee(null);
      },
    }),
    [employee, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth moet binnen een AuthProvider gebruikt worden");
  return ctx;
}
