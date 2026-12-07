package com.campuslink.service.impl;

import com.campuslink.entity.Profile;
import com.campuslink.entity.User;
import com.campuslink.realtime.presence.PresenceService;
import com.campuslink.repository.ProfileRepository;
import com.campuslink.repository.UserRepository;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.Properties;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationEmailServiceImplTest {

    private static final Long DESTINATAIRE = 8L;

    @Mock
    private JavaMailSender mailSender;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ProfileRepository profileRepository;
    @Mock
    private PresenceService presenceService;

    @InjectMocks
    private NotificationEmailServiceImpl service;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(service, "fromAddress", "no-reply@campuslink.test");
        ReflectionTestUtils.setField(service, "frontendUrl", "https://campuslink-olive.vercel.app");
        ReflectionTestUtils.setField(service, "emailEnabled", true);
        ReflectionTestUtils.setField(service, "cooldownMinutes", 10L);
        ReflectionTestUtils.setField(service, "logOnly", false);
        lenient().when(mailSender.createMimeMessage())
                .thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        lenient().when(userRepository.findByLegacyId(DESTINATAIRE)).thenReturn(Optional.of(utilisateur()));
        lenient().when(profileRepository.findByUser_LegacyId(DESTINATAIRE)).thenReturn(Optional.of(profil(true, true)));
    }

    @Test
    void abonnement_envoieUnEmailQuadDestinataireHorsLigne() {
        when(presenceService.estEnLigne(DESTINATAIRE)).thenReturn(false);

        service.envoyerAlerteAbonnement(DESTINATAIRE, "Amina Dao", UUID.randomUUID());

        verify(mailSender).send(any(MimeMessage.class));
    }

    @Test
    void abonnement_neEnvoieRienSiLeMembreEstConnecte() {
        when(presenceService.estEnLigne(DESTINATAIRE)).thenReturn(true);

        service.envoyerAlerteAbonnement(DESTINATAIRE, "Amina Dao", UUID.randomUUID());

        verifyNoInteractions(mailSender);
    }

    @Test
    void message_respecteLeDelaiAntiSpamEntreDeuxEnvois() {
        when(presenceService.estEnLigne(DESTINATAIRE)).thenReturn(false);

        service.envoyerAlerteMessage(DESTINATAIRE, "Amina Dao", "Bonjour !", 42L);
        service.envoyerAlerteMessage(DESTINATAIRE, "Amina Dao", "Tu es dispo ?", 42L);

        verify(mailSender, times(1)).send(any(MimeMessage.class));
    }

    @Test
    void message_neEnvoieRienSiLaCategorieMessagesEstDesactivee() {
        when(presenceService.estEnLigne(DESTINATAIRE)).thenReturn(false);
        when(profileRepository.findByUser_LegacyId(DESTINATAIRE))
                .thenReturn(Optional.of(profil(true, false)));

        service.envoyerAlerteMessage(DESTINATAIRE, "Amina Dao", "Bonjour !", 42L);

        verifyNoInteractions(mailSender);
    }

    @Test
    void neEnvoieRienSiLeCompteNAPasDAdresseEmail() {
        when(presenceService.estEnLigne(DESTINATAIRE)).thenReturn(false);
        when(userRepository.findByLegacyId(DESTINATAIRE))
                .thenReturn(Optional.of(User.builder().email("  ").build()));

        service.envoyerAlerteAbonnement(DESTINATAIRE, "Amina Dao", UUID.randomUUID());

        verifyNoInteractions(mailSender);
    }

    private User utilisateur() {
        return User.builder().email("awa@campus.test").emailVerified(true).build();
    }

    private Profile profil(boolean abonnements, boolean messages) {
        return Profile.builder()
                .firstName("Awa")
                .lastName("Kone")
                .notificationLikes(abonnements)
                .notificationMessages(messages)
                .build();
    }
}
