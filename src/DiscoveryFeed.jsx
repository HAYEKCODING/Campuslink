import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Check, GraduationCap, MapPin, Search, UserPlus } from "lucide-react";
import Layout from "./Layout";
import { useAsyncData } from "./hooks/useAsyncData";
import {
  getDiscoveryProfiles,
  getSubscribedProfileIds,
  subscribeToProfile,
} from "./services/profileService";
import { EmptyState, ErrorState } from "./components/ui/AsyncStates";

/**
 * CampusLink — Fil de découverte
 *
 * Les profils viennent de GET /profiles/search. Le même appel alimente la
 * section « Nouveaux membres » (pas de route dédiée côté backend).
 */

function ProfileCard({ id, name, university, faculty, interests = [], photo, onSubscribe, subscribed, subscribing, returnTo }) {
  const initial = (name || "?").charAt(0).toUpperCase();

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link to={`/app/profil/${id}`} state={{ from: returnTo }} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        {photo ? (
          <img
            src={photo}
            alt={`Profil de ${name || "ce membre"}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 via-brand-50 to-accent-100">
            <span className="text-4xl font-extrabold text-brand-300">{initial}</span>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink-950/95 via-ink-900/55 to-transparent" aria-hidden="true" />

        {subscribed && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-emerald-600 shadow-sm backdrop-blur">
            <Check className="h-3 w-3" strokeWidth={3} />
            Abonné
          </span>
        )}

        <div className="absolute inset-x-3 bottom-3">
          <p className="truncate text-sm font-bold text-white drop-shadow">{name || "Membre CampusLink"}</p>
          {university && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-white/80">
              <GraduationCap className="h-3 w-3 flex-shrink-0" />
              {university}
            </p>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {faculty && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2.5 py-1 text-[11px] font-semibold text-accent-700">
              {faculty}
            </span>
          )}
          {interests.slice(0, 2).map((tag) => (
            <span key={tag} className="cl-chip">
              {tag}
            </span>
          ))}
          {interests.length > 2 && <span className="text-[11px] text-slate-400">+{interests.length - 2}</span>}
        </div>

        <div className="mt-auto flex items-center gap-2">
          <Link
            to={`/app/profil/${id}`}
            state={{ from: returnTo }}
            className="flex-1 rounded-full border border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Voir le profil
          </Link>
          {subscribed ? (
            <span
              aria-label={`Déjà abonné au profil de ${name || "ce membre"}`}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-600"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
              Abonné
            </span>
          ) : (
            <button
              type="button"
              onClick={onSubscribe}
              disabled={subscribing}
              aria-label={`S'abonner au profil de ${name || "ce membre"}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-brand-600 to-accent-500 px-3.5 py-2 text-xs font-semibold text-white shadow-glow transition hover:from-brand-700 hover:to-accent-600 disabled:opacity-70"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {subscribing ? "…" : "S'abonner"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-soft">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-3 w-1/3 rounded-full" />
        <div className="skeleton h-8 w-full rounded-full" />
      </div>
    </div>
  );
}

export default function DiscoveryFeed() {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const { data, loading, error, reload } = useAsyncData(
    async () => {
      const [profiles, subscribedProfileIds] = await Promise.all([
        getDiscoveryProfiles(),
        getSubscribedProfileIds(),
      ]);
      return { profiles, subscribedProfileIds };
    },
    []
  );
  const profiles = data?.profiles;
  const [subscribeNotice, setSubscribeNotice] = React.useState("");
  const [subscribeError, setSubscribeError] = React.useState("");
  const [subscribedProfiles, setSubscribedProfiles] = React.useState(() => new Set());
  const [subscribingProfiles, setSubscribingProfiles] = React.useState(() => new Set());

  const handleSubscribe = (profile) => {
    if (
      data?.subscribedProfileIds.has(profile.legacyId) ||
      subscribedProfiles.has(profile.legacyId) ||
      subscribingProfiles.has(profile.legacyId)
    ) return;
    setSubscribeNotice("");
    setSubscribeError("");
    setSubscribingProfiles((current) => new Set(current).add(profile.legacyId));
    subscribeToProfile(profile.legacyId)
      .then(() => {
        setSubscribedProfiles((current) => new Set(current).add(profile.legacyId));
        setSubscribeNotice(`Vous êtes maintenant abonné au profil de ${profile.name || "ce membre"}.`);
      })
      .catch((err) => setSubscribeError(err.message || "Impossible d'enregistrer votre abonnement."))
      .finally(() => {
        setSubscribingProfiles((current) => {
          const next = new Set(current);
          next.delete(profile.legacyId);
          return next;
        });
      });
  };

  const newMembers = profiles ? profiles.slice(0, 8) : null;

  return (
    <Layout active="Accueil">
      <div className="mx-auto w-full max-w-6xl">
        {/* ---------- BANDEAU ---------- */}
        <section className="relative mb-6 overflow-hidden rounded-4xl bg-ink-900 px-7 py-8 text-white md:px-10 md:py-10">
          <div className="absolute inset-0 bg-mesh opacity-90" aria-hidden="true" />
          <div className="absolute inset-0 bg-grid opacity-[0.07]" aria-hidden="true" />
          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-200">
                Votre campus
              </p>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
                Bonjour 👋
              </h1>
              <p className="mt-2 max-w-lg text-sm text-slate-300">
                Voici des étudiants à découvrir pour vos projets et centres d'intérêt.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                <GraduationCap className="h-3.5 w-3.5 text-accent-300" />
                {profiles ? `${profiles.length} profils` : "Profils à découvrir"}
              </span>
              <Link to="/app/recherche" className="cl-btn bg-white px-4 py-2 text-xs text-ink-900 hover:bg-slate-100">
                <Search className="h-3.5 w-3.5" />
                Affiner
              </Link>
            </div>
          </div>
        </section>

        {subscribeNotice && (
          <p role="status" className="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {subscribeNotice}
            <span className="ml-1 text-emerald-600/80">Une alerte est envoyée à ce membre s'il est hors ligne.</span>
          </p>
        )}
        {subscribeError && (
          <p role="alert" className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
            {subscribeError}
          </p>
        )}

        {loading && (
          <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <CardSkeleton key={item} />
            ))}
          </div>
        )}

        {!loading && error && (
          <ErrorState label="Impossible de charger les profils pour le moment." onRetry={reload} />
        )}

        {!loading && !error && (!profiles || profiles.length === 0) && (
          <EmptyState label="Aucun profil à vous proposer pour l'instant." />
        )}

        {!loading && !error && profiles && profiles.length > 0 && (
          <div className="stagger mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {profiles.map((profile) => (
              <ProfileCard
                key={profile.id}
                {...profile}
                onSubscribe={() => handleSubscribe(profile)}
                subscribed={
                  data.subscribedProfileIds.has(profile.legacyId) ||
                  subscribedProfiles.has(profile.legacyId)
                }
                subscribing={subscribingProfiles.has(profile.legacyId)}
                returnTo={returnTo}
              />
            ))}
          </div>
        )}

        {newMembers && newMembers.length > 0 && (
          <section className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-ink-900">Nouveaux membres</p>
                <p className="text-xs text-slate-400">Les derniers profils qui ont rejoint votre campus</p>
              </div>
              <Link to="/app/recherche" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                Tout voir
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="no-scrollbar flex items-center gap-4 overflow-x-auto pb-1">
              {newMembers.map((member) => (
                <Link
                  key={member.id}
                  to={`/app/profil/${member.id}`}
                  state={{ from: returnTo }}
                  aria-label={member.name || "Voir le profil"}
                  className="group flex w-20 flex-shrink-0 flex-col items-center gap-2"
                >
                  {member.photo ? (
                    <img
                      src={member.photo}
                      alt=""
                      className="h-14 w-14 rounded-full object-cover ring-2 ring-white shadow transition group-hover:ring-brand-300"
                    />
                  ) : (
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-accent-100 text-sm font-bold text-brand-700 ring-2 ring-white shadow">
                      {(member.name || "?").charAt(0)}
                    </span>
                  )}
                  <span className="w-full truncate text-center text-[11px] font-medium text-slate-500 group-hover:text-brand-700">
                    {(member.name || "Membre").split(" ")[0]}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {profiles && profiles.length > 0 && (
          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <MapPin className="h-3.5 w-3.5" />
            Profils proposés selon votre campus et vos centres d'intérêt
          </p>
        )}
      </div>
    </Layout>
  );
}
