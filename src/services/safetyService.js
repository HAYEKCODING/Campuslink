import { api } from "../lib/api";

/**
 * Signalement et blocage d'un membre.
 *
 * `cibleId` est toujours le `legacyId` du profil (identifiant du module
 * temps réel), jamais l'UUID public.
 */

export function reportUser({ cibleId, matchId = null, motif, description = "" }) {
  return api.post("/reports", {
    cibleId,
    matchId,
    motif,
    description: description.trim() || null,
  });
}

export function blockUser(cibleId) {
  return api.post("/blocks", { cibleId });
}

export function unblockUser(cibleId) {
  return api.delete(`/blocks/${cibleId}`);
}

export function getBlockedUsers() {
  return api.get("/blocks").then((blocks) => blocks ?? []);
}
