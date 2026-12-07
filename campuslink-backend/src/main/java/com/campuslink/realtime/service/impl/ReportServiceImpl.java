package com.campuslink.realtime.service.impl;

import com.campuslink.realtime.dto.request.ReportRequest;
import com.campuslink.realtime.dto.response.ReportResponse;
import com.campuslink.entity.User;
import com.campuslink.enums.RoleName;
import com.campuslink.realtime.entity.Report;
import com.campuslink.realtime.entity.enums.NotificationType;
import com.campuslink.realtime.entity.enums.ReportStatus;
import com.campuslink.exception.DuplicateResourceException;
import com.campuslink.exception.ResourceNotFoundException;
import com.campuslink.realtime.repository.ReportRepository;
import com.campuslink.repository.UserRepository;
import com.campuslink.realtime.service.NotificationService;
import com.campuslink.realtime.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final ReportRepository reportRepository;
    private final NotificationService notificationService;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public ReportResponse creer(Long emetteurId, ReportRequest request) {
        if (emetteurId.equals(request.getCibleId())) {
            throw new DuplicateResourceException("Impossible de se signaler soi-meme");
        }
        // La cible doit exister : sinon l'insertion violerait la contrainte FK
        // fk_report_cible en base et le client recevrait un 500 au lieu d'un 404.
        if (!userRepository.existsByLegacyId(request.getCibleId())) {
            throw new ResourceNotFoundException("Profil", "cibleId", request.getCibleId());
        }

        Report report = Report.builder()
                .emetteurId(emetteurId)
                .cibleId(request.getCibleId())
                .matchId(request.getMatchId())
                .motif(request.getMotif())
                .description(request.getDescription())
                .statut(ReportStatus.EN_ATTENTE)
                .build();
        report = reportRepository.save(report);

        // Le membre signale n'est jamais notifie : l'alerter l'informerait du
        // signalement. Il est remonte aux administrateurs, seuls habilites a le
        // traiter (un administrateur qui serait la cible n'est pas alerte non plus).
        for (User administrateur : userRepository.findAllByRoles_Name(RoleName.ADMIN)) {
            Long administrateurId = administrateur.getLegacyId();
            if (administrateurId == null || administrateurId.equals(request.getCibleId())) {
                continue;
            }
            notificationService.creerEtEnvoyer(
                    administrateurId, NotificationType.SIGNALEMENT,
                    "Nouveau signalement (profil #" + request.getCibleId() + ") : " + request.getMotif(),
                    report.getId());
        }

        return toResponse(report);
    }

    @Override
    public List<ReportResponse> lister(ReportStatus statutOuNull) {
        List<Report> reports = statutOuNull != null
                ? reportRepository.findAllByStatutOrderByDateCreationDesc(statutOuNull)
                : reportRepository.findAll();
        return reports.stream().map(this::toResponse).toList();
    }

    @Override
    public List<ReportResponse> listerParCible(Long cibleId) {
        return reportRepository.findAllByCibleIdOrderByDateCreationDesc(cibleId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public ReportResponse mettreAJourStatut(Long reportId, ReportStatus nouveauStatut) {
        Report report = getOuException(reportId);
        report.setStatut(nouveauStatut);
        report.setDateTraitement(Instant.now());
        return toResponse(reportRepository.save(report));
    }

    @Override
    @Transactional
    public void archiver(Long reportId) {
        Report report = getOuException(reportId);
        report.setStatut(ReportStatus.ARCHIVE);
        report.setDateTraitement(Instant.now());
        reportRepository.save(report);
    }

    @Override
    @Transactional
    public void supprimer(Long reportId) {
        if (!reportRepository.existsById(reportId)) {
            throw new ResourceNotFoundException("Signalement introuvable : " + reportId);
        }
        reportRepository.deleteById(reportId);
    }

    private Report getOuException(Long reportId) {
        return reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Signalement introuvable : " + reportId));
    }

    private ReportResponse toResponse(Report r) {
        return ReportResponse.builder()
                .id(r.getId())
                .emetteurId(r.getEmetteurId())
                .cibleId(r.getCibleId())
                .matchId(r.getMatchId())
                .motif(r.getMotif())
                .description(r.getDescription())
                .statut(r.getStatut())
                .dateCreation(r.getDateCreation())
                .dateTraitement(r.getDateTraitement())
                .build();
    }
}
