package com.campuslink.realtime.service;

import com.campuslink.entity.User;
import com.campuslink.enums.RoleName;
import com.campuslink.realtime.dto.request.ReportRequest;
import com.campuslink.realtime.dto.response.ReportResponse;
import com.campuslink.realtime.entity.Report;
import com.campuslink.realtime.entity.enums.NotificationType;
import com.campuslink.realtime.entity.enums.ReportStatus;
import com.campuslink.exception.DuplicateResourceException;
import com.campuslink.exception.ResourceNotFoundException;
import com.campuslink.realtime.repository.ReportRepository;
import com.campuslink.repository.UserRepository;
import com.campuslink.realtime.service.impl.ReportServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReportServiceImplTest {

    @Mock
    private ReportRepository reportRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReportServiceImpl reportService;

    @Test
    void creer_notifieLesAdministrateursEtPasLaCible() {
        ReportRequest request = new ReportRequest();
        request.setCibleId(2L);
        request.setMotif("Comportement inapproprie");
        request.setDescription("Details...");

        User administrateur = User.builder().email("admin@campuslink.io").password("hashed").build();
        administrateur.setLegacyId(9L);

        when(userRepository.existsByLegacyId(2L)).thenReturn(true);
        when(userRepository.findAllByRoles_Name(RoleName.ADMIN)).thenReturn(List.of(administrateur));
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> {
            Report r = inv.getArgument(0);
            r.setId(77L);
            return r;
        });

        ReportResponse response = reportService.creer(1L, request);

        assertThat(response.getStatut()).isEqualTo(ReportStatus.EN_ATTENTE);
        assertThat(response.getEmetteurId()).isEqualTo(1L);
        verify(notificationService).creerEtEnvoyer(
                eq(9L), eq(NotificationType.SIGNALEMENT), anyString(), eq(77L));
        // Le membre signalé ne doit jamais être alerté du signalement.
        verify(notificationService, never()).creerEtEnvoyer(eq(2L), any(), anyString(), any());
    }

    @Test
    void creer_restePossibleSansAdministrateur() {
        ReportRequest request = new ReportRequest();
        request.setCibleId(2L);
        request.setMotif("Spam");

        when(userRepository.existsByLegacyId(2L)).thenReturn(true);
        when(userRepository.findAllByRoles_Name(RoleName.ADMIN)).thenReturn(List.of());
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> {
            Report r = inv.getArgument(0);
            r.setId(12L);
            return r;
        });

        ReportResponse response = reportService.creer(1L, request);

        assertThat(response.getId()).isEqualTo(12L);
        verifyNoInteractions(notificationService);
    }

    @Test
    void creer_refuseAutoSignalement() {
        ReportRequest request = new ReportRequest();
        request.setCibleId(1L);
        request.setMotif("Test");

        assertThrows(DuplicateResourceException.class, () -> reportService.creer(1L, request));
        verifyNoInteractions(reportRepository);
    }

    @Test
    void creer_leve404_quandCibleInconnue() {
        // Sans cette vérification, l'insertion violerait la FK reports.cible_id
        // → 500 au lieu d'une erreur métier explicite (404).
        ReportRequest request = new ReportRequest();
        request.setCibleId(999L);
        request.setMotif("Spam");

        when(userRepository.existsByLegacyId(999L)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> reportService.creer(1L, request));
        verify(reportRepository, never()).save(any());
        verifyNoInteractions(notificationService);
    }

    @Test
    void mettreAJourStatut_leveExceptionSiIntrouvable() {
        when(reportRepository.findById(1L)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> reportService.mettreAJourStatut(1L, ReportStatus.RESOLU));
    }

    @Test
    void archiver_changeLeStatut() {
        Report report = Report.builder().id(1L).statut(ReportStatus.EN_COURS).build();
        when(reportRepository.findById(1L)).thenReturn(Optional.of(report));
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> inv.getArgument(0));

        reportService.archiver(1L);

        assertThat(report.getStatut()).isEqualTo(ReportStatus.ARCHIVE);
        assertThat(report.getDateTraitement()).isNotNull();
    }
}
