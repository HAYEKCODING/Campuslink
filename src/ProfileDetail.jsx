import React, { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Flag,
  GraduationCap,
  MapPin,
  MessageCircle,
  Pencil,
  Sparkles,
  UserCheck,
  UserPlus,
} from "lucide-react";
import Layout from "./Layout";
import { useAsyncData } from "./hooks/useAsyncData";
import {
  getMyProfile,
  getProfileById,
  getSubscribedProfileIds,
  subscribeToProfile,
} from "./services/profileService";
import { getMatches } from "./services/matchesService";
import { getBlockedUsers } from "./services/safetyService";
import ReportBlockDialog from "./components/ReportBlockDialog";
import { LoadingState, ErrorState } from "./components/ui/AsyncStates";

/**
 * CampusLink — Profil détaillé
 *
 *  - /app/profil/moi  → mon profil (GET /profiles/me)
 *  - /app/profil/:id  → fiche publique (GET /profiles/{id}/public)
 *
 * La messagerie n'est ouverte qu'entre membres liés par un abonnement
 * réciproque : le bouton « Message » n'est actif que si le contact existe
 * (GET /matches), sinon il invite à s'abonner d'abord.
 */

const SELF_IDS = ["moi", "me"];

export default function ProfileDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isSelf = SELF_IDS.includes(id);
  const [subscribeNotice, setSubscribeNotice] = useState("");
  const [subscribeError, setSubscribeError] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [safetyNotice, setSafetyNotice] = useState("");
  const returnTo = location.state?.from;

  const goBack = () => {
    if (typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
      navigate(returnTo);
    } else if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate("/app");
    }
  };

  const { data: profile, loading, error, reload } = useAsyncData(
    () => (isSelf ? getMyProfile() : getProfileById(id)),
    [id, isSelf]
  );
  const { data: matches } = useAsyncData(() => (isSelf ? Promise.resolve([]) : getMatches()), [isSelf]);
  const { data: blockedUsers, reload: reloadBlocked } = useAsyncData(
    () => (isSelf ? Promise.resolve([]) : getBlockedUsers().catch(() => [])),
    [isSelf]
  );
  // Abonnements existants : sans cet appel, la fiche affichait « S'abonner »
  // sur un profil déjà suivi et le POST répondait « déjà abonné ».
  const { data: subscribedProfileIds, loading: subscribedLoading } = useAsyncData(
    () => (isSelf ? Promise.resolve(new Set()) : getSubscribedProfileIds().catch(() => new Set())),
    [isSelf]
  );

  const contact = !isSelf && matches && profile
    ? matches.find((m) => m.autreUtilisateurProfilId === profile.id)
    : null;
  const alreadySubscribed = Boolean(
    subscribed || (profile?.legacyId != null && subscribedProfileIds?.has(profile.legacyId))
  );

  const handleSubscribe = () => {
    if (alreadySubscribed || subscribing) return;
    setSubscribeNotice("");
    setSubscribeError("");
    setSubscribing(true);
    subscribeToProfile(profile?.legacyId)
      .then(() => {
        setSubscribed(true);
        setSubscribeNotice(`Vous êtes maintenant abonné au profil de ${profile?.name || "ce membre"}.`);
      })
      .catch((err) => setSubscribeError(err.message || "Impossible d'enregistrer votre abonnement."))
      .finally(() => setSubscribing(false));
  };

  if (loading) {
    return (
      <Layout active="Profil" showSearch={false}>
        <div className="flex min-h-[50vh] items-center justify-center">
          <LoadingState label="Chargement du profil..." />
        </div>
      </Layout>
    );
  }

  if (error || !profile) {
    return (
      <Layout active="Profil" showSearch={false}>
        <div className="flex min-h-[50vh] items-center justify-center">
          <ErrorState label="Impossible de charger ce profil." onRetry={reload} />
        </div>
      </Layout>
    );
  }

  const { name, university, faculty, city, about, interests = [], photo } = profile;
  const initial = (name || "?").charAt(0).toUpperCase();
  const isBlocked = (blockedUsers || []).some(
    (block) => String(block.cibleId) === String(profile.legacyId)
  );

  return (
    <Layout active="Profil" showSearch={false}>
    <div className="mx-auto w-full max-w-4xl">
      <button
        type="button"
        onClick={goBack}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour
      </button>

      <div className="overflow-hidden rounded-4xl border border-slate-200/70 bg-white shadow-soft">
        {/* Bandeau */}
        <div className="relative h-36 bg-ink-900 md:h-44">
          <div className="absolute inset-0 bg-mesh" aria-hidden="true" />
          <div className="absolute inset-0 bg-grid opacity-[0.08]" aria-hidden="true" />
        </div>

        <div className="px-6 pb-8 md:px-10">
          <div className="relative z-10 -mt-14 flex flex-col gap-5 md:-mt-16 md:flex-row md:items-end md:justify-between">
            <div className="flex items-end gap-4">
              <div className="h-28 w-28 flex-shrink-0 overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-br from-brand-100 to-accent-100 shadow-lift md:h-32 md:w-32">
                {photo ? (
                  <img src={photo} alt={`Photo de profil de ${name || "ce membre"}`} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-4xl font-extrabold text-brand-500">
                    {initial}
                  </span>
                )}
              </div>
            </div>

            {!isSelf && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleSubscribe}
                  disabled={alreadySubscribed || subscribing || (!isSelf && subscribedLoading)}
                  aria-pressed={alreadySubscribed}
                  className={alreadySubscribed ? "cl-btn bg-emerald-50 px-5 py-2.5 text-emerald-700" : "cl-btn-primary"}
                >
                  {alreadySubscribed ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  {alreadySubscribed ? "Abonné" : subscribing ? "Abonnement..." : "S'abonner"}
                </button>
                <button
                  onClick={() => contact && navigate(`/app/messages/${contact.id}`, {
                    state: { from: `${location.pathname}${location.search}${location.hash}` },
                  })}
                  disabled={!contact || isBlocked}
                  title={
                    isBlocked
                      ? "Débloquez ce membre pour lui écrire"
                      : contact
                        ? undefined
                        : "Abonnez-vous pour ouvrir la discussion"
                  }
                  className="cl-btn-ghost"
                >
                  <MessageCircle className="h-4 w-4" />
                  Message
                </button>
                <button
                  type="button"
                  onClick={() => setSafetyOpen(true)}
                  disabled={!profile.legacyId}
                  className="cl-btn-ghost hover:bg-rose-50 hover:text-rose-700"
                >
                  <Flag className="h-4 w-4" />
                  Signaler / bloquer
                </button>
              </div>
            )}
          </div>

          <div className="mt-5">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 md:text-3xl">
              {name || "Membre CampusLink"}
            </h1>
            {isSelf && (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">
                <Sparkles className="h-3 w-3" />
                Votre profil
              </span>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
              {(university || faculty) && (
                <span className="inline-flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-slate-400" />
                  {university}
                  {university && faculty ? " — " : ""}
                  {faculty}
                </span>
              )}
              {city && (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {city}
                </span>
              )}
            </div>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-[1.6fr_1fr]">
            <section>
              <h2 className="text-sm font-bold text-ink-900">À propos</h2>
              {about ? (
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{about}</p>
              ) : (
                <p className="mt-2 text-sm text-slate-400">
                  {isSelf
                    ? "Ajoutez une courte bio pour que les autres étudiants sachent ce que vous étudiez."
                    : "Ce membre n'a pas encore écrit de présentation."}
                </p>
              )}
            </section>

            <section>
              <h2 className="text-sm font-bold text-ink-900">Centres d'intérêt</h2>
              {interests.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {interests.map((interest) => (
                    <span key={interest} className="cl-chip">
                      {interest}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-400">Aucun centre d'intérêt renseigné.</p>
              )}
            </section>
          </div>

          {isSelf && (
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => navigate("/onboarding/1")} className="cl-btn-primary">
                <Pencil className="h-4 w-4" />
                Compléter mon profil
              </button>
              <button onClick={() => navigate("/app/parametres?section=profile")} className="cl-btn-ghost">
                Modifier mes informations
              </button>
            </div>
          )}

          {!isSelf && (
            <div className="mt-6 space-y-2">
              {safetyNotice && <p role="status" className="text-sm text-slate-600">{safetyNotice}</p>}
              {isBlocked && (
                <p className="rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  Vous avez bloqué ce membre. Il ne peut plus vous contacter ni s'abonner à votre profil.
                </p>
              )}
              {subscribeNotice && <p role="status" className="text-sm text-emerald-600">{subscribeNotice}</p>}
              {subscribeError && <p role="alert" className="text-sm text-rose-500">{subscribeError}</p>}
              {!contact && (
                <p className="rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
                  La messagerie s'ouvre uniquement après un abonnement réciproque : si ce membre
                  s'abonne aussi à votre profil, la conversation démarre automatiquement.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

    <ReportBlockDialog
      open={safetyOpen}
      target={{ legacyId: profile.legacyId, name, matchId: contact?.id }}
      blocked={isBlocked}
      onClose={() => setSafetyOpen(false)}
      onReported={() => setSafetyNotice("Votre signalement a été transmis à la modération.")}
      onBlocked={() => {
        setSafetyNotice(`${name || "Ce membre"} est bloqué : il ne peut plus vous contacter.`);
        reloadBlocked();
      }}
      onUnblocked={() => {
        setSafetyNotice(`${name || "Ce membre"} est débloqué.`);
        reloadBlocked();
      }}
    />
    </Layout>
  );
}
