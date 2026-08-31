import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useAuth } from "@/auth/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiError } from "@/lib/api";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function GoogleLoginButton() {
  const { loginWithGoogleIdToken } = useAuth();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-center gap-3">
      <GoogleLogin
        onSuccess={async (credentialResponse) => {
          setError(null);
          if (!credentialResponse.credential) {
            setError("Geen geldig Google-token ontvangen.");
            return;
          }
          try {
            await loginWithGoogleIdToken(credentialResponse.credential);
          } catch (err) {
            setError(err instanceof ApiError ? err.message : "Inloggen mislukt.");
          }
        }}
        onError={() => setError("Google-login mislukt.")}
        text="signin_with"
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

export default function LoginPage() {
  const { employee, loading } = useAuth();
  const [redirectAfterLoad, setRedirectAfterLoad] = useState(false);

  useEffect(() => {
    if (!loading) setRedirectAfterLoad(true);
  }, [loading]);

  if (redirectAfterLoad && employee) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Planning Plaagdierbeheersing</CardTitle>
          <CardDescription>Log in met je bedrijfs-Google-account.</CardDescription>
        </CardHeader>
        <CardContent>
          {GOOGLE_CLIENT_ID ? (
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              <GoogleLoginButton />
            </GoogleOAuthProvider>
          ) : (
            <p className="text-sm text-muted-foreground">
              Google-login is niet geconfigureerd. Zet <code>VITE_GOOGLE_CLIENT_ID</code> in{" "}
              <code>apps/web/.env</code> (zie <code>.env.example</code>).
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
