package com.campuslink.realtime.service.impl;

import com.campuslink.realtime.dto.response.LikeResponse;
import com.campuslink.realtime.entity.Like;
import com.campuslink.realtime.entity.Match;
import com.campuslink.realtime.entity.enums.MatchStatus;
import com.campuslink.realtime.entity.enums.NotificationType;
import com.campuslink.exception.DuplicateResourceException;
import com.campuslink.exception.ResourceNotFoundException;
import com.campuslink.realtime.repository.LikeRepository;
import com.campuslink.repository.UserRepository;
import com.campuslink.realtime.service.BlockService;
import com.campuslink.realtime.service.LikeService;
import com.campuslink.realtime.service.MatchService;
import com.campuslink.realtime.service.NotificationService;
import com.campuslink.realtime.integration.UserDirectoryPort;
import com.campuslink.service.NotificationEmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Logique d'abonnement :
 *  1. Empeche un utilisateur de se liker lui-meme ou de liker deux fois le meme profil.
 *  2. Enregistre le Like.
 *  3. Verifie si la cible a deja like l'emetteur -> si oui, cree automatiquement un Match
 *     (via MatchService) et notifie les deux utilisateurs.
 *  4. Notifie systematiquement la cible qu'elle a recu un nouveau like.
 */
@Service
@RequiredArgsConstructor
public class LikeServiceImpl implements LikeService {

    private final LikeRepository likeRepository;
    private final MatchService matchService;
    private final NotificationService notificationService;
    private final UserRepository userRepository;
    private final UserDirectoryPort userDirectoryPort;
    private final NotificationEmailService notificationEmailService;
    private final BlockService blockService;

    @Override
    @Transactional
    public LikeResponse liker(Long emetteurId, Long cibleId) {
        if (emetteurId.equals(cibleId)) {
            throw new DuplicateResourceException("Impossible de s'abonner à son propre profil.");
        }
        // La cible doit exister : sinon l'insertion violerait la contrainte FK
        // fk_like_cible en base et le client recevrait un 500 au lieu d'un 404.
        if (!userRepository.existsByLegacyId(cibleId)) {
            throw new ResourceNotFoundException("Profil", "cibleId", cibleId);
        }
        // Un blocage, dans un sens ou dans l'autre, interdit tout nouvel
        // abonnement : il ne doit pas rouvrir une conversation fermée.
        blockService.verifierInteractionAutorisee(emetteurId, cibleId);
        if (likeRepository.existsByEmetteurIdAndCibleId(emetteurId, cibleId)) {
            throw new DuplicateResourceException("Vous êtes déjà abonné à ce profil.");
        }

        Like like = Like.builder()
                .emetteurId(emetteurId)
                .cibleId(cibleId)
                .build();
        like = likeRepository.save(like);

        // Notifier la cible qu'elle a recu un like
        UserDirectoryPort.ApercuUtilisateur apercuEmetteur =
                userDirectoryPort.trouverApercu(emetteurId).orElse(null);
        String nomEmetteur = apercuEmetteur != null
                && apercuEmetteur.nom() != null
                && !apercuEmetteur.nom().isBlank()
                ? apercuEmetteur.nom()
                : "Un membre";
        notificationService.creerEtEnvoyer(
                cibleId, NotificationType.LIKE, nomEmetteur + " s'abonne à votre profil.", emetteurId);
        // Relais email : uniquement si la cible est hors ligne (voir service).
        notificationEmailService.envoyerAlerteAbonnement(
                cibleId, nomEmetteur, apercuEmetteur != null ? apercuEmetteur.profilId() : null);

        boolean matchCree = false;
        if (likeRepository.existsByEmetteurIdAndCibleId(cibleId, emetteurId)) {
            // La cible avait deja like l'emetteur -> match mutuel
            boolean matchExistant = matchService.trouverEntre(emetteurId, cibleId).isPresent();
            Match match = matchService.creerSiAbsent(emetteurId, cibleId);
            matchCree = !matchExistant && match.getStatut() == MatchStatus.ACTIF;

            if (matchCree) {
                notificationService.creerEtEnvoyer(
                        emetteurId, NotificationType.MATCH,
                        "Vous êtes maintenant en contact : les échanges sont ouverts.", match.getId());
                notificationService.creerEtEnvoyer(
                        cibleId, NotificationType.MATCH,
                        "Vous êtes maintenant en contact : les échanges sont ouverts.", match.getId());
            }
        }

        return LikeResponse.builder()
                .id(like.getId())
                .emetteurId(like.getEmetteurId())
                .cibleId(like.getCibleId())
                .dateAction(like.getDateAction())
                .matchCree(matchCree)
                .build();
    }

    @Override
    @Transactional
    public void retirerLike(Long emetteurId, Long cibleId) {
        likeRepository.deleteByEmetteurIdAndCibleId(emetteurId, cibleId);
    }

    @Override
    public List<LikeResponse> listerMesLikes(Long emetteurId) {
        return likeRepository.findAllByEmetteurId(emetteurId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<LikeResponse> listerLikesRecus(Long userId) {
        return likeRepository.findAllByCibleId(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    private LikeResponse toResponse(Like like) {
        return LikeResponse.builder()
                .id(like.getId())
                .emetteurId(like.getEmetteurId())
                .cibleId(like.getCibleId())
                .dateAction(like.getDateAction())
                .matchCree(false)
                .build();
    }
}
