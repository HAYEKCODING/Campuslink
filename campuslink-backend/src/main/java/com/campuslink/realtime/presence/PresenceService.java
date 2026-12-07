package com.campuslink.realtime.presence;

/**
 * Indique si un utilisateur dispose d'au moins une session temps réel
 * (WebSocket / STOMP) actuellement ouverte.
 *
 * <p>Utilisé pour décider si une alerte doit partir par email : un membre
 * connecté à l'application reçoit déjà la notification dans l'interface, un
 * membre hors ligne doit être prévenu par email.</p>
 */
public interface PresenceService {

    /**
     * @param legacyId identifiant module temps réel de l'utilisateur
     * @return {@code true} si une session STOMP est ouverte pour cet utilisateur
     */
    boolean estEnLigne(Long legacyId);
}
