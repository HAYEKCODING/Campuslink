package com.campuslink.realtime.service;

import com.campuslink.exception.DuplicateResourceException;
import com.campuslink.exception.ForbiddenException;
import com.campuslink.exception.ResourceNotFoundException;
import com.campuslink.realtime.dto.response.BlockedUserResponse;
import com.campuslink.realtime.entity.UserBlock;
import com.campuslink.realtime.integration.UserDirectoryPort;
import com.campuslink.realtime.repository.UserBlockRepository;
import com.campuslink.realtime.service.impl.BlockServiceImpl;
import com.campuslink.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BlockServiceImplTest {

    private static final Long BLOQUEUR = 1L;
    private static final Long CIBLE = 2L;

    @Mock
    private UserBlockRepository blockRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private UserDirectoryPort userDirectoryPort;

    @InjectMocks
    private BlockServiceImpl blockService;

    @Test
    void bloquer_creeLeBlocageEtRetourneLIdentite() {
        UUID profilId = UUID.randomUUID();
        when(userRepository.existsByLegacyId(CIBLE)).thenReturn(true);
        when(blockRepository.findByBloqueurIdAndBloqueId(BLOQUEUR, CIBLE)).thenReturn(Optional.empty());
        when(blockRepository.save(any(UserBlock.class))).thenAnswer(inv -> {
            UserBlock block = inv.getArgument(0);
            block.setId(12L);
            block.setDateBlocage(Instant.now());
            return block;
        });
        when(userDirectoryPort.trouverApercu(CIBLE)).thenReturn(Optional.of(
                new UserDirectoryPort.ApercuUtilisateur(CIBLE, profilId, "Awa Kone", "https://img/awa.jpg")));

        BlockedUserResponse response = blockService.bloquer(BLOQUEUR, CIBLE);

        assertThat(response.getCibleId()).isEqualTo(CIBLE);
        assertThat(response.getNom()).isEqualTo("Awa Kone");
        assertThat(response.getProfilId()).isEqualTo(profilId);
        assertThat(response.getDateBlocage()).isNotNull();
    }

    @Test
    void bloquer_estIdempotent() {
        UserBlock existing = UserBlock.builder()
                .id(12L).bloqueurId(BLOQUEUR).bloqueId(CIBLE).dateBlocage(Instant.now()).build();
        when(userRepository.existsByLegacyId(CIBLE)).thenReturn(true);
        when(blockRepository.findByBloqueurIdAndBloqueId(BLOQUEUR, CIBLE)).thenReturn(Optional.of(existing));

        BlockedUserResponse response = blockService.bloquer(BLOQUEUR, CIBLE);

        assertThat(response.getCibleId()).isEqualTo(CIBLE);
        verify(blockRepository, never()).save(any());
    }

    @Test
    void bloquer_refuseLeBlocageDeSoiMeme() {
        assertThrows(DuplicateResourceException.class, () -> blockService.bloquer(BLOQUEUR, BLOQUEUR));
        verifyNoInteractions(blockRepository);
    }

    @Test
    void bloquer_leve404_quandLaCibleInconnue() {
        when(userRepository.existsByLegacyId(CIBLE)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> blockService.bloquer(BLOQUEUR, CIBLE));
        verify(blockRepository, never()).save(any());
    }

    @Test
    void debloquer_supprimeLeBlocage() {
        blockService.debloquer(BLOQUEUR, CIBLE);
        verify(blockRepository).deleteByBloqueurIdAndBloqueId(BLOQUEUR, CIBLE);
    }

    @Test
    void lister_mappeLesMembresBloques() {
        when(blockRepository.findAllByBloqueurIdOrderByDateBlocageDesc(BLOQUEUR)).thenReturn(List.of(
                UserBlock.builder().id(1L).bloqueurId(BLOQUEUR).bloqueId(CIBLE).dateBlocage(Instant.now()).build()));
        when(userDirectoryPort.trouverApercu(CIBLE)).thenReturn(Optional.of(
                new UserDirectoryPort.ApercuUtilisateur(CIBLE, UUID.randomUUID(), "Awa Kone", null)));

        List<BlockedUserResponse> blocked = blockService.lister(BLOQUEUR);

        assertThat(blocked).hasSize(1);
        assertThat(blocked.get(0).getCibleId()).isEqualTo(CIBLE);
    }

    @Test
    void verifierInteraction_refuseQuandJaiBloque() {
        when(blockRepository.existsByBloqueurIdAndBloqueId(BLOQUEUR, CIBLE)).thenReturn(true);

        assertThrows(ForbiddenException.class,
                () -> blockService.verifierInteractionAutorisee(BLOQUEUR, CIBLE));
    }

    @Test
    void verifierInteraction_refuseQuandJeSuisBloque() {
        when(blockRepository.existsByBloqueurIdAndBloqueId(BLOQUEUR, CIBLE)).thenReturn(false);
        when(blockRepository.existsByBloqueurIdAndBloqueId(CIBLE, BLOQUEUR)).thenReturn(true);

        assertThrows(ForbiddenException.class,
                () -> blockService.verifierInteractionAutorisee(BLOQUEUR, CIBLE));
    }

    @Test
    void verifierInteraction_autoriseSansBlocage() {
        when(blockRepository.existsByBloqueurIdAndBloqueId(BLOQUEUR, CIBLE)).thenReturn(false);
        when(blockRepository.existsByBloqueurIdAndBloqueId(CIBLE, BLOQUEUR)).thenReturn(false);

        blockService.verifierInteractionAutorisee(BLOQUEUR, CIBLE);

        assertThat(blockService.estBloqueEntre(BLOQUEUR, CIBLE)).isFalse();
    }
}
