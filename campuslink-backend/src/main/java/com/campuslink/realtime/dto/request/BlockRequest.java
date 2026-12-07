package com.campuslink.realtime.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BlockRequest {

    @NotNull(message = "L'identifiant du profil à bloquer est obligatoire")
    private Long cibleId;
}
