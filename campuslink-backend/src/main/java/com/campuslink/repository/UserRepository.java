package com.campuslink.repository;

import com.campuslink.entity.User;
import com.campuslink.enums.AccountStatus;
import com.campuslink.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Accès aux données pour l'entité {@link User}.
 *
 * <p>Étend {@link JpaSpecificationExecutor} pour la recherche dynamique du
 * module Administration (voir {@link com.campuslink.specification.UserSpecification}).
 * Les méthodes de comptage ci-dessous alimentent {@code AdminUserServiceImpl.getStatistics()}.</p>
 */
public interface UserRepository extends JpaRepository<User, UUID>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    Optional<User> findByLegacyId(Long legacyId);

    /**
     * Vérifie l'existence d'une cible du module temps réel (likes, signalements)
     * avant toute écriture : sans ce contrôle, un {@code cibleId} inconnu
     * provoquerait une violation de contrainte FK en base → 500 au lieu de 404.
     */
    boolean existsByLegacyId(Long legacyId);

    boolean existsByEmail(String email);

    /**
     * Convertit des identifiants {@code legacyId} (module temps réel) en UUID
     * applicatifs — utilisé pour filtrer les profils des membres bloqués.
     */
    @Query("select u.id from User u where u.legacyId in :legacyIds")
    List<UUID> findIdsByLegacyIdIn(@Param("legacyIds") Collection<Long> legacyIds);

    /** Comptes portant un rôle donné (ex. administrateurs à alerter d'un signalement). */
    List<User> findAllByRoles_Name(RoleName roleName);

    long countByStatus(AccountStatus status);

    long countByEmailVerifiedTrue();

    long countByEmailVerifiedFalse();

    long countByCreatedAtAfter(Instant since);

    /**
     * Compte les utilisateurs possédant un rôle donné. Notation explicite avec
     * underscore ({@code Roles_Name}) pour lever toute ambiguïté sur la
     * traversée de la relation Many-to-Many {@code User.roles} → {@code Role.name}.
     */
    long countByRoles_Name(RoleName roleName);

}
