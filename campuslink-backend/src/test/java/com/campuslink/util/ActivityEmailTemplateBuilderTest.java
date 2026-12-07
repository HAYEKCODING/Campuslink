package com.campuslink.util;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ActivityEmailTemplateBuilderTest {

    @Test
    void messageSujetContientLeNomDeLExpediteur() {
        assertThat(ActivityEmailTemplateBuilder.subjectForMessage("Amina Dao"))
                .isEqualTo("Nouveau message de Amina Dao — CampusLink");
    }

    @Test
    void abonnementSujetUtiliseUnLibelleParDefautSiNomAbsent() {
        assertThat(ActivityEmailTemplateBuilder.subjectForSubscription("  "))
                .contains("Un membre");
    }

    @Test
    void htmlContientLeBoutonLeLienProfondEtLEchappementDesDonneesUtilisateur() {
        String html = ActivityEmailTemplateBuilder.buildHtml(
                "Awa <script>",
                "Amina vous a écrit",
                "Vous étiez hors ligne.",
                "<b>Salut</b>",
                "Répondre",
                "https://campuslink-olive.vercel.app/app/messages/12"
        );

        assertThat(html).contains("https://campuslink-olive.vercel.app/app/messages/12");
        assertThat(html).contains("Répondre");
        assertThat(html).contains("&lt;b&gt;Salut&lt;/b&gt;");
        assertThat(html).contains("Awa &lt;script&gt;");
        assertThat(html).doesNotContain("<b>Salut</b>");
    }
}
