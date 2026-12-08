"use client";

// components/WelcomePage.js
// Welcome / About page (/welcome): full-width landing-style page, BN + EN.
// Texts and figures come only from data/welcomeText.js (figures already
// approved in data/nudgeTexts.js, each shown with "Survey n=430"). Persona
// cards list the guidelines their seeded demos show (lib/personaDemos.js).
// Shown after every login. "Skip" and "Start chatting" continue to ?next=
// (lib/welcome.js safeNext, default "/").
// Guideline cards have anchors #g1..#g12 and highlight briefly when opened by
// a link. Scroll animations only without prefers-reduced-motion.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  Check,
  LifeBuoy,
  Lock,
  MessagesSquare,
  Phone,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Logo from "./Logo.js";
import ThemeToggle from "./ThemeToggle.js";
import { LangToggle } from "./AuthPage.js";
import { actions, useAppState } from "./appStore.js";
import { SURVEY_TAG, welcomeText as W } from "../data/welcomeText.js";
import { personas, FICTIONAL_LABEL } from "../data/personas.js";
import { personaSummaries } from "../data/personaDemos.js";
import { personaCoverage } from "../lib/personaDemos.js";
import { guidelineAnchor, safeNext } from "../lib/welcome.js";

const STEP_ICONS = { chat: MessagesSquare, rules: ScanSearch, nudge: BellRing, control: SlidersHorizontal };

const section = "mx-auto w-full max-w-[1120px] px-5 sm:px-8";
const h2 = "text-[1.375rem] font-semibold tracking-tight sm:text-[1.625rem]";
const cardBox = "rounded-card border border-line bg-surface";
const primaryBtn =
  "bg-accent-gradient inline-flex h-11 items-center justify-center gap-2 rounded-control px-5 text-item font-semibold text-primary-fg shadow-sm transition-opacity hover:opacity-90";
const secondaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control border border-line bg-surface px-5 text-item font-medium text-fg transition-colors hover:bg-hover";

