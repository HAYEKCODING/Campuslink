import React, { useCallback, useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Phone, Video, Smile, Send, Paperclip, FolderOpen,
  FileText, Download, X, ChevronLeft, ChevronRight, ExternalLink, LoaderCircle,
  Clock3, Hand, PawPrint, Apple, CircleDot, CarFront, Lightbulb, Flag, Search,
  CheckCheck, MessageCircle, Ban,
} from "lucide-react";
import Layout from "./Layout";
import { useAsyncData } from "./hooks/useAsyncData";
import {
  CHAT_MESSAGES_PAGE_SIZE, getChatMediaContent, getChatMediaLibrary, getMessagesPage,
  markMessagesRead, sendChatMedia, sendMessage,
} from "./services/messagesService";
import { getBlockedUsers } from "./services/safetyService";
import { canMarkMessagesRead } from "./lib/readReceipts";
import ReportBlockDialog from "./components/ReportBlockDialog";
import { getMatches } from "./services/matchesService";
import { getMyProfile } from "./services/profileService";
import { getRealtimeClient, sendTyping } from "./lib/realtime";
import { LoadingState, ErrorState } from "./components/ui/AsyncStates";

const EMOJI_CATEGORIES = [
  { name: "Récents", icon: Clock3, emojis: ["😂", "🙂", "😊", "😏", "🙏", "😔", "😭", "👌", "🤣", "😐", "🛍️", "😁", "🎉", "😢", "🦦", "👀"] },
  { name: "Visages", icon: Smile, emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🥹", "😊", "😇", "🙂", "🙃", "😉", "😋", "🤩", "😎", "😭", "😢", "😡", "🤔", "🤗", "🥳", "😴", "🤭", "😏", "😔", "😐", "🥱", "😬", "🥲", "😮‍💨"] },
  { name: "Gestes", icon: Hand, emojis: ["👋", "🤚", "✋", "🖐️", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "👍", "👎", "✊", "👏", "🙌", "👐", "🤝", "🙏"] },
  { name: "Animaux", icon: PawPrint, emojis: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🐦", "🦄", "🦋", "🐢", "🐬", "🦦", "🐾"] },
  { name: "Nourriture", icon: Apple, emojis: ["🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍒", "🍑", "🥭", "🍍", "🥑", "🍕", "🍔", "🍟", "🌮", "🍣", "🍰", "🍩", "☕", "🧋", "🍿"] },
  { name: "Activités", icon: CircleDot, emojis: ["⚽", "🏀", "🏈", "⚾", "🎾", "🏐", "🏉", "🎱", "🏓", "🏸", "🥊", "🎮", "🎯", "🎨", "🎤", "🎧", "🎼", "🎸", "🎉", "🎊", "🎈", "🥇", "🏆", "🎳"] },
  { name: "Voyages", icon: CarFront, emojis: ["🚗", "🚕", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚲", "🛵", "✈️", "🚀", "🚁", "🚢", "⛵", "🚂", "🏠", "🏖️", "🏝️", "🌍", "🌈", "🌅", "🌃", "🗽"] },
  { name: "Objets", icon: Lightbulb, emojis: ["💡", "📱", "💻", "⌚", "📷", "🎥", "📚", "✏️", "📝", "📦", "🎁", "🔑", "🔒", "💰", "💎", "🛍️", "🧸", "🎈", "🕯️", "🪄", "📌", "🧭", "🪞", "🛒"] },
  { name: "Symboles", icon: Flag, emojis: ["🔥", "✨", "⭐", "🌟", "💯", "☀️", "🌙", "☁️", "⚡", "❄️", "🌸", "🍀", "✅", "❌", "💬", "💭", "♻️", "🏳️", "🏁", "🚩", "🎌"] },
];
const EMOJI_SEARCH_TERMS = {
  "😂": "rire drôle pleurer joie",
  "🤣": "rire drôle mort de rire",
  "😊": "sourire heureux content",
  "😭": "pleurer triste larmes",
  "😢": "pleurer triste larme",
  "😔": "triste déçu",
  "🙏": "merci prier mains",
  "👍": "pouce ok oui bien",
  "🎉": "fête anniversaire celebration",
  "🔥": "feu chaud flamme",
  "☕": "café boisson",
  "🍕": "pizza nourriture",
  "🐶": "chien animal",
  "🐱": "chat animal",
  "🚗": "voiture auto transport",
  "💡": "idée lumière ampoule",
};
const MAX_CHAT_MEDIA_BYTES = 50 * 1024 * 1024;
const CHAT_MEDIA_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.webm,.pdf,.doc,.docx";
const URL_PATTERN = /(https?:\/\/[^\s<>]+)/gi;
const QUICK_STARTERS = [
  "Salut ! On révise ensemble ?",
  "Tu es dispo cette semaine ?",
  "Tu suis quel cours en ce moment ?",
];

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function renderMessageText(content) {
  if (!content) return null;
  return content.split(URL_PATTERN).map((part, index) => {
    if (!/^https?:\/\//i.test(part)) return part;
    const suffix = part.match(/[.,!?;:)\]}]+$/)?.[0] || "";
    const href = suffix ? part.slice(0, -suffix.length) : part;
    return (
      <React.Fragment key={`${index}-${href}`}>
        <a href={href} target="_blank" rel="noopener noreferrer" className="underline break-all">
          {href}
        </a>
        {suffix}
      </React.Fragment>
    );
  });
}

function formatTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(iso) {
  if (!iso) return "Aujourd'hui";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Aujourd'hui";
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return "Aujourd'hui";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Hier";
  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

function ChatMediaPreview({ matchId, media, compact = false }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const isImage = media?.contentType?.startsWith("image/");
  const isVideo = media?.contentType?.startsWith("video/");

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setLoading(true);
    setError("");
    getChatMediaContent(matchId, media.messageId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch((err) => {
        if (active) setError(err.message || "Impossible de charger ce fichier.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [matchId, media.messageId]);

  const download = () => {
    if (!url) return;
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = media.fileName;
    anchor.click();
  };

  const open = () => {
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-2 text-xs opacity-80">
        <LoaderCircle className="h-4 w-4 animate-spin" />
        Chargement du fichier…
      </div>
    );
  }
  if (error) return <p role="alert" className="py-2 text-xs text-rose-500">{error}</p>;

  return (
    <div className={`space-y-2 ${compact ? "max-w-56" : "w-full"}`}>
      {isImage && <img src={url} alt={media.fileName} className="max-h-64 w-full rounded-xl object-contain" />}
      {isVideo && <video src={url} controls preload="metadata" className="max-h-64 w-full rounded-xl" />}
      {!isImage && !isVideo && (
        <div className="flex items-center gap-2 rounded-xl bg-black/5 p-2 text-xs">
          <FileText className="h-5 w-5 flex-shrink-0" />
          <span className="min-w-0 flex-1 truncate">{media.fileName}</span>
          <span>{formatFileSize(media.sizeBytes)}</span>
        </div>
      )}
      <div className="flex items-center gap-3 text-xs">
        {url && (
          <button type="button" onClick={open} className="inline-flex items-center gap-1 underline">
            <ExternalLink className="h-3.5 w-3.5" />
            Ouvrir
          </button>
        )}
        <button type="button" onClick={download} className="inline-flex items-center gap-1 underline">
          <Download className="h-3.5 w-3.5" />
          Télécharger
        </button>
      </div>
    </div>
  );
}

/**
 * CampusLink — Conversation (chat)
 *
 * Une conversation = un abonnement réciproque (`/app/messages/:matchId`) :
 *  - en-tête    : GET /matches (identité de l'interlocuteur)
 *  - historique : GET /matches/{matchId}/messages (chronologique)
 *  - envoi      : POST /matches/{matchId}/messages (ajout optimiste + renvoi)
 *  - direct     : STOMP /user/queue/messages et /user/queue/read-receipts
 */
export default function ChatConversation() {
  const { id: matchId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: matchList, loading: matchesLoading, error: matchesError, reload: reloadMatches } =
    useAsyncData(() => getMatches(), []);
  const { data: firstPage, loading, error, reload } =
    useAsyncData(() => getMessagesPage(matchId, 0, CHAT_MESSAGES_PAGE_SIZE), [matchId]);
  const { data: me } = useAsyncData(() => getMyProfile().catch(() => null), []);
  const { data: blockedUsers, reload: reloadBlocked } =
    useAsyncData(() => getBlockedUsers().catch(() => []), []);

  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [emojiCategory, setEmojiCategory] = useState(0);
  const [emojiSearch, setEmojiSearch] = useState("");
  const [recentEmojis, setRecentEmojis] = useState(EMOJI_CATEGORIES[0].emojis);
  const [messageError, setMessageError] = useState("");
  const [mediaUploading, setMediaUploading] = useState(false);
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false);
  const [mediaCategory, setMediaCategory] = useState("MEDIA");
  const [mediaPage, setMediaPage] = useState(0);
  const [mediaLibrary, setMediaLibrary] = useState(null);
  const [mediaLibraryLoading, setMediaLibraryLoading] = useState(false);
  const [mediaLibraryError, setMediaLibraryError] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [nextPage, setNextPage] = useState(1);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);
  // Tous les hooks sont déclarés AVANT les sorties conditionnelles.
  const typingTimerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesScrollRef = useRef(null);
  const uploadInputRef = useRef(null);
  const draftInputRef = useRef(null);
  const stickToBottomRef = useRef(true);
  const pendingReadRef = useRef(false);

  useEffect(() => {
    if (!mediaLibraryOpen) return undefined;
    let active = true;
    setMediaLibraryLoading(true);
    setMediaLibraryError("");
    getChatMediaLibrary(matchId, mediaCategory, mediaPage)
      .then((result) => {
        if (active) setMediaLibrary(result);
      })
      .catch((err) => {
        if (active) setMediaLibraryError(err.message || "Impossible de charger la bibliothèque.");
      })
      .finally(() => {
        if (active) setMediaLibraryLoading(false);
      });
    return () => { active = false; };
  }, [matchId, mediaCategory, mediaLibraryOpen, mediaPage]);

  /**
   * N'envoie l'accusé de lecture que si l'onglet est visible. Un message reçu
   * pendant que l'onglet est caché est mémorisé et marqué lu au retour.
   */
  const markReadWhenVisible = useCallback(() => {
    if (!canMarkMessagesRead(typeof document === "undefined" ? null : document)) {
      pendingReadRef.current = true;
      return;
    }
    pendingReadRef.current = false;
    markMessagesRead(matchId).catch((err) => {
      setMessageError(err.message || "Impossible de mettre les messages à jour comme lus.");
    });
  }, [matchId]);

  useEffect(() => {
    if (!firstPage) return;
    setMessages((current) => {
      // Fusionne la page chargée avec les messages déjà arrivés en direct
      // pendant le chargement, sans mélanger deux conversations.
      const merged = new Map();
      const sameConversation = current.filter(
        (message) => String(message.matchId) === String(matchId)
      );
      [...firstPage.messages, ...sameConversation].forEach((message, index) => {
        const key = message.id == null ? `pending-${index}` : String(message.id);
        merged.set(key, { ...message, time: formatTime(message.dateEnvoi) });
      });
      return [...merged.values()].sort(
        (left, right) => new Date(left.dateEnvoi || 0) - new Date(right.dateEnvoi || 0)
      );
    });
    setHasMore(firstPage.hasMore);
    setNextPage(firstPage.page + 1);
    stickToBottomRef.current = true;
    markReadWhenVisible();
  }, [firstPage, markReadWhenVisible]);

  useEffect(() => {
    const handleVisibility = () => {
      if (pendingReadRef.current) markReadWhenVisible();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleVisibility);
    };
  }, [markReadWhenVisible]);

  // Messages entrants en direct (STOMP), dédupliqués par id.
  useEffect(() => {
    const rt = getRealtimeClient();
    rt.connect();
    const subscription = rt.subscribeUser("/queue/messages", (frame) => {
      let incoming;
      try {
        incoming = JSON.parse(frame.body);
      } catch {
        return;
      }
      if (String(incoming.matchId) !== String(matchId)) return;
      setMessages((prev) => {
        if (incoming.id != null && prev.some((m) => String(m.id) === String(incoming.id))) return prev;
        return [...prev, { ...incoming, time: formatTime(incoming.dateEnvoi) }];
      });
      stickToBottomRef.current = true;
      markReadWhenVisible();
    });
    const receipts = rt.subscribeUser("/queue/read-receipts", (frame) => {
      try {
        const receipt = JSON.parse(frame.body);
        if (String(receipt.matchId) !== String(matchId)) return;
        setMessages((prev) =>
          prev.map((message) =>
            (message.fromMe ?? (me && message.expediteurId === me.legacyId)) &&
            String(message.matchId) === String(matchId)
              ? { ...message, statutLecture: "LU" }
              : message
          )
        );
      } catch {
        setMessageError("Un accusé de lecture reçu est invalide.");
      }
    });
    return () => {
      subscription.unsubscribe();
      receipts.unsubscribe();
    };
  }, [matchId, me, markReadWhenVisible]);

  useEffect(() => {
    // Ne pas forcer le défilement quand on vient de charger des messages
    // plus anciens en haut de la conversation.
    if (stickToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Indicateur « en train d'écrire » de l'interlocuteur (broadcast /topic).
  useEffect(() => {
    const rt = getRealtimeClient();
    rt.connect();
    let active = { unsubscribe() {} };
    const offConnect = rt.onConnect(() => {
      active.unsubscribe();
      active = rt.subscribe(`/topic/matches/${matchId}/typing`, (frame) => {
        try {
          const event = JSON.parse(frame.body);
          if (me && event.utilisateurId === me.legacyId) return;
          setPeerTyping(!!event.enTrainDecrire);
        } catch {
          // trame malformée : ignorée
        }
      });
    });
    return () => {
      offConnect();
      active.unsubscribe();
      setPeerTyping(false);
    };
  }, [matchId, me]);

  useEffect(() => {
    if (!peerTyping) return undefined;
    const timer = setTimeout(() => setPeerTyping(false), 4000);
    return () => clearTimeout(timer);
  }, [peerTyping]);

  useEffect(() => () => clearTimeout(typingTimerRef.current), []);

  if (loading || matchesLoading) {
    return (
      <Layout active="Messages" showSearch={false}>
        <div className="flex min-h-[50vh] items-center justify-center">
          <LoadingState label="Chargement de la conversation..." />
        </div>
      </Layout>
    );
  }

  if (error || matchesError) {
    return (
      <Layout active="Messages" showSearch={false}>
        <div className="flex min-h-[50vh] items-center justify-center">
          <ErrorState
            label="Impossible de charger cette conversation."
            onRetry={() => {
              reload();
              reloadMatches();
            }}
          />
        </div>
      </Layout>
    );
  }

  const match = (matchList || []).find((m) => String(m.id) === String(matchId));
  const contact = {
    name: match?.autreUtilisateurNom || "Conversation",
    photo: match?.autreUtilisateurPhoto || null,
    profileId: match?.autreUtilisateurProfilId || null,
    legacyId: match?.autreUtilisateurId ?? null,
  };

  const isBlocked = (blockedUsers || []).some(
    (block) => String(block.cibleId) === String(contact.legacyId)
  );

  const loadOlder = async () => {
    if (!hasMore || loadingOlder) return;
    const container = messagesScrollRef.current;
    const previousHeight = container?.scrollHeight ?? 0;
    setLoadingOlder(true);
    stickToBottomRef.current = false;
    setMessageError("");
    try {
      const page = await getMessagesPage(matchId, nextPage, CHAT_MESSAGES_PAGE_SIZE);
      setMessages((prev) => {
        const known = new Set(prev.filter((m) => m.id != null).map((m) => String(m.id)));
        const older = page.messages
          .filter((m) => m.id == null || !known.has(String(m.id)))
          .map((m) => ({ ...m, time: formatTime(m.dateEnvoi) }));
        return [...older, ...prev].sort(
          (left, right) => new Date(left.dateEnvoi || 0) - new Date(right.dateEnvoi || 0)
        );
      });
      setHasMore(page.hasMore);
      setNextPage(page.page + 1);
      // Conserve le message en cours de lecture à l'écran : la hauteur
      // ajoutée au-dessus est compensée par un décalage équivalent.
      requestAnimationFrame(() => {
        if (container) {
          container.scrollTop = container.scrollHeight - previousHeight;
        }
      });
    } catch (err) {
      setMessageError(err.message || "Impossible de charger les messages plus anciens.");
      stickToBottomRef.current = true;
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    const optimistic = {
      optimistic: true,
      pending: true,
      fromMe: true,
      matchId: Number(matchId),
      statutLecture: "ENVOYE",
      contenu: text,
      dateEnvoi: new Date().toISOString(),
      time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    };

    stickToBottomRef.current = true;
    setMessages((prev) => [...prev, optimistic]);
    setDraft("");
    setSending(true);
    setMessageError("");

    sendMessage(matchId, text)
      .then((sent) => {
        setMessages((prev) =>
          prev.map((m) =>
            m === optimistic
              ? {
                  ...sent,
                  fromMe: true,
                  time: formatTime(sent.dateEnvoi),
                  pending: false,
                  statutLecture: m.statutLecture === "LU" ? "LU" : sent.statutLecture,
                }
              : m
          )
        );
      })
      .catch((err) => {
        setMessages((prev) =>
          prev.map((m) => (m === optimistic ? { ...m, pending: false, failed: true } : m))
        );
        setMessageError(err.message || "Impossible d'envoyer le message. Vérifiez votre connexion puis réessayez.");
      })
      .finally(() => setSending(false));
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || mediaUploading) return;
    if (file.size > MAX_CHAT_MEDIA_BYTES) {
      setMessageError("Le fichier dépasse la taille maximale autorisée de 50 Mo.");
      return;
    }

    setMediaUploading(true);
    setMessageError("");
    try {
      const sent = await sendChatMedia(matchId, file);
      stickToBottomRef.current = true;
      setMessages((prev) => [...prev, { ...sent, time: formatTime(sent.dateEnvoi) }]);
    } catch (err) {
      setMessageError(err.message || "Échec de l’envoi du fichier. Vérifiez le fichier et réessayez.");
    } finally {
      setMediaUploading(false);
    }
  };

  const addEmoji = (emoji) => {
    const input = draftInputRef.current;
    const start = input?.selectionStart ?? draft.length;
    const end = input?.selectionEnd ?? draft.length;
    const nextDraft = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`;
    handleDraftChange(nextDraft);
    setRecentEmojis((recent) => [emoji, ...recent.filter((item) => item !== emoji)].slice(0, 28));
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const searchQuery = emojiSearch.trim().toLocaleLowerCase("fr");
  const searchableEmojis = EMOJI_CATEGORIES.slice(1).flatMap((category) =>
    category.emojis.map((emoji) => ({ emoji, category: category.name }))
  );
  const filteredEmojis = searchQuery
    ? searchableEmojis
      .filter(({ emoji, category }) =>
        `${emoji} ${category} ${EMOJI_SEARCH_TERMS[emoji] || ""}`
          .toLocaleLowerCase("fr")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .includes(searchQuery.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
      )
      .map(({ emoji }) => emoji)
      .filter((emoji, index, all) => all.indexOf(emoji) === index)
    : emojiCategory === 0
      ? recentEmojis
      : EMOJI_CATEGORIES[emojiCategory].emojis;

  const handleDraftChange = (value) => {
    setDraft(value);
    if (value) {
      sendTyping(matchId, true);
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => sendTyping(matchId, false), 2500);
    }
  };

  const handleRetry = (failedMessage) => {
    setMessages((prev) => prev.filter((m) => m !== failedMessage));
    setDraft(failedMessage.contenu);
  };

  const isMine = (msg) => msg.fromMe ?? (me ? msg.expediteurId === me.legacyId : false);

  const goBack = () => {
    const returnTo = location.state?.from;
    if (typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
      navigate(returnTo);
    } else if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate("/app/messages");
    }
  };

  const avatarNode = (size = "h-9 w-9") => (
    <div className={`${size} flex-shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-brand-100 to-accent-100 text-xs font-bold text-brand-700`}>
      {contact.photo ? (
        <img src={contact.photo} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center">{contact.name.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );

  return (
    <Layout active="Messages" showSearch={false} contentClassName="p-0 md:p-4 lg:p-6">
      <div className="mx-auto flex h-[calc(100dvh-7.5rem)] w-full max-w-4xl flex-col overflow-hidden border-slate-200/70 bg-white shadow-soft md:h-[calc(100vh-6.5rem)] md:rounded-3xl md:border">
        {/* ---------- EN-TÊTE ---------- */}
        <div className="flex items-center gap-3 border-b border-slate-100 bg-white/95 px-4 py-3">
          <button
            onClick={goBack}
            aria-label="Retour aux messages"
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 md:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          {avatarNode("h-10 w-10")}

          <div className="min-w-0 flex-1">
            {contact.profileId ? (
              <Link
                to={`/app/profil/${contact.profileId}`}
                state={{ from: "/app/messages" }}
                className="block truncate text-sm font-bold text-ink-900 hover:text-brand-700"
              >
                {contact.name}
              </Link>
            ) : (
              <p className="truncate text-sm font-bold text-ink-900">{contact.name}</p>
            )}
            <p className="text-[11px] text-slate-400">
              {peerTyping ? (
                <span className="font-medium text-accent-600">en train d'écrire…</span>
              ) : (
                "Conversation privée"
              )}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={`Signaler ou bloquer ${contact.name}`}
              title="Signaler ou bloquer"
              onClick={() => setSafetyOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-rose-600"
            >
              <Flag className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Ouvrir la bibliothèque de la conversation"
              title="Médias, documents et liens"
              onClick={() => {
                setMediaCategory("MEDIA");
                setMediaPage(0);
                setMediaLibraryOpen(true);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
            >
              <FolderOpen className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Appeler ${contact.name} en audio`}
              title="Appel audio"
              onClick={() => window.dispatchEvent(new CustomEvent("campuslink:start-call", {
                detail: { matchId, contactName: contact.name, contactPhoto: contact.photo, mediaType: "AUDIO" },
              }))}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
            >
              <Phone className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={`Appeler ${contact.name} en vidéo`}
              title="Appel vidéo"
              onClick={() => window.dispatchEvent(new CustomEvent("campuslink:start-call", {
                detail: { matchId, contactName: contact.name, contactPhoto: contact.photo, mediaType: "VIDEO" },
              }))}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
            >
              <Video className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ---------- MESSAGES ---------- */}
        <div ref={messagesScrollRef} className="flex-1 space-y-1 overflow-y-auto bg-gradient-to-b from-slate-50/70 to-white px-3 py-4 md:px-5">
          {isBlocked && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <span className="inline-flex items-center gap-2">
                <Ban className="h-4 w-4" />
                Vous avez bloqué {contact.name}. Il ne peut plus vous contacter.
              </span>
              <button
                type="button"
                onClick={() => setSafetyOpen(true)}
                className="font-bold underline underline-offset-2 hover:text-amber-700"
              >
                Débloquer
              </button>
            </div>
          )}

          {hasMore && messages.length > 0 && (
            <div className="flex justify-center pb-3">
              <button
                type="button"
                onClick={loadOlder}
                disabled={loadingOlder}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-50"
              >
                {loadingOlder ? "Chargement…" : "Charger les messages plus anciens"}
              </button>
            </div>
          )}

          {messageError && (
            <p role="alert" className="mx-auto mb-3 max-w-md rounded-2xl bg-rose-50 px-4 py-2 text-center text-xs text-rose-600">
              {messageError}
            </p>
          )}

          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-brand-50 text-brand-600">
                <MessageCircle className="h-6 w-6" />
              </span>
              <p className="mt-4 text-base font-bold text-ink-900">Dites bonjour à {contact.name}</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                C'est le début de votre conversation. Présentez-vous en une phrase : votre filière,
                votre campus et ce que vous cherchez à préparer.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {QUICK_STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => {
                      handleDraftChange(starter);
                      draftInputRef.current?.focus();
                    }}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => {
            const mine = isMine(msg);
            const previous = messages[i - 1];
            const showDay = !previous || dayLabel(previous.dateEnvoi) !== dayLabel(msg.dateEnvoi);
            const grouped = previous && !showDay && isMine(previous) === mine;

            return (
              <React.Fragment key={msg.id ?? `optimistic-${i}`}>
                {showDay && (
                  <div className="flex items-center gap-3 py-4">
                    <span className="h-px flex-1 bg-slate-200/70" />
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {dayLabel(msg.dateEnvoi)}
                    </span>
                    <span className="h-px flex-1 bg-slate-200/70" />
                  </div>
                )}

                <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"} ${grouped ? "mt-0.5" : "mt-3"}`}>
                  {!mine && (
                    <div className="w-9 flex-shrink-0">
                      {!grouped && avatarNode("h-9 w-9")}
                    </div>
                  )}

                  <div
                    className={`max-w-[78%] px-4 py-2.5 text-sm shadow-sm md:max-w-[70%] ${
                      mine
                        ? "rounded-2xl rounded-br-md bg-gradient-to-br from-brand-600 to-accent-600 text-white"
                        : "rounded-2xl rounded-bl-md bg-white text-slate-700 ring-1 ring-slate-200/70"
                    }`}
                  >
                    {msg.media && (
                      <ChatMediaPreview
                        matchId={matchId}
                        media={{ ...msg.media, messageId: msg.id }}
                        compact
                      />
                    )}
                    {renderMessageText(msg.contenu)}
                    <div
                      className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                        mine ? "text-white/70" : "text-slate-400"
                      }`}
                    >
                      {msg.pending && <LoaderCircle className="h-3 w-3 animate-spin" />}
                      {msg.failed && (
                        <button
                          type="button"
                          onClick={() => handleRetry(msg)}
                          className="font-semibold text-amber-200 underline hover:text-white"
                        >
                          Échec — renvoyer
                        </button>
                      )}
                      {isMine(msg) && msg.statutLecture === "LU" && (
                        <span className="inline-flex items-center gap-1">
                          <CheckCheck className="h-3 w-3" />
                          Lu
                        </span>
                      )}
                      <span>{msg.time}</span>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}

          {peerTyping && (
            <div className="mt-3 flex items-end gap-2">
              {avatarNode("h-9 w-9")}
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 ring-1 ring-slate-200/70">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
                    style={{ animationDelay: `${dot * 120}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ---------- COMPOSEUR ---------- */}
        {isBlocked ? (
          <div className="border-t border-slate-100 bg-white p-5 text-center">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600">
              <Ban className="h-4 w-4" />
              Vous avez bloqué {contact.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Débloquez ce membre pour reprendre la conversation.
            </p>
            <button type="button" onClick={() => setSafetyOpen(true)} className="cl-btn-ghost mt-3">
              Débloquer
            </button>
          </div>
        ) : (
        <form onSubmit={handleSend} className="border-t border-slate-100 bg-white p-3">
          <div className="flex items-end gap-1.5 rounded-3xl bg-slate-100/70 p-1.5 ring-1 ring-inset ring-slate-200/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-200">
            <input
              ref={uploadInputRef}
              type="file"
              accept={CHAT_MEDIA_ACCEPT}
              onChange={handleUpload}
              className="hidden"
              aria-label="Choisir une photo, vidéo ou un document"
            />
            <button
              type="button"
              aria-label="Joindre un fichier"
              title="Photo, vidéo, PDF, DOC ou DOCX (50 Mo maximum)"
              disabled={mediaUploading || sending}
              onClick={() => uploadInputRef.current?.click()}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-white disabled:opacity-50"
            >
              {mediaUploading
                ? <LoaderCircle className="h-5 w-5 animate-spin text-brand-600" />
                : <Paperclip className="h-5 w-5" />}
            </button>

            <div className="relative flex-shrink-0">
              <button
                type="button"
                aria-label="Ajouter un emoji"
                aria-expanded={emojiPickerOpen}
                aria-controls="chat-emoji-picker"
                onClick={() => setEmojiPickerOpen((open) => !open)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-white"
              >
                <Smile className="h-5 w-5" />
              </button>

              {emojiPickerOpen && (
                <div
                  id="chat-emoji-picker"
                  role="group"
                  aria-label="Sélecteur d’emojis"
                  className="absolute bottom-14 left-0 z-20 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 text-slate-700 shadow-lift"
                >
                  <label className="mb-3 flex h-10 items-center gap-2 rounded-full bg-slate-100 px-3 text-slate-500">
                    <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <input
                      type="search"
                      value={emojiSearch}
                      onChange={(event) => setEmojiSearch(event.target.value)}
                      placeholder="Rechercher un emoji"
                      aria-label="Rechercher un emoji"
                      className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                    />
                  </label>
                  <div
                    role="tabpanel"
                    aria-label={emojiSearch ? "Résultats de recherche" : EMOJI_CATEGORIES[emojiCategory].name}
                    className="grid max-h-52 grid-cols-7 gap-1 overflow-y-auto py-1"
                  >
                    {filteredEmojis.map((emoji, index) => (
                      <button
                        key={`${emoji}-${index}`}
                        type="button"
                        aria-label={`Ajouter l’emoji ${emoji}`}
                        onClick={() => addEmoji(emoji)}
                        className="flex h-10 items-center justify-center rounded-xl text-2xl leading-none transition hover:bg-slate-100"
                      >
                        {emoji}
                      </button>
                    ))}
                    {filteredEmojis.length === 0 && (
                      <p className="col-span-7 py-6 text-center text-sm text-slate-400">Aucun emoji trouvé.</p>
                    )}
                  </div>
                  <div
                    role="tablist"
                    aria-label="Catégories d’emojis"
                    className="mt-2 flex items-center justify-between gap-1 overflow-x-auto border-t border-slate-100 pt-2"
                  >
                    {EMOJI_CATEGORIES.map((category, index) => (
                      <button
                        key={category.name}
                        type="button"
                        role="tab"
                        aria-label={category.name}
                        title={category.name}
                        aria-selected={emojiCategory === index}
                        onClick={() => {
                          setEmojiCategory(index);
                          setEmojiSearch("");
                        }}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                          emojiCategory === index && !emojiSearch
                            ? "bg-brand-600 text-white"
                            : "text-slate-400 hover:bg-slate-100"
                        }`}
                      >
                        <category.icon className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <input
              type="text"
              ref={draftInputRef}
              value={draft}
              maxLength={2000}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder={`Écrire à ${contact.name.split(" ")[0]}…`}
              aria-label="Écrire un message"
              className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />

            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-glow transition hover:from-brand-700 hover:to-accent-600 disabled:opacity-40"
              aria-label="Envoyer le message"
            >
              {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1.5 hidden px-2 text-[11px] text-slate-400 md:block">
            Entrée pour envoyer · un email prévient votre contact s'il est hors ligne.
          </p>
        </form>
        )}
      </div>

      {/* ---------- BIBLIOTHÈQUE ---------- */}
      {mediaLibraryOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-ink-950/50 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMediaLibraryOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-media-library-title"
            className="flex max-h-[min(80vh,700px)] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-lift"
          >
            <header className="flex items-center justify-between border-b border-slate-100 p-4">
              <div>
                <h2 id="chat-media-library-title" className="text-base font-bold text-ink-900">
                  Bibliothèque de la conversation
                </h2>
                <p className="text-xs text-slate-500">{contact.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setMediaLibraryOpen(false)}
                aria-label="Fermer la bibliothèque"
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="flex gap-1 border-b border-slate-100 px-3">
              {[
                ["MEDIA", "Médias"],
                ["DOCUMENTS", "Documents"],
                ["LINKS", "Liens"],
              ].map(([category, label]) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => { setMediaCategory(category); setMediaPage(0); }}
                  className={`border-b-2 px-3 py-3 text-sm transition ${
                    mediaCategory === category
                      ? "border-brand-600 font-semibold text-brand-700"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {mediaLibraryLoading && <p className="py-8 text-center text-sm text-slate-500">Chargement…</p>}
              {mediaLibraryError && (
                <p role="alert" className="py-8 text-center text-sm text-rose-600">{mediaLibraryError}</p>
              )}
              {!mediaLibraryLoading && !mediaLibraryError && mediaLibrary?.content?.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-500">Aucun élément dans cette catégorie.</p>
              )}
              {!mediaLibraryLoading && !mediaLibraryError && mediaLibrary?.content?.map((item) => (
                <article key={item.messageId} className="mb-3 rounded-2xl border border-slate-100 p-3">
                  {item.category === "LINKS" ? (
                    <div className="space-y-2">
                      {item.links?.map((link) => (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block break-all text-sm text-brand-700 underline"
                        >
                          <ExternalLink className="mr-1 inline h-3.5 w-3.5" />
                          {link}
                        </a>
                      ))}
                      <p className="text-xs text-slate-400">
                        {item.senderId === me?.legacyId ? "Vous" : contact.name} · {formatTime(item.dateEnvoi)}
                      </p>
                    </div>
                  ) : (
                    <>
                      <ChatMediaPreview matchId={matchId} media={{ ...item, messageId: item.messageId }} />
                      <p className="mt-2 text-xs text-slate-400">
                        {item.senderId === me?.legacyId ? "Vous" : contact.name} · {formatTime(item.dateEnvoi)}
                      </p>
                    </>
                  )}
                </article>
              ))}
            </div>
            <footer className="flex items-center justify-between border-t border-slate-100 p-3">
              <span className="text-xs text-slate-500">
                {mediaLibrary?.totalElements ?? 0} élément{mediaLibrary?.totalElements === 1 ? "" : "s"}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!mediaLibrary || mediaPage <= 0 || mediaLibraryLoading}
                  onClick={() => setMediaPage((page) => Math.max(0, page - 1))}
                  aria-label="Page précédente"
                  className="rounded-xl p-2 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={!mediaLibrary || mediaPage + 1 >= mediaLibrary.totalPages || mediaLibraryLoading}
                  onClick={() => setMediaPage((page) => page + 1)}
                  aria-label="Page suivante"
                  className="rounded-xl p-2 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}

      <ReportBlockDialog
        open={safetyOpen}
        target={{ legacyId: contact.legacyId, name: contact.name, matchId }}
        blocked={isBlocked}
        onClose={() => setSafetyOpen(false)}
        onBlocked={() => reloadBlocked()}
        onUnblocked={() => reloadBlocked()}
      />
    </Layout>
  );
}
