import { type FormEvent, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { Brand } from "@/components/brand.tsx";
import { Field } from "@/components/field.tsx";
import { PasswordInput } from "@/components/password-input.tsx";
import { LoadError, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { OFFLINE, problemOf } from "@/lib/api.ts";
import { adminSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";
import { useAdminLogin } from "../queries.ts";

export function AdminLoginPage() {
  const status = useSessionStatus(adminSession);
  const login = useAdminLogin();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();

  // A login kept while there was no signal is picked up here too.
  useEffect(() => {
    void adminSession.restore();
  }, []);

  if (status === "checking") return <PageSpinner />;
  if (status === "unreachable") {
    return <LoadError error={new Error(OFFLINE)} onRetry={() => void adminSession.refresh()} />;
  }
  if (status === "in") return <Navigate to="/admin" replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Enter your username and password");
      return;
    }
    login.mutate(
      { username: username.trim(), password },
      {
        onSuccess: () => navigate("/admin", { replace: true }),
        onError: (e) => setError(problemOf(e).message),
      },
    );
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-sm items-center px-4">
          <Brand tone="dark" label="Admin" markClassName="h-9" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-sm flex-1 px-4 pt-8 pb-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Log in to the admin panel</h1>
          <p className="mt-1 text-muted-foreground">Manage orders, products and the shop.</p>
        </div>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <Field label="Username">
            <Input
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError(undefined);
              }}
              autoFocus
            />
          </Field>
          <Field label="Password" error={error}>
            <PasswordInput
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(undefined);
              }}
            />
          </Field>
          <Button type="submit" size="lg" disabled={login.isPending}>
            {login.isPending ? "Logging in…" : "Log in"}
          </Button>
        </form>
      </main>
    </div>
  );
}
