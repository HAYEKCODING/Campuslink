import React, { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MessageCircle, Search, Users } from "lucide-react";
import Layout from "./Layout";
import { useAsyncData } from "./hooks/useAsyncData";
import { getMatches } from "./services/matchesService";
import { LoadingState, EmptyState, ErrorState } from "./components/ui/AsyncStates";

/**
 * CampusLink — Liste des conversations
 *
 * Une conversation correspond à un abonnement réciproque (GET /matches).
 * Le backend renvoie désormais l'aperçu du dernier message, sa date et le
 * nombre de messages non lus : la liste ressemble donc à une vraie messagerie.
 */

function formatStamp(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Hier";
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-3">
      <div className="skeleton h-12 w-12 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-3 w-1/3 rounded-full" />
        <div className="skeleton h-3 w-2/3 rounded-full" />
      </div>
    </div>
  );
}

export default function MessagesList() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const { data: matches, loading, error, reload } = useAsyncData(() => getMatches(), []);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!matches) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return matches;
    return matches.filter((match) =>
      (match.autreUtilisateurNom || "Membre CampusLink").toLowerCase().includes(needle)
    );
  }, [matches, query]);

  const totalUnread = (matches || []).reduce((sum, match) => sum + (match.nonLus || 0), 0);

  return (
    <Layout active="Messages" showSearch={false}>
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="cl-eyebrow">Messagerie</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">Messages</h1>
            <p className="mt-1 text-sm text-slate-500">
              {totalUnread > 0
                ? `${totalUnread} message${totalUnread > 1 ? "s" : ""} non lu${totalUnread > 1 ? "s" : ""}`
                : "Toutes vos conversations au même endroit"}
            </p>
          </div>
          <Link to="/app/contacts" className="cl-btn-ghost text-xs">
            <Users className="h-4 w-4" />
            Mes contacts
          </Link>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-soft">
          <div className="border-b border-slate-100 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher une conversation"
                aria-label="Rechercher une conversation"
                className="w-full rounded-full border border-transparent bg-slate-100/80 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 transition focus:border-brand-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
            </div>
          </div>

          <div className="p-2">
            {loading && (
              <div className="space-y-1">
                {[0, 1, 2].map((item) => (
                  <ConversationSkeleton key={item} />
                ))}
                <p className="px-3 pb-2 text-xs text-slate-400">Chargement de vos conversations…</p>
              </div>
            )}

            {!loading && error && <ErrorState label="Impossible de charger vos messages." onRetry={reload} />}

            {!loading && !error && (!matches || matches.length === 0) && (
              <div className="px-6 py-10">
                <EmptyState label="Aucune conversation pour l'instant. Abonnez-vous à un profil pour démarrer un échange." />
                <div className="mt-4 text-center">
                  <Link to="/app" className="cl-btn-soft text-xs">
                    Découvrir des profils
                  </Link>
                </div>
              </div>
            )}

            {!loading && !error && matches && matches.length > 0 && filtered.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-slate-400">
                Aucune conversation ne correspond à « {query} ».
              </p>
            )}

            {!loading && !error && filtered.length > 0 && (
              <ul className="divide-y divide-slate-50">
                {filtered.map((match) => {
                  const name = match.autreUtilisateurNom || "Membre CampusLink";
                  const unread = match.nonLus || 0;
                  const preview = match.dernierMessage
                    || (match.statut === "ACTIF" ? "Dites bonjour pour lancer la discussion" : "Conversation rompue");

                  return (
                    <li key={match.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/app/messages/${match.id}`, { state: { from: returnTo } })}
                        className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-slate-50"
                      >
                        <div className="relative flex-shrink-0">
                          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-100 to-accent-100 text-sm font-bold text-brand-700">
                            {match.autreUtilisateurPhoto ? (
                              <img src={match.autreUtilisateurPhoto} alt="" className="h-full w-full object-cover" />
                            ) : (
                              name.charAt(0).toUpperCase()
                            )}
                          </div>
                          {unread > 0 && (
                            <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                              {unread > 9 ? "9+" : unread}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className={`truncate text-sm ${unread > 0 ? "font-extrabold text-ink-900" : "font-bold text-slate-800"}`}>
                              {name}
                            </p>
                            <span className="flex-shrink-0 text-[11px] text-slate-400">
                              {formatStamp(match.dernierMessageDate || match.dateMatch)}
                            </span>
                          </div>
                          <p className={`mt-0.5 truncate text-xs ${unread > 0 ? "font-semibold text-slate-600" : "text-slate-400"}`}>
                            {preview}
                          </p>
                        </div>

                        <MessageCircle className="h-4 w-4 flex-shrink-0 text-slate-300" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Vous recevez un email lorsqu'un contact vous écrit pendant que vous êtes hors ligne.
        </p>
      </div>
    </Layout>
  );
}
