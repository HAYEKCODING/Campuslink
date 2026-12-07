package com.campuslink.realtime.presence;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Service;

/**
 * Présence calculée depuis {@link SimpUserRegistry} : Spring enregistre un
 * utilisateur dès la trame CONNECT acceptée par
 * {@code StompAuthChannelInterceptor} (Principal = legacyId) et le retire
 * lorsque sa dernière session se ferme.
 *
 * <p>Une session ouverte dans un onglet en arrière-plan reste comptée comme
 * « en ligne » : c'est le comportement attendu, la notification temps réel y
 * est bien reçue.</p>
 */
@Service
@RequiredArgsConstructor
public class SimpUserRegistryPresenceService implements PresenceService {

    private final SimpUserRegistry simpUserRegistry;

    @Override
    public boolean estEnLigne(Long legacyId) {
        if (legacyId == null) {
            return false;
        }
        return simpUserRegistry.getUser(legacyId.toString()) != null;
    }
}