/** Fades content in when it scrolls into view; nothing moves with reduced motion. */
function Reveal({ children, className = "", as: Tag = "div", ...rest }) {
  const ref = useRef(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    // Content already on screen stays visible: only content below the fold animates.
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setHidden(true);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHidden(false);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={`transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${hidden ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100"} ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function SectionHead({ id, title, intro, lang }) {
  return (
    <Reveal className="max-w-[720px]">
      <h2 id={id} className={`${h2} scroll-mt-20`}>
        {title[lang]}
      </h2>
      {intro && <p className="mt-3 text-body text-muted">{intro[lang]}</p>}
    </Reveal>
  );
}

export default function WelcomePage() {
  const s = useAppState();
  const lang = s.lang === "bn" ? "bn" : "en";
  const router = useRouter();
  const [highlight, setHighlight] = useState(null);
  const [busy, setBusy] = useState(null);

  // #g1..#g12: scroll to the card and highlight it briefly.
  useEffect(() => {
    let timer;
    function apply() {
      const id = guidelineAnchor(window.location.hash);
      if (!id) return;
      document.getElementById(id)?.scrollIntoView({ block: "start" });
      setHighlight(id);
      clearTimeout(timer);
      timer = setTimeout(() => setHighlight(null), 2200);
    }
    apply();
    window.addEventListener("hashchange", apply);
    return () => {
      window.removeEventListener("hashchange", apply);
      clearTimeout(timer);
    };
  }, []);

  function goChat() {
    router.push(safeNext(new URLSearchParams(window.location.search).get("next") ?? "/"));
  }

  /** Signed in: switch to this persona's demo (no Gemini call, seeded chats only). */
  async function openPersona(personaId) {
    if (busy) return;
    setBusy(personaId);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personaId }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.user) {
        actions.setAccount(data.user, { openFirstSeed: true });
        goChat();
        return;
      }
    } catch {
      // fall through: the login page offers the same cards
    }
    setBusy(null);
    router.push("/login");
  }

  const signedIn = Boolean(s.account);

  return (
    <div lang={lang} className="min-h-dvh bg-app text-fg">
      {/* Sticky header: logo, language, Skip */}
      <header className="sticky top-0 z-30 border-b border-line bg-app/90 backdrop-blur">
        <div className={`${section} flex h-14 items-center justify-between gap-3`}>
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <Logo variant="compact" size={28} lang={lang} className="max-sm:[&_.tagline-1]:hidden max-sm:[&_.wordmark]:hidden" />
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle className="h-8 w-8" />
            <LangToggle lang={lang} />
            <button type="button" onClick={goChat} className="inline-flex h-8 items-center rounded-control px-3 text-label font-medium text-muted hover:bg-hover hover:text-fg">
              {W.skip[lang]}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* a. Hero */}
        <section aria-labelledby="hero-title" className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[820px] max-w-full -translate-x-1/2 rounded-full"
            style={{ background: "radial-gradient(closest-side, var(--glow-1), var(--glow-2) 60%, transparent 100%)" }}
          />
          <div className={`${section} relative flex flex-col items-center pb-10 pt-12 text-center sm:pb-14 sm:pt-20`}>
            {/* Full logo lockup; the wordmark is the h1 (W.hero.title for screen readers). */}
            <Logo
              variant="full"
              size={56}
              wordmarkSize="lg"
              align="center"
              lang={lang}
              as="h1"
              id="hero-title"
              srSuffix={W.hero.title.replace(/^MindVero/, "")}
            />
            <p className="mt-4 max-w-[620px] text-body leading-relaxed text-fg/85 sm:text-[1.0625rem]">{W.hero.purpose[lang]}</p>
            <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <button type="button" onClick={goChat} className={primaryBtn}>
                {W.start[lang]}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
              <a href="#how" className={secondaryBtn}>
                {W.howLink[lang]}
                <ArrowDown className="h-4 w-4" aria-hidden />
              </a>
            </div>
            <p className="mt-6 text-caption text-muted">{W.hero.note[lang]}</p>
          </div>
        </section>

        {/* b. Why we built this */}
        <section aria-labelledby="why" className="pb-14 pt-6 sm:pb-20 sm:pt-8">
          <div className={`${section} grid gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-start`}>
            <div>
              <SectionHead id="why" title={W.why.title} lang={lang} />
              {W.why.paragraphs.map((p, i) => (
                <Reveal key={i} as="p" className="mt-4 max-w-[640px] text-body leading-relaxed text-fg/85">
                  {p[lang]}
                </Reveal>
              ))}
            </div>
            <Reveal as="ul" className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {W.why.stats.map((st) => (
                <li key={st.value} className={`${cardBox} p-4`}>
                  <p className="text-accent-gradient text-[1.5rem] font-semibold leading-none">{st.value}</p>
                  <p className="mt-2 text-label text-fg/85">{st[lang]}</p>
                  <p className="mt-1 text-caption text-muted">{SURVEY_TAG[lang]}</p>
                </li>
              ))}
            </Reveal>
          </div>
        </section>

        {/* c. What it is based on: G1 to G12 */}
        <section aria-labelledby="basis" className="border-y border-line bg-subtle/60 py-14 sm:py-20">
          <div className={section}>
            <SectionHead id="basis" title={W.basis.title} intro={W.basis.intro} lang={lang} />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {W.basis.guidelines.map((g) => {
                const anchor = g.id.toLowerCase();
                return (
                  <Reveal
                    as="li"
                    key={g.id}
                    id={anchor}
                    className={`${cardBox} flex scroll-mt-20 flex-col p-5 ${
                      highlight === anchor ? "ring-2 ring-accent ring-offset-2 ring-offset-app" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <a href={`#${anchor}`} className="shrink-0 rounded-control bg-accent-soft px-2 py-0.5 text-caption font-semibold text-accent">
                        {g.id}
                      </a>
                      <h3 className="text-item font-semibold leading-snug">{g[lang]}</h3>
                    </div>
                    {g.figure ? (
                      <p className="mt-3 text-label">
                        <span className="text-[1.125rem] font-semibold text-accent">{g.figure.value}</span> <span className="text-fg/85">{g.figure[lang]}</span>{" "}
                        <span className="whitespace-nowrap text-caption text-muted">({SURVEY_TAG[lang]})</span>
                      </p>
                    ) : (
                      <p className="mt-3 text-label text-muted">{W.basis.noFigure[lang]}</p>
                    )}
                    <div className="mt-auto pt-4">
                      <p className="text-caption font-medium uppercase tracking-wide text-muted">{W.basis.whereLabel[lang]}</p>
                      <p className="mt-1 text-label text-fg/85">{g.where[lang]}</p>
                    </div>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>

        {/* d. How it works */}
        <section aria-labelledby="how" className="py-14 sm:py-20">
          <div className={section}>
            <SectionHead id="how" title={W.how.title} lang={lang} />
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {W.how.steps.map((step, i) => {
                const Icon = STEP_ICONS[step.icon];
                return (
                  <Reveal as="li" key={step.icon} className={`${cardBox} p-5`}>
                    <div className="flex items-center gap-3">
                      <span className="bg-accent-gradient inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-primary-fg">
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="text-caption font-semibold text-muted">{i + 1} / 4</span>
                    </div>
                    <h3 className="mt-4 text-item font-semibold leading-snug">{step.title[lang]}</h3>
                    <p className="mt-2 text-label text-fg/80">{step.text[lang]}</p>
                  </Reveal>
                );
              })}
            </ol>
          </div>
        </section>

        {/* e. Comparison */}
        <section aria-labelledby="compare" className="border-y border-line bg-subtle/60 py-14 sm:py-20">
          <div className={section}>
            <SectionHead id="compare" title={W.compare.title} lang={lang} />
            <Reveal className={`${cardBox} mt-8 overflow-hidden`}>
              <table className="w-full border-collapse text-left text-label">
                <thead className="hidden bg-subtle sm:table-header-group">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">{W.compare.feature[lang]}</th>
                    <th scope="col" className="w-[28%] px-4 py-3 font-semibold text-muted">{W.compare.typical[lang]}</th>
                    <th scope="col" className="w-[30%] px-4 py-3 font-semibold text-accent">{W.compare.ours[lang]}</th>
                  </tr>
                </thead>
                <tbody>
                  {W.compare.rows.map((row, i) => (
                    <tr key={i} className="block border-t border-line first:border-t-0 sm:table-row sm:first:border-t">
                      <th scope="row" className="block px-4 pb-1 pt-4 font-semibold sm:table-cell sm:py-3.5">
                        <span className="text-item">{row[lang]}</span>
                        {row.guidelines.length > 0 && (
                          <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
                            {row.guidelines.map((g) => (
                              <a key={g} href={`#${g.toLowerCase()}`} className="rounded-control bg-accent-soft px-1.5 py-0.5 text-caption font-semibold text-accent">
                                {g}
                              </a>
                            ))}
                          </span>
                        )}
                      </th>
                      <td className="flex items-start gap-2 px-4 py-1 text-muted sm:table-cell sm:py-3.5">
                        <X className="mt-0.5 h-4 w-4 shrink-0 sm:hidden" aria-hidden />
                        <span>
                          <span className="sm:hidden">{W.compare.typical[lang]}: </span>
                          {row.typical[lang]}
                        </span>
                      </td>
                      <td className="flex items-start gap-2 px-4 pb-4 pt-1 sm:table-cell sm:py-3.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent sm:mr-1.5 sm:inline sm:align-[-3px]" aria-hidden />
                        <span>
                          <span className="font-medium sm:hidden">{W.compare.ours[lang]}: </span>
                          {row.ours[lang]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
          </div>
        </section>

        {/* f. Personas */}
        <section aria-labelledby="personas" className="py-14 sm:py-20">
          <div className={section}>
            <SectionHead id="personas" title={W.personas.title} intro={W.personas.intro} lang={lang} />
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {personas.map((p) => {
                const shows = personaCoverage(p.id).map((g) => g.id);
                const current = s.account?.kind === "demo" && s.account.personaId === p.id;
                return (
                  <Reveal as="li" key={p.id} className={`${cardBox} flex flex-col p-5`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-heading font-semibold">{p.name[lang]}</h3>
                      <span className="whitespace-nowrap rounded-full border border-line px-2 text-caption text-muted">{W.personas.fictional[lang]}</span>
                    </div>
                    <p className="mt-1 text-label text-fg/80">{(personaSummaries[p.id] ?? p.summary)[lang]}</p>
                    <p className="mt-3 text-caption font-medium text-muted">{W.personas.shows[lang]}:</p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {shows.map((g) => (
                        <li key={g}>
                          <a href={`#${g.toLowerCase()}`} className="inline-flex rounded-control bg-accent-soft px-1.5 py-0.5 text-caption font-semibold text-accent">
                            {g}
                          </a>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto pt-5">
                      {!signedIn ? (
                        <Link href="/login" className={`${secondaryBtn} w-full`}>
                          {W.personas.logIn[lang]} {p.name[lang]}
                        </Link>
                      ) : current ? (
                        <button type="button" onClick={goChat} className={`${secondaryBtn} w-full`}>
                          {W.personas.current[lang]}
                          <ArrowRight className="h-4 w-4" aria-hidden />
                        </button>
                      ) : (
                        <button type="button" disabled={busy !== null} onClick={() => openPersona(p.id)} className={`${secondaryBtn} w-full disabled:opacity-60`}>
                          {W.personas.switchTo[lang]} {p.name[lang]}
                        </button>
                      )}
                    </div>
                  </Reveal>
                );
              })}
            </ul>
            <p className="mt-3 text-caption text-muted">{FICTIONAL_LABEL[lang]}</p>
          </div>
        </section>

        {/* g. Privacy and h. Safety */}
        <section aria-label={`${W.privacy.title[lang]}, ${W.safety.title[lang]}`} className="border-t border-line bg-subtle/60 py-14 sm:py-20">
          <div className={`${section} grid gap-6 md:grid-cols-2`}>
            <Reveal className={`${cardBox} p-6`}>
              <h2 className="flex items-center gap-2.5 text-heading font-semibold">
                <Lock className="h-5 w-5 text-accent" aria-hidden />
                {W.privacy.title[lang]}
              </h2>
              <ul className="mt-4 space-y-3">
                {W.privacy.bullets.map((b, i) => (
                  <li key={i} className="flex gap-2.5 text-label text-fg/85">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {b[lang]}
                  </li>
                ))}
              </ul>
              <Link href="/privacy" className="mt-5 inline-flex items-center gap-1.5 text-label font-medium text-accent hover:underline">
                {W.privacy.more[lang]}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Reveal>
            <Reveal className={`${cardBox} p-6`}>
              <h2 className="flex items-center gap-2.5 text-heading font-semibold">
                <LifeBuoy className="h-5 w-5 text-accent" aria-hidden />
                {W.safety.title[lang]}
              </h2>
              <ul className="mt-4 space-y-3">
                {W.safety.lines.map((l, i) => (
                  <li key={i} className="text-label text-fg/85">
                    {l[lang]}
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-center gap-2 rounded-control bg-accent-soft px-3 py-2.5 text-item font-semibold text-accent">
                <Phone className="h-4 w-4 shrink-0" aria-hidden />
                {W.safety.emergency[lang]}
              </p>
              <Link href="/support" className="mt-5 inline-flex items-center gap-1.5 text-label font-medium text-accent hover:underline">
                {W.safety.support[lang]}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Reveal>
          </div>
        </section>
      </main>

      {/* i. Footer */}
      <footer className="border-t border-line">
        <div className={`${section} flex flex-col items-center justify-between gap-4 py-8 text-caption text-muted sm:flex-row sm:items-end`}>
          <div className="flex flex-col items-center gap-3 sm:items-start">
            <Logo variant="full" size={28} lang={lang} align="start" className="max-sm:items-center max-sm:text-center" />
            <p className="text-center sm:text-left">{W.footer.line[lang]}</p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-fg hover:underline">
              {W.footer.privacy[lang]}
            </Link>
            <button type="button" onClick={goChat} className="font-medium text-accent hover:underline">
              {W.start[lang]}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
