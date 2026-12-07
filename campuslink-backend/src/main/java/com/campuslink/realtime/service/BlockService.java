package com.campuslink.realtime.service;

import com.campuslink.realtime.dto.response.BlockedUserResponse;

import java.util.List;

public interface BlockService {

    /** Bloque un membre (idempotent : re-bloquer ne crée pas de doublon). */
    BlockedUserResponse bloquer(Long bloqueurId, Long cibleId);

    /** Retire un blocage ; sans effet s'il n'existe pas. */
    void debloquer(Long bloqueurId, Long cibleId);

    /** Membres bloqués par l'utilisateur, du plus récent au plus ancien. */
    List<BlockedUserResponse> lister(Long bloqueurId);

    /** Vrai si {@code bloqueurId} a bloqué {@code cibleId} (un seul sens). */
    boolean estBloque(Long bloqueurId, Long cibleId);

    /** Vrai si un blocage existe dans l'un ou l'autre sens. */
    boolean estBloqueEntre(Long userA, Long userB);

    /**
     * Refuse une interaction (message, abonnement) si l'un des deux membres a
     * bloqué l'autre.
     *
     * @throws com.campuslink.exception.ForbiddenException si l'interaction est interdite
     */
    void verifierInteractionAutorisee(Long userA, Long userB);
}
