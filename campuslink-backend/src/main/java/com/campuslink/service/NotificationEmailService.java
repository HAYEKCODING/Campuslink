package com.campuslink.service;

/**
 * Emails d'activité envoyés aux membres <strong>hors ligne</strong>
 * (nouvel abonnement, nouveau message).
 *
 * <p>Distinct de {@link EmailService} (OTP, réinitialisation de mot de passe) :
 * ces alertes ne doivent jamais faire échouer l'action métier, elles sont donc
 * envoyées en arrière-plan et silencieusement journalisées en cas d'erreur.</p>
 */
public interface NotificationEmailService {

    /**
     * Préviendra par email le propriétaire d'un profil qu'un membre vient de
     * s'y abonner — uniquement s'il est hors ligne et si ses alertes
     * « Abonnements » sont actives.
     *
     * @param destinataireId identifiant temps réel du propriétaire du profil
     * @param nomEmetteur    nom affichable de l'abonné
     * @param profilEmetteurId UUID public du profil de l'abonné (lien profond)
     */
    void envoyerAlerteAbonnement(Long destinataireId, String nomEmetteur, java.util.UUID profilEmetteurId);

    /**
     * Préviendra par email le destinataire d'un message s'il est hors ligne
     * (une alerte maximum toutes les {@code cooldown-minutes} pour un même
     * destinataire, afin que la conversation en rafale ne génère pas un email
     * par bulle).
     *
     * @param destinataireId identifiant temps réel du destinataire
     * @param nomExpediteur  nom affichable de l'expéditeur
     * @param apercu         début du message (ou description de la pièce jointe)
     * @param matchId        identifiant de la conversation (lien profond)
     */
    void envoyerAlerteMessage(Long destinataireId, String nomExpediteur, String apercu, Long matchId);
}
