package com.campuslink.util;

/**
 * Construit le contenu HTML des emails d'activité (nouvel abonnement, nouveau
 * message) envoyés aux membres hors ligne.
 *
 * <p>Même approche que {@link OtpEmailTemplateBuilder} : assemblage de chaînes
 * plutôt que moteur de templating, pour rester sans dépendance supplémentaire.
 * Le rendu reste compatible avec les clients mail (tables, styles inline,
 * largeur fixe 520 px).</p>
 */
public final class ActivityEmailTemplateBuilder {

    private static final String BRAND_BLUE = "#2563eb";
    private static final String BRAND_CYAN = "#0891b2";
    private static final String INK = "#0f172a";
    private static final String MUTED = "#64748b";
    private static final String BORDER = "#e2e8f0";
    private static final String SURFACE = "#f8fafc";

    private ActivityEmailTemplateBuilder() {
        // Classe utilitaire : instanciation interdite
    }

    public static String subjectForSubscription(String emetteurNom) {
        return nomAffiche(emetteurNom) + " s'est abonné à votre profil — CampusLink";
    }

    public static String subjectForMessage(String emetteurNom) {
        return "Nouveau message de " + nomAffiche(emetteurNom) + " — CampusLink";
    }

    /**
     * @param destinataireNom prénom du destinataire (ou son email si inconnu)
     * @param titre           titre principal de l'email
     * @param intro           phrase d'introduction
     * @param apercu          extrait du message (peut être {@code null} pour un abonnement)
     * @param ctaLabel        libellé du bouton d'action
     * @param ctaUrl          URL absolue vers l'application
     */
    public static String buildHtml(String destinataireNom,
                                   String titre,
                                   String intro,
                                   String apercu,
                                   String ctaLabel,
                                   String ctaUrl) {
        String blocApercu = apercu == null || apercu.isBlank() ? "" : """
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:0 0 26px;">
                    <tr>
                        <td style="background-color:%s;border-left:3px solid %s;border-radius:6px;padding:14px 18px;">
                            <p style="margin:0;font-size:15px;line-height:1.55;color:%s;">%s</p>
                        </td>
                    </tr>
                </table>
                """.formatted(SURFACE, BRAND_CYAN, INK, escape(apercu));

        return """
                <!DOCTYPE html>
                <html lang="fr">
                <head>
                    <meta charset="UTF-8"/>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
                    <title>%s</title>
                </head>
                <body style="margin:0;padding:0;background-color:#eef2f7;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#eef2f7;padding:36px 16px;">
                        <tr>
                            <td align="center">
                                <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="width:100%%;max-width:520px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid %s;">
                                    <tr>
                                        <td style="background-color:%s;background-image:linear-gradient(120deg,%s 0%%,%s 100%%);padding:26px 32px;">
                                            <span style="color:#ffffff;font-size:19px;font-weight:bold;letter-spacing:-0.2px;">CampusLink</span>
                                            <span style="display:block;color:rgba(255,255,255,0.82);font-size:11px;letter-spacing:1.6px;text-transform:uppercase;margin-top:4px;">Le réseau des étudiants</span>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:34px 32px 8px;">
                                            <p style="margin:0 0 10px;font-size:13px;color:%s;">Bonjour %s,</p>
                                            <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:%s;">%s</h1>
                                            <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:%s;">%s</p>
                                            %s
                                            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 30px;">
                                                <tr>
                                                    <td style="border-radius:10px;background-color:%s;">
                                                        <a href="%s" style="display:inline-block;padding:14px 26px;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:10px;">%s</a>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding:20px 32px 28px;border-top:1px solid %s;">
                                            <p style="margin:0 0 6px;font-size:12px;line-height:1.6;color:%s;">
                                                Vous recevez cet email parce que vous êtes membre de CampusLink et que vous étiez hors ligne au moment de cette activité.
                                            </p>
                                            <p style="margin:0;font-size:12px;line-height:1.6;color:%s;">
                                                Pour ne plus recevoir ces alertes, désactivez la catégorie correspondante dans Paramètres → Notifications.
                                            </p>
                                        </td>
                                    </tr>
                                </table>
                                <p style="margin:18px 0 0;font-size:11px;color:#94a3b8;">© CampusLink</p>
                            </td>
                        </tr>
                    </table>
                </body>
                </html>
                """.formatted(
                escape(titre), BORDER, BRAND_BLUE, BRAND_BLUE, BRAND_CYAN,
                MUTED, escape(destinataireNom), INK, escape(titre), MUTED, escape(intro),
                blocApercu, BRAND_BLUE, escape(ctaUrl), escape(ctaLabel), BORDER, MUTED, MUTED);
    }

    private static String nomAffiche(String nom) {
        return nom == null || nom.isBlank() ? "Un membre" : nom.trim();
    }

    /** Échappement HTML minimal : les noms et messages viennent des utilisateurs. */
    private static String escape(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
