/**
 * Décide si la conversation peut être marquée comme lue.
 *
 * Un onglet en arrière-plan (ou une fenêtre minimisée) ne doit jamais envoyer
 * d'accusé de lecture : l'expéditeur verrait « Lu » alors que personne n'a lu
 * le message. Le test est isolé ici pour rester vérifiable sans navigateur.
 */
export function canMarkMessagesRead(doc) {
  if (!doc) return false;
  return doc.visibilityState === "visible";
}
