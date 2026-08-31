import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/auth/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/layout/AppShell";
import LoginPage from "@/routes/LoginPage";
import HomeRedirect from "@/routes/HomeRedirect";
import NotFoundPage from "@/routes/NotFoundPage";
import PlanboardPage from "@/routes/planner/PlanboardPage";
import CustomersPage from "@/routes/planner/CustomersPage";
import JobsPage from "@/routes/planner/JobsPage";
import EmployeesPage from "@/routes/planner/EmployeesPage";
import SuggestionsPage from "@/routes/planner/SuggestionsPage";
import MyDayPage from "@/routes/medewerker/MyDayPage";
import UpcomingDaysPage from "@/routes/medewerker/UpcomingDaysPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomeRedirect />} />

            <Route
              path="/planner"
              element={
                <ProtectedRoute allowedRoles={["planner"]}>
                  <AppShell>
                    <PlanboardPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/planner/klanten"
              element={
                <ProtectedRoute allowedRoles={["planner"]}>
                  <AppShell>
                    <CustomersPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/planner/jobs"
              element={
                <ProtectedRoute allowedRoles={["planner"]}>
                  <AppShell>
                    <JobsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/planner/medewerkers"
              element={
                <ProtectedRoute allowedRoles={["planner"]}>
                  <AppShell>
                    <EmployeesPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/planner/suggesties"
              element={
                <ProtectedRoute allowedRoles={["planner"]}>
                  <AppShell>
                    <SuggestionsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/mijn-dag"
              element={
                <ProtectedRoute allowedRoles={["medewerker"]}>
                  <AppShell>
                    <MyDayPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/komende-dagen"
              element={
                <ProtectedRoute allowedRoles={["medewerker"]}>
                  <AppShell>
                    <UpcomingDaysPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
