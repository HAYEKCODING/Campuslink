package com.campuslink.service.impl;

import com.campuslink.entity.Profile;
import com.campuslink.entity.User;
import com.campuslink.enums.OtpType;
import com.campuslink.exception.EmailDeliveryException;
import com.campuslink.service.EmailService;
import com.campuslink.util.EmailMasker;
import com.campuslink.util.OtpEmailTemplateBuilder;
import com.campuslink.util.PasswordResetEmailTemplateBuilder;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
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

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Implémentation de {@link EmailService} avec deux transports possibles :
 *
 * <ol>
 *   <li><strong>API HTTPS Brevo</strong> ({@code application.mail.brevo-api-key}) —
 *   utilisé en priorité dès que la clé est fournie. Indispensable sur les
 *   hébergeurs qui bloquent le SMTP sortant : les web services Render Free
 *   refusent les ports 25, 465 et 587 depuis septembre 2025, ce qui faisait
 *   échouer tous les envois (OTP, réinitialisation) en 503. Le port 443, lui,
 *   reste ouvert.</li>
 *   <li><strong>SMTP classique</strong> ({@link JavaMailSender}) — repli pour le
 *   développement local et les hébergements où le SMTP sortant est autorisé.</li>
 * </ol>
 *
 * <p>Toute erreur d'envoi (SMTP injoignable, timeout, identifiants invalides,
 * réponse HTTP en erreur) est traduite en {@link EmailDeliveryException} — une
 * exception explicite plutôt qu'un échec silencieux, pour que l'appelant puisse
 * décider comment réagir (voir {@code AuthServiceImpl.register}, qui journalise
 * sans faire échouer l'inscription).</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private static final URI BREVO_ENDPOINT = URI.create("https://api.brevo.com/v3/smtp/email");
    private static final Duration BREVO_CONNECT_TIMEOUT = Duration.ofSeconds(10);
    private static final Duration BREVO_REQUEST_TIMEOUT = Duration.ofSeconds(20);

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(BREVO_CONNECT_TIMEOUT)
            .build();

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    /**
     * Adresse expéditrice. En Brevo, elle doit être une adresse d'expéditeur
     * validée dans le compte (Senders), sinon l'API répond 400.
     */
    @Value("${application.mail.from:}")
    private String fromAddress;

    @Value("${application.mail.from-name:CampusLink}")
    private String fromName;

    /**
     * Clé d'API Brevo. Vide = pas d'API HTTPS, on retombe sur le SMTP.
     */
    @Value("${application.mail.brevo-api-key:}")
    private String brevoApiKey;

    /**
     * Mode « log-only » ({@code application.mail.log-only}) : aucun envoi réel,
     * le destinataire et le sujet sont journalisés et la méthode sort normalement.
     * Activé uniquement dans le profil dev (aucun serveur SMTP en local) où il
     * débloquait /otp/send et /auth/forgot-password en 503 ; forcé à false en prod
     * (application-prod.yml) pour ne jamais couper silencieusement l'OTP ni la
     * réinitialisation de mot de passe.
     */
    @Value("${application.mail.log-only:false}")
    private boolean logOnly;

    @Override
    @Async("mailTaskExecutor")
    public void sendOtpCode(String email, String recipientName, String code, OtpType type, int expirationMinutes) {
        String subject = OtpEmailTemplateBuilder.subjectFor(type);
        String htmlBody = OtpEmailTemplateBuilder.buildHtml(recipientName, code, type, expirationMinutes);

        send(email, subject, htmlBody, "OTP (" + type + ")");
    }

    @Override
    public void sendPasswordResetEmail(User user, String resetLink, int expirationMinutes) {
        String recipientName = resolveRecipientName(user);
        String subject = PasswordResetEmailTemplateBuilder.subject();
        String htmlBody = PasswordResetEmailTemplateBuilder.buildHtml(recipientName, resetLink, expirationMinutes);

        send(user.getEmail(), subject, htmlBody, "réinitialisation de mot de passe");
    }

    /**
     * Point d'envoi unique : choisit le transport, puis traduit tout échec en
     * {@link EmailDeliveryException}.
     */
    private void send(String toAddress, String subject, String htmlBody, String logLabel) {
        if (logOnly) {
            log.warn("[MAIL:LOG-ONLY] Email {} NON envoyé à {} — sujet : {} (mode application.mail.log-only)",
                    logLabel, EmailMasker.mask(toAddress), subject);
            log.debug("[MAIL:LOG-ONLY] corps HTML : {}", htmlBody);
            return;
        }

        if (StringUtils.hasText(brevoApiKey)) {
            sendViaBrevoApi(toAddress, subject, htmlBody, logLabel);
        } else {
            sendViaSmtp(toAddress, subject, htmlBody, logLabel);
        }
    }

    /**
     * Envoi par l'API HTTPS Brevo (port 443) — la seule voie possible sur un
     * hébergement qui bloque le SMTP sortant.
     */
    private void sendViaBrevoApi(String toAddress, String subject, String htmlBody, String logLabel) {
        String senderAddress = StringUtils.hasText(fromAddress) ? fromAddress : smtpUsername;
        if (!StringUtils.hasText(senderAddress)) {
            log.error("Aucune adresse expéditrice : renseignez MAIL_FROM (ou MAIL_USERNAME) pour l'envoi Brevo.");
            throw new EmailDeliveryException(
                    "Impossible d'envoyer l'email pour le moment. Veuillez réessayer ultérieurement.");
        }

        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sender", Map.of("email", senderAddress, "name", fromName));
            payload.put("to", List.of(Map.of("email", toAddress)));
            payload.put("subject", subject);
            payload.put("htmlContent", htmlBody);

            HttpRequest request = HttpRequest.newBuilder(BREVO_ENDPOINT)
                    .timeout(BREVO_REQUEST_TIMEOUT)
                    .header("api-key", brevoApiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(
                            JSON.writeValueAsString(payload), StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = HTTP.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() / 100 != 2) {
                log.error("Échec de l'envoi de l'email {} à {} : Brevo HTTP {} — {}",
                        logLabel, EmailMasker.mask(toAddress), response.statusCode(), response.body());
                throw new EmailDeliveryException(
                        "Impossible d'envoyer l'email pour le moment. Veuillez réessayer ultérieurement.");
            }

            log.info("Email {} envoyé à {} (Brevo)", logLabel, EmailMasker.mask(toAddress));

        } catch (EmailDeliveryException ex) {
            throw ex;
        } catch (JsonProcessingException ex) {
            log.error("Payload Brevo non sérialisable pour l'email {} : {}", logLabel, ex.getMessage());
            throw new EmailDeliveryException(
                    "Impossible d'envoyer l'email pour le moment. Veuillez réessayer ultérieurement.", ex);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.error("Envoi Brevo interrompu pour l'email {} : {}", logLabel, ex.getMessage());
            throw new EmailDeliveryException(
                    "Impossible d'envoyer l'email pour le moment. Veuillez réessayer ultérieurement.", ex);
        } catch (IOException ex) {
            log.error("Échec réseau lors de l'envoi de l'email {} à {} : {}",
                    logLabel, EmailMasker.mask(toAddress), ex.getMessage());
            throw new EmailDeliveryException(
                    "Impossible d'envoyer l'email pour le moment. Veuillez réessayer ultérieurement.", ex);
        }
    }

    private void sendViaSmtp(String toAddress, String subject, String htmlBody, String logLabel) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(StringUtils.hasText(fromAddress) ? fromAddress : smtpUsername);
            helper.setTo(toAddress);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);

            mailSender.send(message);
            log.info("Email {} envoyé à {}", logLabel, EmailMasker.mask(toAddress));

        } catch (MessagingException | MailException ex) {
            log.error("Échec de l'envoi de l'email {} à {} : {}. Sur un hébergement qui bloque le SMTP "
                            + "sortant (Render Free : ports 25/465/587), configurez BREVO_API_KEY.",
                    logLabel, EmailMasker.mask(toAddress), ex.getMessage());
            throw new EmailDeliveryException(
                    "Impossible d'envoyer l'email pour le moment. Veuillez réessayer ultérieurement.", ex);
        }
    }

    /**
     * Utilise le prénom du profil s'il est disponible, sinon retombe sur l'email —
     * le profil peut être absent à ce stade (ex. juste après l'inscription, avant
     * que la transaction ne soit pleinement propagée selon l'ordre d'appel).
     */
    private String resolveRecipientName(User user) {
        Profile profile = user.getProfile();
        if (profile != null && StringUtils.hasText(profile.getFirstName())) {
            return profile.getFirstName();
        }
        return user.getEmail();
    }

}
