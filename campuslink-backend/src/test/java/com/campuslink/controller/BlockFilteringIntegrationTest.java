package com.campuslink.controller;

import com.campuslink.entity.Profile;
import com.campuslink.entity.User;
import com.campuslink.repository.UserRepository;
import com.campuslink.security.JwtService;
import com.campuslink.security.UserPrincipal;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Vérifie le filtrage des blocages de bout en bout contre la base H2 réelle :
 * chaîne de sécurité et JWT actifs, vraies implémentations de
 * {@code UserBlockQueryPort}, de la specification et de la recherche — aucun mock.
 *
 * <p>{@code User.legacyId} est généré par la base ({@code insertable = false}) :
 * ce test renseigne donc la colonne {@code legacy_id} en SQL, comme la base le
 * fait en production, avant d'insérer de vrais blocages. Le chemin exerce ainsi
 * réellement {@code UserBlockRepository.findAllByBloqueurIdOrBloqueId} et
 * {@code UserRepository.findIdsByLegacyIdIn}, que les tests à mocks ne couvrent pas.</p>
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class BlockFilteringIntegrationTest {

    private static final long AWA_LEGACY_ID = 9_001L;
    private static final long MOUSSA_LEGACY_ID = 9_002L;
    private static final long FATOU_LEGACY_ID = 9_003L;
    private static final long KOFFI_LEGACY_ID = 9_004L;

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private EntityManager entityManager;

    @Test
    void searchAndPublicProfile_shouldHideBlockedMembers_inBothDirections() throws Exception {
        User awa = persistUserWithProfile("blocage-awa@campuslink.io", "Awa");
        User moussa = persistUserWithProfile("blocage-moussa@campuslink.io", "Moussa");
        User fatou = persistUserWithProfile("blocage-fatou@campuslink.io", "Fatou");
        User koffi = persistUserWithProfile("blocage-koffi@campuslink.io", "Koffi");
        UUID awaProfileId = awa.getProfile().getId();
        UUID moussaProfileId = moussa.getProfile().getId();
        UUID koffiProfileId = koffi.getProfile().getId();
        String awaToken = tokenFor(awa);
        String moussaToken = tokenFor(moussa);

        entityManager.flush();
        setLegacyId(awa, AWA_LEGACY_ID);
        setLegacyId(moussa, MOUSSA_LEGACY_ID);
        setLegacyId(fatou, FATOU_LEGACY_ID);
        setLegacyId(koffi, KOFFI_LEGACY_ID);
        // Le port relit les utilisateurs depuis la base : sans ce clear, il
        // lirait l'entité en cache, dont legacyId vaut encore null.
        entityManager.clear();

        // Awa a bloqué Moussa ; Fatou a bloqué Awa (blocage subi).
        insererBlocage(AWA_LEGACY_ID, MOUSSA_LEGACY_ID);
        insererBlocage(FATOU_LEGACY_ID, AWA_LEGACY_ID);

        // Découverte d'Awa : sans Moussa (bloqué), sans Fatou (qui l'a bloquée), sans elle-même.
        mockMvc.perform(get("/profiles/search").header("Authorization", "Bearer " + awaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[*].firstName", hasItem("Koffi")))
                .andExpect(jsonPath("$.data.content[*].firstName", not(hasItem("Moussa"))))
                .andExpect(jsonPath("$.data.content[*].firstName", not(hasItem("Fatou"))))
                .andExpect(jsonPath("$.data.content[*].firstName", not(hasItem("Awa"))));

        // Profil bloqué : 404, indiscernable d'un profil inexistant.
        mockMvc.perform(get("/profiles/{profileId}/public", moussaProfileId)
                        .header("Authorization", "Bearer " + awaToken))
                .andExpect(status().isNotFound());

        // Le blocage joue dans les deux sens : le membre bloqué ne voit pas non plus Awa.
        mockMvc.perform(get("/profiles/{profileId}/public", awaProfileId)
                        .header("Authorization", "Bearer " + moussaToken))
                .andExpect(status().isNotFound());

        // Contrôle : un membre non bloqué reste visible et consultable.
        mockMvc.perform(get("/profiles/{profileId}/public", koffiProfileId)
                        .header("Authorization", "Bearer " + awaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.firstName").value("Koffi"));
    }

    private User persistUserWithProfile(String email, String firstName) {
        User user = User.builder().email(email).password("hashed-password").build();
        Profile profile = Profile.builder().firstName(firstName).lastName("Filtrage").build();
        user.setProfile(profile);
        return userRepository.save(user);
    }

    private String tokenFor(User user) {
        return jwtService.generateAccessToken(new UserPrincipal(user));
    }

    private void setLegacyId(User user, long legacyId) {
        jdbcTemplate.update("update users set legacy_id = ? where id = cast(? as uuid)",
                legacyId, user.getId().toString());
    }

    private void insererBlocage(long bloqueurId, long bloqueId) {
        jdbcTemplate.update(
                "insert into user_blocks (bloqueur_id, bloque_id, date_blocage) values (?, ?, current_timestamp)",
                bloqueurId, bloqueId);
    }

}
