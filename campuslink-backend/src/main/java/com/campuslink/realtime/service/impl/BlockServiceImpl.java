package com.campuslink.realtime.service.impl;

import com.campuslink.exception.DuplicateResourceException;
import com.campuslink.exception.ForbiddenException;
import com.campuslink.exception.ResourceNotFoundException;
import com.campuslink.realtime.dto.response.BlockedUserResponse;
import com.campuslink.realtime.entity.UserBlock;
import com.campuslink.realtime.integration.UserDirectoryPort;
import com.campuslink.realtime.repository.UserBlockRepository;
import com.campuslink.realtime.service.BlockService;
import com.campuslink.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BlockServiceImpl implements BlockService {

    private final UserBlockRepository blockRepository;
    private final UserRepository userRepository;
    private final UserDirectoryPort userDirectoryPort;

    @Override
    @Transactional
    public BlockedUserResponse bloquer(Long bloqueurId, Long cibleId) {
        if (bloqueurId == null || cibleId == null) {
            throw new ResourceNotFoundException("Profil", "cibleId", cibleId);
        }
        if (bloqueurId.equals(cibleId)) {
            throw new DuplicateResourceException("Impossible de bloquer votre propre profil.");
        }
        if (!userRepository.existsByLegacyId(cibleId)) {
            throw new ResourceNotFoundException("Profil", "cibleId", cibleId);
        }

        // Idempotent : un double clic ou un retry réseau ne doit pas produire
        // de conflit côté client alors que le blocage est déjà effectif.
        UserBlock block = blockRepository.findByBloqueurIdAndBloqueId(bloqueurId, cibleId)
                .orElseGet(() -> blockRepository.save(UserBlock.builder()
                        .bloqueurId(bloqueurId)
                        .bloqueId(cibleId)
                        .build()));

        return toResponse(block);
    }

    @Override
    @Transactional
    public void debloquer(Long bloqueurId, Long cibleId) {
        if (bloqueurId == null || cibleId == null) {
            return;
        }
        blockRepository.deleteByBloqueurIdAndBloqueId(bloqueurId, cibleId);
    }

    @Override
    public List<BlockedUserResponse> lister(Long bloqueurId) {
        return blockRepository.findAllByBloqueurIdOrderByDateBlocageDesc(bloqueurId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public boolean estBloque(Long bloqueurId, Long cibleId) {
        if (bloqueurId == null || cibleId == null) {
            return false;
        }
        return blockRepository.existsByBloqueurIdAndBloqueId(bloqueurId, cibleId);
    }

    @Override
    public boolean estBloqueEntre(Long userA, Long userB) {
        return estBloque(userA, userB) || estBloque(userB, userA);
    }

    @Override
    public void verifierInteractionAutorisee(Long userA, Long userB) {
        if (userA == null || userB == null) {
            return;
        }
        if (blockRepository.existsByBloqueurIdAndBloqueId(userA, userB)) {
            throw new ForbiddenException(
                    "Vous avez bloqué ce membre : débloquez-le pour reprendre la conversation.");
        }
        if (blockRepository.existsByBloqueurIdAndBloqueId(userB, userA)) {
            // Ne pas révéler explicitement le blocage subi.
            throw new ForbiddenException("Cette conversation n'est plus disponible.");
        }
    }

    private BlockedUserResponse toResponse(UserBlock block) {
        UserDirectoryPort.ApercuUtilisateur apercu =
                userDirectoryPort.trouverApercu(block.getBloqueId()).orElse(null);
        return BlockedUserResponse.builder()
                .cibleId(block.getBloqueId())
                .profilId(apercu != null ? apercu.profilId() : null)
                .nom(apercu != null ? apercu.nom() : null)
                .photo(apercu != null ? apercu.photoUrl() : null)
                .dateBlocage(block.getDateBlocage())
                .build();
    }
}
