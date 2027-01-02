"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="adm-login-form">
      <input type="hidden" name="next" value={next} />
      <label>
        Username
        <input name="username" className="adm-input" autoComplete="username" required autoFocus />
      </label>
      <label>
        Password
        <input name="password" type="password" className="adm-input" autoComplete="current-password" required />
      </label>
      {state.error && <p className="adm-error" role="alert">{state.error}</p>}
      <button className="adm-btn adm-btn--primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
