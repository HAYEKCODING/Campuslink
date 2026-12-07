package com.campuslink.realtime.integration;

import com.campuslink.entity.User;
import com.campuslink.integration.UserBlockQueryPort;
import com.campuslink.realtime.repository.UserBlockRepository;
import com.campuslink.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Implémentation de {@link UserBlockQueryPort} pour le module Profile.
 *
 * <p>Les tables du temps réel référencent les utilisateurs par leur
 * {@code legacyId} ; ce composant fait la traduction UUID ↔ legacyId pour que
 * le Backend Core ne voie que des UUID.</p>
 */
@Component
@RequiredArgsConstructor
public class UserBlockQueryPortImpl implements UserBlockQueryPort {

    private final UserBlockRepository blockRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public Set<UUID> utilisateursBloquesAvec(UUID utilisateurId) {
        Long legacyId = legacyId(utilisateurId);
        if (legacyId == null) {
            return Set.of();
        }

        // Le membre « d'en face » selon le sens du blocage : celui que j'ai
        // bloqué, ou celui qui m'a bloqué.
        Set<Long> partenaires = blockRepository.findAllByBloqueurIdOrBloqueId(legacyId, legacyId).stream()
                .map(block -> legacyId.equals(block.getBloqueurId())
                        ? block.getBloqueId()
                        : block.getBloqueurId())
                .collect(Collectors.toSet());
        if (partenaires.isEmpty()) {
            return Set.of();
        }
        return new HashSet<>(userRepository.findIdsByLegacyIdIn(partenaires));
    }

    private Long legacyId(UUID userId) {
        if (userId == null) {
            return null;
        }
        return userRepository.findById(userId)
                .map(User::getLegacyId)
                .orElse(null);
    }
}
