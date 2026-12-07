package com.campuslink.integration;

import java.util.Set;
import java.util.UUID;

/**
 * Lecture des blocages entre membres, pour la découverte et la consultation de
 * profils.
 *
 * <p>Le module {@code realtime} est propriétaire de la table {@code user_blocks}
 * et implémente ce port (voir {@code UserBlockQueryPortImpl}) : le Backend Core
 * ne dépend ainsi que de cette abstraction, jamais des entités du temps réel.</p>
 */
public interface UserBlockQueryPort {

    /**
     * Identifiants des utilisateurs bloqués avec {@code utilisateurId}, dans un
     * sens ou dans l'autre — un membre qui m'a bloqué ne doit pas non plus
     * apparaître dans ma découverte.
     *
     * @return ensemble vide si aucun blocage (jamais {@code null})
     */
    Set<UUID> utilisateursBloquesAvec(UUID utilisateurId);
}
