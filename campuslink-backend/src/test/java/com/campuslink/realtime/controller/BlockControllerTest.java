package com.campuslink.realtime.controller;

import com.campuslink.realtime.dto.response.BlockedUserResponse;
import com.campuslink.realtime.integration.CurrentUserPort;
import com.campuslink.realtime.service.BlockService;
import com.campuslink.security.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Tests de la couche web du module Blocages, isolés via {@link WebMvcTest}
 * (même approche que {@code ProfileControllerTest} : {@code addFilters = false},
 * l'identité venant de {@link CurrentUserPort} mocké).
 */
@WebMvcTest(controllers = BlockController.class)
@AutoConfigureMockMvc(addFilters = false)
class BlockControllerTest {

    private static final Long USER_ID = 1L;
    private static final Long CIBLE_ID = 2L;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private BlockService blockService;

    @MockBean
    private CurrentUserPort currentUserPort;

    /**
     * Fournis pour satisfaire les dépendances incluses automatiquement par la
     * tranche {@code @WebMvcTest} (filtres de sécurité), même si ceux-ci ne
     * s'exécutent pas ici.
     */
    @MockBean
    private JwtService jwtService;

    @MockBean
    private UserDetailsService userDetailsService;

    @Test
    void bloquer_shouldReturn201_forCurrentUser() throws Exception {
        when(currentUserPort.getCurrentUserId()).thenReturn(USER_ID);
        when(blockService.bloquer(USER_ID, CIBLE_ID)).thenReturn(BlockedUserResponse.builder()
                .cibleId(CIBLE_ID)
                .profilId(UUID.randomUUID())
                .nom("Awa Kone")
                .dateBlocage(Instant.now())
                .build());

        mockMvc.perform(post("/blocks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("cibleId", CIBLE_ID))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cibleId").value(CIBLE_ID))
                .andExpect(jsonPath("$.nom").value("Awa Kone"));

        verify(blockService).bloquer(USER_ID, CIBLE_ID);
    }

    @Test
    void bloquer_shouldReturn400_whenCibleIdMissing() throws Exception {
        when(currentUserPort.getCurrentUserId()).thenReturn(USER_ID);

        mockMvc.perform(post("/blocks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void lister_shouldReturnBlockedMembers() throws Exception {
        when(currentUserPort.getCurrentUserId()).thenReturn(USER_ID);
        when(blockService.lister(USER_ID)).thenReturn(List.of(
                BlockedUserResponse.builder().cibleId(CIBLE_ID).nom("Awa Kone").build()));

        mockMvc.perform(get("/blocks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].cibleId").value(CIBLE_ID))
                .andExpect(jsonPath("$[0].nom").value("Awa Kone"));
    }

    @Test
    void debloquer_shouldReturn204_forCurrentUser() throws Exception {
        when(currentUserPort.getCurrentUserId()).thenReturn(USER_ID);
        doNothing().when(blockService).debloquer(any(), any());

        mockMvc.perform(delete("/blocks/{cibleId}", CIBLE_ID))
                .andExpect(status().isNoContent());

        verify(blockService).debloquer(USER_ID, CIBLE_ID);
    }
}
