import React from "react";
import { Link } from "react-router-dom";
import { Check, GraduationCap } from "lucide-react";

/**
 * Coquille commune aux écrans publics d'authentification (connexion,
 * inscription, mot de passe) : panneau de marque à gauche sur grand écran,
 * formulaire lisible à droite. Le contenu métier reste géré par chaque page.
 */
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-white font-sans lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* ---------- Panneau de marque ---------- */}
      <aside className="relative hidden overflow-hidden bg-ink-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-mesh" aria-hidden="true" />
        <div className="absolute inset-0 bg-grid opacity-[0.07]" aria-hidden="true" />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-glow">
              <GraduationCap className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              Campus<span className="text-accent-300">Link</span>
            </span>
          </Link>

          <h2 className="mt-16 max-w-sm text-4xl font-extrabold leading-[1.1] tracking-tight">
            Étudier ensemble,
            <br />
            <span className="bg-gradient-to-r from-brand-300 via-accent-200 to-white bg-clip-text text-transparent">
              réussir ensemble.
            </span>
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-300">
            Le réseau des étudiants de votre campus : binômes de révision, partenaires de projet et
            contacts de confiance.
          </p>

          <ul className="mt-10 space-y-3 text-sm text-slate-200">
            {[
              "Des profils vérifiés par établissement",
              "Une messagerie qui s'ouvre après un abonnement réciproque",
              "Des alertes email quand vous êtes hors ligne",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-accent-400/20">
                  <Check className="h-3 w-3 text-accent-300" strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-400">© {new Date().getFullYear()} CampusLink</p>
      </aside>

      {/* ---------- Formulaire ---------- */}
      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-glow">
              <GraduationCap className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-ink-900">
              Campus<span className="text-accent-500">Link</span>
            </span>
          </Link>

          <h1 className="text-3xl font-extrabold tracking-tight text-ink-900">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}

          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
