package com.campuslink.realtime.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Blocage d'un membre par un autre.
 *
 * <p>Le blocage est directionnel : A peut bloquer B sans que B ne bloque A.
 * Les règles d'interaction (messages, abonnements) vérifient les deux sens
 * via {@code BlockService}.</p>
 */
@Entity
@Table(
        name = "user_blocks",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_block_bloqueur_cible",
                columnNames = {"bloqueur_id", "bloque_id"}),
        indexes = {
                @Index(name = "idx_block_bloqueur", columnList = "bloqueur_id"),
                @Index(name = "idx_block_bloque", columnList = "bloque_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserBlock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "bloqueur_id", nullable = false)
    private Long bloqueurId;

    @Column(name = "bloque_id", nullable = false)
    private Long bloqueId;

    @Column(name = "date_blocage", nullable = false, updatable = false)
    private Instant dateBlocage;

    @PrePersist
    protected void onCreate() {
        this.dateBlocage = Instant.now();
    }
}
