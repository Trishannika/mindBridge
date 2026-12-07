"use client";

// components/AuthPage.js
// Shared split layout for /login and /register: left panel with the logo,
// one-line purpose and the accent gradient; right panel with the form
// (email, password with show/hide, submit with a loading state, error text,
// link to the other page), the storage note, and three FICTIONAL demo
// personas (data/personas.js). A persona card calls POST /api/auth/demo:
// a 2-hour demo session with no database user.
// The password is sent only to our own API route and never stored in the browser.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import Logo from "./Logo.js";
import { UI } from "./uiText.js";
import { actions, useAppState } from "./appStore.js";
import { personas } from "../data/personas.js";
import { personaSummaries } from "../data/personaDemos.js";
import { afterLoginPath } from "../lib/welcome.js";

/** Where to go after signing in: only a same-site path from ?next=. */
function nextPath() {
  try {
    const next = new URLSearchParams(window.location.search).get("next") ?? "/";
    if (
      !next.startsWith("/") ||
      next.startsWith("//") ||
      next.startsWith("/login") ||
      next.startsWith("/register")
    )
      return "/";
    return next;
  } catch {
    return "/";
  }
}

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, error: data?.error, user: data?.user ?? null };
}

export function LangToggle({ lang }) {
  return (
    <div
      role="group"
      aria-label="Language / ভাষা"
      className="inline-flex rounded-control bg-hover p-0.5"
    >
      {[
        ["bn", "বাংলা"],
        ["en", "English"],
      ].map(([v, label]) => (
        <button
          key={v}
          type="button"
          lang={v}
          aria-pressed={lang === v}
          onClick={() => actions.setLang(v)}
          className={`h-7 rounded-[6px] px-2.5 text-caption font-medium transition-colors ${
            lang === v
              ? "bg-surface text-fg shadow-sm"
              : "text-muted hover:text-fg"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function AuthPage({ mode }) {
  const s = useAppState();
  const lang = s.lang === "bn" ? "bn" : "en";
  const t = UI[lang];
  const a = t.auth;
  const isLogin = mode === "login";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(null); // null | "form" | personaId
  const [error, setError] = useState("");
  const router = useRouter();

  /** Signed in: load this session's own chats, then open the app. */
  function enter(user, path) {
    // Persona login opens its first seeded conversation (no API call).
    actions.setAccount(user, { openFirstSeed: true });
    // Every login: the Welcome / About page first, then where the user was going.
    router.push(afterLoginPath(path));
  }

  function errorText(code) {
    return a.errors[code] ?? a.errors.generic;
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy("form");
    try {
      const {
        ok,
        error: code,
        user,
      } = await postJSON(isLogin ? "/api/auth/login" : "/api/auth/register", {
        email,
        password,
      });
      if (ok) {
        setPassword("");
        enter(user, nextPath());
        return;
      }
      setError(errorText(code));
    } catch {
      setError(a.errors.generic);
    }
    setBusy(null);
  }

  async function tryPersona(personaId) {
    if (busy) return;
    setError("");
    setBusy(personaId);
    try {
      const {
        ok,
        error: code,
        user,
      } = await postJSON("/api/auth/demo", { personaId });
      if (ok) {
        enter(user, "/");
        return;
      }
      setError(errorText(code));
    } catch {
      setError(a.errors.generic);
    }
    setBusy(null);
  }

  const input =
    "h-11 w-full rounded-control border border-line bg-surface px-3 text-body text-fg placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <div
      lang={lang}
      className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      {/* Left panel */}
      <aside className="bg-accent-gradient relative flex flex-col justify-between overflow-hidden px-6 py-6 text-primary-fg sm:px-10 lg:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-fg/10 blur-2xl"
        />
        <div className="relative flex items-center gap-2.5">
          <span className="rounded-[10px] bg-primary-fg/15 p-1">
            <Logo size={32} />
          </span>
          <span className="text-heading font-semibold">MindVero</span>
        </div>
        <div className="relative mt-6 lg:mt-0">
          <h1 className="text-[calc(24px*var(--fs))] font-semibold leading-tight tracking-[-0.01em] lg:text-[calc(28px*var(--fs))]">
            MindVero Companion
          </h1>
          <p className="mt-3 max-w-[420px] text-body text-primary-fg/90">
            {a.purpose}
          </p>
        </div>
        <p className="relative mt-6 hidden text-caption text-primary-fg/80 lg:block">
          {a.fictionalNote}
        </p>
      </aside>

      {/* Right panel */}
      <main className="relative flex flex-col overflow-hidden px-5 py-6 sm:px-10">
        {/* Subtle gradient glow (login, register and welcome pages only). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/3 h-[520px] w-[720px] max-w-full -translate-x-1/2 -translate-y-1/2"
          style={{
            background:
              "radial-gradient(closest-side, var(--glow-1), var(--glow-2) 55%, transparent 100%)",
          }}
        />
        <div className="relative flex justify-end">
          <LangToggle lang={lang} />
        </div>
        <div className="relative mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-8">
          <div className="rounded-card border border-line bg-surface p-5 shadow-md sm:p-7">
            <h2 className="text-title font-semibold">
              {isLogin ? a.loginTitle : a.registerTitle}
            </h2>
            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-label font-medium"
                >
                  {a.email}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={input}
                />
              </div>
              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-label font-medium"
                >
                  {a.password}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={show ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    required
                    minLength={isLogin ? undefined : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-describedby={
                      isLogin ? undefined : "auth-password-hint"
                    }
                    className={`${input} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? a.hide : a.show}
                    aria-pressed={show}
                    className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-muted hover:bg-hover hover:text-fg"
                  >
                    {show ? (
                      <EyeOff className="h-4 w-4" aria-hidden />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                </div>
                {!isLogin && (
                  <p
                    id="auth-password-hint"
                    className="mt-1 text-caption text-muted"
                  >
                    {a.passwordHint}
                  </p>
                )}
              </div>
              {error && (
                <p
                  role="alert"
                  className="rounded-control border border-danger-line bg-danger-soft px-3 py-2 text-label text-danger"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={busy !== null}
                aria-busy={busy === "form"}
                className="bg-accent-gradient inline-flex h-11 w-full items-center justify-center gap-2 rounded-control text-item font-medium text-primary-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {busy === "form" && (
                  <LoaderCircle
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden
                  />
                )}
                {busy === "form"
                  ? a.busy
                  : isLogin
                    ? a.loginButton
                    : a.registerButton}
              </button>
            </form>
            <p className="mt-4 text-label text-muted">
              {isLogin ? a.toRegister : a.toLogin}{" "}
              <Link
                href={isLogin ? "/register" : "/login"}
                className="font-medium text-accent underline underline-offset-2"
              >
                {isLogin ? a.toRegisterLink : a.toLoginLink}
              </Link>
            </p>
            <p className="mt-3 text-caption text-muted">{a.storeNote}</p>
          </div>

          <div
            className="mt-8 flex items-center gap-3 text-caption text-muted"
            role="separator"
            aria-label={a.or}
          >
            <span className="h-px flex-1 bg-line" />
            <span>{a.or}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {personas.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => tryPersona(p.id)}
                  disabled={busy !== null}
                  aria-busy={busy === p.id}
                  className="flex h-full w-full flex-col items-start gap-1.5 rounded-card border border-line bg-surface p-3 text-left shadow-sm transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-accent/50 hover:shadow-md focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:hover:translate-y-0"
                >
                  <span className="flex w-full items-center gap-2">
                    <span
                      aria-hidden
                      className="bg-accent-gradient inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-label font-medium text-primary-fg"
                    >
                      {busy === p.id ? (
                        <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                      ) : (
                        p.name[lang].slice(0, 1)
                      )}
                    </span>
                    <span className="text-item font-medium">
                      {p.name[lang]}
                    </span>
                  </span>
                  <span className="text-caption text-fg/80">
                    {(personaSummaries[p.id] ?? p.summary)[lang]}
                  </span>
                  <span className="mt-auto whitespace-nowrap rounded-full border border-line px-1.5 text-caption text-muted">
                    {a.fictional}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center text-caption text-muted">
            <Link
              href="/privacy"
              className="underline underline-offset-2 hover:text-fg"
            >
              {t.nav.privacy}
            </Link>
            {" · "}
            <Link
              href="/support"
              className="underline underline-offset-2 hover:text-fg"
            >
              {t.nav.support}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
