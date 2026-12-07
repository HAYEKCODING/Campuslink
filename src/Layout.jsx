import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  ChevronRight,
  GraduationCap,
  Home,
  LogOut,
  MessageCircle,
  Search,
  Settings as SettingsIcon,
  User,
  Users,
  X,
} from "lucide-react";
import { useAsyncData } from "./hooks/useAsyncData";
import { getCurrentUser } from "./services/profileService";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATIONS_CHANGED_EVENT,
} from "./services/settingsService";
import { logoutRemote } from "./services/authService";
import { getRealtimeClient } from "./lib/realtime";

/**
 * CampusLink — Layout partagé (sidebar + topbar + nav mobile)
 *
 * L'utilisateur courant et ses compteurs (messages non lus, notifications) sont
 * chargés depuis l'API. La cloche ouvre un panneau avec les dernières
 * notifications ; le compteur est rafraîchi en temps réel (STOMP) et à chaque
 * changement d'écran.
 *
 * Props :
 * - active     : libellé du lien de navigation actif
 * - showSearch : affiche la barre de recherche du topbar
 * - contentClassName : classes supplémentaires du conteneur principal
 *   (utilisé par la messagerie pour occuper toute la hauteur)
 */

const DEFAULT_NAV = [
  { label: "Accueil", icon: Home, to: "/app" },
  { label: "Recherche", icon: Search, to: "/app/recherche" },
  { label: "Messages", icon: MessageCircle, to: "/app/messages", badgeKey: "unreadMessages" },
  { label: "Notifications", icon: Bell, to: "/app/parametres?section=notifications", badgeKey: "unreadNotifications" },
  { label: "Mes contacts", icon: Users, to: "/app/contacts" },
  { label: "Profil", icon: User, to: "/app/profil/moi" },
  { label: "Paramètres", icon: SettingsIcon, to: "/app/parametres" },
];

const MOBILE_NAV = [
  { label: "Accueil", icon: Home, to: "/app" },
  { label: "Recherche", icon: Search, to: "/app/recherche" },
  { label: "Messages", icon: MessageCircle, to: "/app/messages", badgeKey: "unreadMessages" },
  { label: "Contacts", icon: Users, to: "/app/contacts" },
  { label: "Profil", icon: User, to: "/app/profil/moi" },
];

function Brand() {
  return (
    <Link to="/app" className="flex items-center gap-2.5" aria-label="CampusLink — accueil">
      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-glow">
        <GraduationCap className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="whitespace-nowrap text-[15px] font-extrabold tracking-tight text-ink-900">
        Campus<span className="text-accent-500">Link</span>
      </span>
    </Link>
  );
}

function relativeTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Math.round((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

export default function Layout({ active = "Accueil", showSearch = true, contentClassName = "", children }) {
  const navigate = useNavigate();
  const { data: user } = useAsyncData(() => getCurrentUser(), []);
  const { data: initialUnreadNotifications } = useAsyncData(() => getUnreadNotificationCount(), []);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notificationToast, setNotificationToast] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelLoading, setPanelLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const panelRef = useRef(null);

  useEffect(() => {
    setUnreadNotifications(initialUnreadNotifications || 0);
  }, [initialUnreadNotifications]);

  useEffect(() => {
    const refreshCount = () => {
      getUnreadNotificationCount()
        .then((count) => setUnreadNotifications(count || 0))
        .catch((error) => console.error("Impossible de mettre à jour le compteur de notifications.", error));
    };
    const rt = getRealtimeClient();
    const onChanged = () => refreshCount();
    const offConnect = rt.onConnect(refreshCount);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
    return () => {
      offConnect();
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
    };
  }, []);

  useEffect(() => {
    let timeoutId;
    const showNotification = (event) => {
      if (!event.detail?.contenu) return;
      setNotificationToast(event.detail);
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => setNotificationToast(null), 6000);
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, showNotification);
    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, showNotification);
    };
  }, []);

  // Fermeture du panneau au clic extérieur / Échap.
  useEffect(() => {
    if (!panelOpen) return undefined;
    const onPointerDown = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) setPanelOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setPanelOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [panelOpen]);

  const openPanel = () => {
    const next = !panelOpen;
    setPanelOpen(next);
    if (!next) return;
    setPanelLoading(true);
    getNotifications()
      .then((list) => setNotifications((list || []).slice(0, 8)))
      .catch(() => setNotifications([]))
      .finally(() => setPanelLoading(false));
  };

  const openNotification = async (notification) => {
    setPanelOpen(false);
    if (!notification.lu) {
      try {
        await markNotificationRead(notification.id);
        setNotifications((current) =>
          current.map((item) => (item.id === notification.id ? { ...item, lu: true } : item))
        );
        setUnreadNotifications((count) => Math.max(0, count - 1));
      } catch {
        // La navigation reste possible même si le marquage échoue.
      }
    }
    if (notification.navigationUrl?.startsWith("/app/")) {
      navigate(notification.navigationUrl);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, lu: true })));
      setUnreadNotifications(0);
    } catch (error) {
      console.error(error);
    }
  };

  const handleLogout = async () => {
    await logoutRemote();
    navigate("/connexion", { replace: true });
  };

  const handleTopbarSearch = (e) => {
    e.preventDefault();
    navigate("/app/recherche");
  };

  const displayName = user?.name || "Mon profil";
  const avatar = user?.photo || null;

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      {/* ---------- Toast temps réel ---------- */}
      {notificationToast && (
        <div
          role="status"
          className="fixed right-4 top-4 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-lift animate-fadeUp"
        >
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Bell className="h-4 w-4" />
          </span>
          <button
            type="button"
            onClick={() => {
              if (notificationToast.navigationUrl?.startsWith("/app/")) {
                navigate(notificationToast.navigationUrl);
              }
              setNotificationToast(null);
            }}
            className="flex-1 text-left"
          >
            <span className="block text-xs font-bold uppercase tracking-wide text-slate-400">
              Nouvelle notification
            </span>
            <span className="mt-1 block text-sm text-slate-700">{notificationToast.contenu}</span>
          </button>
          <button
            type="button"
            aria-label="Fermer la notification"
            onClick={() => setNotificationToast(null)}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ---------- SIDEBAR ---------- */}
      <aside className="sticky top-0 hidden h-screen w-64 flex-col border-r border-slate-200/70 bg-white px-4 py-6 md:flex">
        <div className="px-2">
          <Brand />
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Navigation de l'application">
          {DEFAULT_NAV.map(({ label, icon: Icon, to, badgeKey }) => {
            const isActive = active === label;
            const badgeValue =
              badgeKey === "unreadNotifications"
                ? unreadNotifications
                : badgeKey
                  ? user?.[badgeKey]
                  : null;
            return (
              <Link
                key={label}
                to={to}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? "bg-gradient-to-r from-brand-600 to-accent-500 text-white shadow-glow"
                    : "text-slate-500 hover:bg-slate-100 hover:text-ink-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? "text-white" : "text-slate-400 group-hover:text-brand-600"}`} />
                  {label}
                </span>
                {badgeValue ? (
                  <span
                    className={`min-w-[1.25rem] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                      isActive ? "bg-white/25 text-white" : "bg-brand-100 text-brand-700"
                    }`}
                  >
                    {badgeValue}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Carte utilisateur */}
        <div className="mt-4 rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3">
          <div className="flex items-center gap-3">
            <Link to="/app/profil/moi" className="flex-shrink-0">
              {avatar ? (
                <img
                  src={avatar}
                  alt={`Photo de ${displayName}`}
                  className="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-accent-100 text-sm font-bold text-brand-700 ring-2 ring-white">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink-900">{displayName}</p>
              <Link to="/app/profil/moi" className="text-xs text-slate-400 hover:text-brand-600">
                Voir mon profil
              </Link>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="rounded-full p-2 text-slate-400 transition hover:bg-white hover:text-accent-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ---------- CONTENU ---------- */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur-xl md:px-6">
          <div className="md:hidden">
            <Brand />
          </div>

          {showSearch ? (
            <form onSubmit={handleTopbarSearch} className="relative hidden flex-1 sm:block md:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Rechercher un étudiant, un campus, un intérêt…"
                aria-label="Rechercher un membre"
                className="w-full rounded-full border border-transparent bg-slate-100/80 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 transition focus:border-brand-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
            </form>
          ) : (
            <div className="flex-1" />
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <div className="relative" ref={panelRef}>
              <button
                type="button"
                onClick={openPanel}
                aria-label="Ouvrir les notifications"
                aria-expanded={panelOpen}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full transition ${
                  panelOpen ? "bg-brand-50 text-brand-600" : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <Bell className="h-5 w-5" />
                {unreadNotifications > 0 ? (
                  <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent-500" />
                  </span>
                ) : null}
              </button>

              {panelOpen && (
                <div className="absolute right-0 top-12 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-lift animate-fadeUp">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <p className="text-sm font-bold text-ink-900">Notifications</p>
                    <button
                      type="button"
                      onClick={handleMarkAll}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Tout lire
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {panelLoading && (
                      <div className="space-y-2 p-3">
                        {[0, 1, 2].map((item) => (
                          <div key={item} className="skeleton h-14 rounded-2xl" />
                        ))}
                      </div>
                    )}
                    {!panelLoading && notifications.length === 0 && (
                      <p className="px-4 py-10 text-center text-sm text-slate-400">
                        Aucune notification pour le moment.
                      </p>
                    )}
                    {!panelLoading &&
                      notifications.map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => openNotification(notification)}
                          className={`flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left transition last:border-0 hover:bg-slate-50 ${
                            notification.lu ? "" : "bg-brand-50/40"
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${
                              notification.lu ? "bg-slate-200" : "bg-brand-500"
                            }`}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm leading-snug text-slate-700">
                              {notification.contenu}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate-400">
                              {relativeTime(notification.dateCreation)}
                            </span>
                          </span>
                        </button>
                      ))}
                  </div>

                  <Link
                    to="/app/parametres?section=notifications"
                    onClick={() => setPanelOpen(false)}
                    className="flex items-center justify-center gap-1 border-t border-slate-100 px-4 py-3 text-xs font-semibold text-brand-700 hover:bg-slate-50"
                  >
                    Voir tout le centre de notifications
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/app/profil/moi"
              aria-label="Mon profil"
              className="ml-1 flex h-10 w-10 items-center justify-center overflow-hidden rounded-full ring-2 ring-white"
            >
              {avatar ? (
                <img src={avatar} alt={`Photo de ${displayName}`} className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 to-accent-100 text-sm font-bold text-brand-700">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className={`flex-1 ${contentClassName || "px-4 py-6 md:px-8"}`}>{children}</main>
      </div>

      {/* ---------- NAV MOBILE ---------- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/70 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur md:hidden"
        aria-label="Navigation mobile"
      >
        <div className="flex items-center justify-around">
          {MOBILE_NAV.map(({ label, icon: Icon, to, badgeKey }) => {
            const isActive = active === label;
            const badgeValue = badgeKey ? user?.[badgeKey] : null;
            return (
              <Link
                key={label}
                to={to}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex w-16 flex-col items-center gap-1 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
                  isActive ? "text-brand-600" : "text-slate-400"
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                    isActive ? "bg-brand-50" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                  {badgeValue ? (
                    <span className="absolute right-2 top-0 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-accent-500 px-1 text-[9px] font-bold text-white">
                      {badgeValue}
                    </span>
                  ) : null}
                </span>
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
