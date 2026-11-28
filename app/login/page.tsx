import type { Metadata } from "next";
import { authConfigured, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Вхід · Language Tutor" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  invalid: "Невірний логін або пароль · Wrong username or password",
  locked: "Забагато спроб. Спробуйте за 15 хвилин · Too many attempts, try again in 15 minutes",
  config: "Вхід не налаштовано на сервері · Login is not configured on the server",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const error = !authConfigured() ? ERRORS.config : params.error ? ERRORS[params.error] : undefined;

  return (
    <main className="login">
      <form className="login-card" method="post" action="/api/login">
        <h1>Language Tutor</h1>
        <p className="login-sub">Увійдіть, щоб продовжити · Sign in to continue</p>

        <label>
          <span>Логін · Username</span>
          <input name="username" autoComplete="username" required autoFocus />
        </label>
        <label>
          <span>Пароль · Password</span>
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <input type="hidden" name="next" value={next} />

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="send">
          Увійти · Sign in
        </button>
      </form>
    </main>
  );
}
