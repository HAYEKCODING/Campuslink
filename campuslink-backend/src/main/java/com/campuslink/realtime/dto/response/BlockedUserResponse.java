package com.campuslink.realtime.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BlockedUserResponse {

    /** Identifiant realtime du membre bloqué (legacyId). */
    private Long cibleId;

    /** UUID du profil public, pour ouvrir sa fiche. */
    private UUID profilId;

    private String nom;
    private String photo;
    private Instant dateBlocage;
}
