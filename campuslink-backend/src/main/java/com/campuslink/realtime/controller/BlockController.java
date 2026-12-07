package com.campuslink.realtime.controller;

import com.campuslink.realtime.dto.request.BlockRequest;
import com.campuslink.realtime.dto.response.BlockedUserResponse;
import com.campuslink.realtime.integration.CurrentUserPort;
import com.campuslink.realtime.service.BlockService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/blocks")
@RequiredArgsConstructor
@Tag(name = "Blocages", description = "Blocage et déblocage de membres par l'utilisateur connecté")
public class BlockController {

    private final BlockService blockService;
    private final CurrentUserPort currentUserPort;

    @PostMapping
    @Operation(summary = "Bloquer un membre")
    public ResponseEntity<BlockedUserResponse> bloquer(@Valid @RequestBody BlockRequest request) {
        Long userId = currentUserPort.getCurrentUserId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(blockService.bloquer(userId, request.getCibleId()));
    }

    @GetMapping
    @Operation(summary = "Lister les membres que j'ai bloqués")
    public ResponseEntity<List<BlockedUserResponse>> lister() {
        Long userId = currentUserPort.getCurrentUserId();
        return ResponseEntity.ok(blockService.lister(userId));
    }

    @DeleteMapping("/{cibleId}")
    @Operation(summary = "Débloquer un membre")
    public ResponseEntity<Void> debloquer(@PathVariable Long cibleId) {
        Long userId = currentUserPort.getCurrentUserId();
        blockService.debloquer(userId, cibleId);
        return ResponseEntity.noContent().build();
    }
}
