import { SITE } from "@/lib/config";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="adm-login">
      <div className="adm-card adm-login-card">
        <h1>{SITE.name}</h1>
        <p className="adm-muted">Admin sign in</p>
        <LoginForm next={typeof next === "string" ? next : ""} />
      </div>
    </main>
  );
}
