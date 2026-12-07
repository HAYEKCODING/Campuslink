package com.campuslink.realtime.repository;

import com.campuslink.realtime.entity.UserBlock;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserBlockRepository extends JpaRepository<UserBlock, Long> {

    boolean existsByBloqueurIdAndBloqueId(Long bloqueurId, Long bloqueId);

    Optional<UserBlock> findByBloqueurIdAndBloqueId(Long bloqueurId, Long bloqueId);

    List<UserBlock> findAllByBloqueurIdOrderByDateBlocageDesc(Long bloqueurId);

    /**
     * Blocages impliquant {@code utilisateurId}, dans un sens ou dans l'autre
     * (ceux qu'il a bloqués et ceux qui l'ont bloqué).
     */
    List<UserBlock> findAllByBloqueurIdOrBloqueId(Long bloqueurId, Long bloqueId);

    void deleteByBloqueurIdAndBloqueId(Long bloqueurId, Long bloqueId);
}
