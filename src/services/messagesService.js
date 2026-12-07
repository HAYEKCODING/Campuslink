import { api } from "../lib/api";

/**
 * Service messagerie — aligné sur le backend réel (module realtime).
 *
 * Une "conversation" côté API est un match : `GET /matches` liste les matchs
 * actifs avec l'identité de l'autre membre (voir matchesService), et l'historique
 * d'une conversation est `GET /matches/{matchId}/messages` (Page Spring,
 * triée du plus récent au plus ancien).
 *
 * L'envoi se fait via `POST /matches/{matchId}/messages`, équivalent HTTP du
 * point d'entrée temps réel `/app/chat.send`.
 */

export const CHAT_MESSAGES_PAGE_SIZE = 30;

/**
 * Une page d'historique, de la plus récente à la plus ancienne côté API.
 * La page 0 contient les messages les plus récents ; les pages suivantes
 * remontent vers le début de la conversation.
 */
export async function getMessagesPage(matchId, page = 0, size = CHAT_MESSAGES_PAGE_SIZE) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  const data = await api.get(`/matches/${matchId}/messages?${params.toString()}`);
  // L'API renvoie les messages du plus récent au plus ancien : on inverse
  // pour l'affichage chronologique.
  const messages = [...(data?.content ?? [])].reverse();
  const currentPage = data?.number ?? page;
  const totalPages = data?.totalPages ?? (messages.length > 0 ? 1 : 0);
  return {
    messages,
    page: currentPage,
    totalPages,
    hasMore: currentPage + 1 < totalPages,
    totalElements: data?.totalElements ?? messages.length,
  };
}

/** Historique complet borné (compatibilité) — préférer getMessagesPage. */
export async function getMessages(matchId) {
  const result = await getMessagesPage(matchId, 0, 100);
  return result.messages;
}

export function sendMessage(matchId, text) {
  return api.post(`/matches/${matchId}/messages`, { matchId, contenu: text });
}

export function markMessagesRead(matchId) {
  return api.post(`/matches/${matchId}/messages/lu`);
}

export function sendChatMedia(matchId, file) {
  const formData = new FormData();
  formData.append("file", file);
  return api.post(`/matches/${matchId}/media`, formData);
}

export function getChatMediaLibrary(matchId, category, page = 0) {
  const params = new URLSearchParams({ category, page: String(page), size: "50" });
  return api.get(`/matches/${matchId}/media?${params.toString()}`);
}

export function getChatMediaContent(matchId, messageId) {
  return api.get(`/matches/${matchId}/media/${messageId}/content`, { responseType: "blob" });
}
