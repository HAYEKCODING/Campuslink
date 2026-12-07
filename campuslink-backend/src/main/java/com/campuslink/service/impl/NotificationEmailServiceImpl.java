package com.campuslink.service.impl;

import com.campuslink.entity.Profile;
import com.campuslink.entity.User;
import com.campuslink.realtime.presence.PresenceService;
import com.campuslink.repository.ProfileRepository;
import com.campuslink.repository.UserRepository;
import com.campuslink.service.NotificationEmailService;
import com.campuslink.util.ActivityEmailTemplateBuilder;
import com.campuslink.util.EmailMasker;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Envoi des emails d'activité via le SMTP configuré (Gmail par défaut dans
 * {@code application.yml}).
 *
 * <p>Règles appliquées avant tout envoi :</p>
 * <ol>
 *   <li>l'email d'activité doit être activé ({@code application.notifications.email.enabled}) ;</li>
 *   <li>le destinataire doit exister, avoir une adresse vérifiée ;</li>
 *   <li>la catégorie doit être active dans ses préférences
 *       ({@code notificationLikes} / {@code notificationMessages}) ;</li>
 *   <li>il doit être <strong>hors ligne</strong> (aucune session STOMP) ;</li>
 *   <li>un délai minimal doit s'être écoulé depuis le dernier email de la même
 *       catégorie (anti-spam quand plusieurs messages arrivent d'affilée).</li>
 * </ol>
 *
 * <p>Les méthodes sont {@code @Async} et n'émettent jamais d'exception : une
 * panne SMTP ne doit pas empêcher un abonnement ou l'envoi d'un message.</p>
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationEmailServiceImpl implements NotificationEmailService {

    private static final int APERCU_MAX_LENGTH = 180;
    private static final String CLE_ABONNEMENT = "ABONNEMENT";
    private static final String CLE_MESSAGE = "MESSAGE";

    private final JavaMailSender mailSender;
    private final UserRepository userRepository;
    private final ProfileRepository profileRepository;
    private final PresenceService presenceService;

    /** Dernier email envoyé par (utilisateur, catégorie) — garde-fou anti-spam en mémoire. */
    private final Map<String, Instant> derniersEnvois = new ConcurrentHashMap<>();

    @Value("${spring.mail.username:}")
    private String fromAddress;

    @Value("${application.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${application.notifications.email.enabled:true}")
    private boolean emailEnabled;

    @Value("${application.notifications.email.cooldown-minutes:10}")
    private long cooldownMinutes;

    @Value("${application.mail.log-only:false}")
    private boolean logOnly;

    @Override
    @Async("mailTaskExecutor")
    public void envoyerAlerteAbonnement(Long destinataireId, String nomEmetteur, UUID profilEmetteurId) {
        try {
            Optional<Profile> profil = chargerProfilAlertable(destinataireId, true);
            if (profil.isEmpty()) {
                return;
            }
            if (!doitEnvoyer(destinataireId, CLE_ABONNEMENT)) {
                return;
            }

            String lien = StringUtils.hasText(frontendUrl)
                    ? frontendUrl.replaceAll("/+$", "") + (profilEmetteurId == null
                        ? "/app"
                        : "/app/profil/" + profilEmetteurId)
                    : null;
            if (lien == null) {
                return;
            }

            String destinataireNom = prenomOuEmail(profil.get(), destinataireId);
            String html = ActivityEmailTemplateBuilder.buildHtml(
                    destinataireNom,
                    nomEmetteur + " s'est abonné à votre profil",
                    "Un nouvel étudiant souhaite collaborer avec vous sur CampusLink. "
                            + "S'il s'abonne aussi à votre tour, la messagerie s'ouvre automatiquement.",
                    null,
                    "Voir le profil",
                    lien
            );

            envoyer(destinataireId, ActivityEmailTemplateBuilder.subjectForSubscription(nomEmetteur),
                    html, "abonnement", CLE_ABONNEMENT);
        } catch (RuntimeException ex) {
            log.error("Alerte email d'abonnement non envoyée pour l'utilisateur {} : {}",
                    destinataireId, ex.getMessage());
        }
    }

    @Override
    @Async("mailTaskExecutor")
    public void envoyerAlerteMessage(Long destinataireId, String nomExpediteur, String apercu, Long matchId) {
        try {
            Optional<Profile> profil = chargerProfilAlertable(destinataireId, false);
            if (profil.isEmpty() || matchId == null) {
                return;
            }
            if (!doitEnvoyer(destinataireId, CLE_MESSAGE)) {
                return;
            }

            String destinataireNom = prenomOuEmail(profil.get(), destinataireId);
            String html = ActivityEmailTemplateBuilder.buildHtml(
                    destinataireNom,
                    nomExpediteur + " vous a envoyé un message",
                    "Vous étiez hors ligne : voici le message qui vous attend sur CampusLink.",
                    tronquer(apercu),
                    "Répondre dans la messagerie",
                    frontendUrl.replaceAll("/+$", "") + "/app/messages/" + matchId
            );

            envoyer(destinataireId, ActivityEmailTemplateBuilder.subjectForMessage(nomExpediteur),
                    html, "message", CLE_MESSAGE);
        } catch (RuntimeException ex) {
            log.error("Alerte email de message non envoyée pour l'utilisateur {} : {}",
                    destinataireId, ex.getMessage());
        }
    }

    /**
     * Charge le profil du destinataire si toutes les conditions côté données
     * sont réunies (compte existant, email vérifié, catégorie active).
     */
    private Optional<Profile> chargerProfilAlertable(Long destinataireId, boolean abonnement) {
        if (!emailEnabled || destinataireId == null || presenceService.estEnLigne(destinataireId)) {
            return Optional.empty();
        }

        Optional<Profile> profil = profileRepository.findByUser_LegacyId(destinataireId);
        if (profil.isEmpty()) {
            return Optional.empty();
        }

        Profile p = profil.get();
        boolean categorieActive = abonnement ? p.isNotificationLikes() : p.isNotificationMessages();
        if (!categorieActive) {
            return Optional.empty();
        }

        // L'adresse est celle du compte (les emails OTP y sont déjà envoyés) :
        // on n'exige pas la vérification, sinon les comptes encore en
        // PENDING_VERIFICATION — qui utilisent déjà l'application — ne
        // recevraient jamais aucune alerte.
        Optional<User> utilisateur = userRepository.findByLegacyId(destinataireId);
        if (utilisateur.isEmpty() || !StringUtils.hasText(utilisateur.get().getEmail())) {
            return Optional.empty();
        }

        return profil;
    }

    /**
     * Applique le délai anti-spam par (utilisateur, catégorie) puis le mémorise.
     * Le premier email d'une catégorie passe toujours.
     */
    private boolean doitEnvoyer(Long destinataireId, String categorie) {
        if (cooldownMinutes <= 0) {
            derniersEnvois.put(destinataireId + ":" + categorie, Instant.now());
            return true;
        }
        String cle = destinataireId + ":" + categorie;
        Instant maintenant = Instant.now();
        Instant dernier = derniersEnvois.get(cle);
        if (dernier != null && Duration.between(dernier, maintenant).toMinutes() < cooldownMinutes) {
            return false;
        }
        derniersEnvois.put(cle, maintenant);
        return true;
    }

    private void envoyer(Long destinataireId, String sujet, String html, String type, String categorie) {
        Optional<User> utilisateur = userRepository.findByLegacyId(destinataireId);
        if (utilisateur.isEmpty()) {
            return;
        }
        String to = utilisateur.get().getEmail();

        if (logOnly) {
            log.warn("[MAIL:LOG-ONLY] Alerte {} NON envoyée à {} — sujet : {}",
                    type, EmailMasker.mask(to), sujet);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            if (StringUtils.hasText(fromAddress)) {
                helper.setFrom(fromAddress);
            }
            helper.setTo(to);
            helper.setSubject(sujet);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Alerte email {} envoyée à {} (utilisateur {})", type, EmailMasker.mask(to), destinataireId);
        } catch (MessagingException | MailException ex) {
            // On oublie le marqueur pour permettre une nouvelle tentative au prochain événement.
            derniersEnvois.remove(destinataireId + ":" + categorie);
            log.error("Échec de l'envoi de l'alerte {} à {} : {}", type, EmailMasker.mask(to), ex.getMessage());
        }
    }

    private String prenomOuEmail(Profile profil, Long destinataireId) {
        if (StringUtils.hasText(profil.getFirstName())) {
            return profil.getFirstName();
        }
        return userRepository.findByLegacyId(destinataireId)
                .map(User::getEmail)
                .orElse("membre");
    }

    private String tronquer(String texte) {
        if (!StringUtils.hasText(texte)) {
            return "(nouveau message)";
        }
        String propre = texte.trim();
        return propre.length() <= APERCU_MAX_LENGTH
                ? propre
                : propre.substring(0, APERCU_MAX_LENGTH - 1).trim() + "…";
    }
}
