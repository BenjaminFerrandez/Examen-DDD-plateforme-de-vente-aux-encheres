FERRANDEZ Benjamin & SAVY Lucas

# Examen DDD : plateforme de vente aux enchères

Modèle métier d'une plateforme de vente aux enchères, conçu selon les principes du Domain-Driven Design.
La conceptualisation (glossaire, entités et objets-valeurs, diagramme, invariants, agrégat, cycle de vie, choix) est dans [Conceptualisation.md](Conceptualisation.md).

Conformément au sujet, le projet ne contient que le modèle métier et ses tests : pas d'API, de base de données ni d'interface.

## Exécuter le programme

**Prérequis :** Node.js 22 ou plus récent. Aucune dépendance à installer.

```bash
npm test
```

La commande lance tous les tests avec le module `node:test` intégré à Node. Les tests servent de scénarios de démonstration.

## Organisation du code

```
src/domain/
  Vente.js               racine de l'agrégat : ouvrir, encherir, annuler, cloturer, meilleureEnchere
  Montant.js             objet-valeur : montant en centimes, strictement positif
  ConditionsDeVente.js   objet-valeur : prix de départ, incrément minimal, prix de réserve facultatif
  PeriodeDeVente.js      objet-valeur : ouverture et clôture, prolongation
  Enchere.js             objet-valeur : acheteur, montant, date
  ResultatVente.js       objet-valeur : adjugée (acquéreur + montant) ou sans acquéreur
  StatutVente.js         énumération : CREEE, OUVERTE, CLOTUREE, ANNULEE
  erreurs.js             erreurs métier (toutes héritent de ErreurDomaine)
tests/
  vente.test.js          scénarios de démonstration et tests des règles métier
```

Toute modification passe par la racine `Vente`. Ses données ne sont accessibles qu'en lecture (getters, sans setters), et les objets-valeurs se valident à leur création : un objet invalide ne peut pas exister.

## Ce que démontrent les tests

Chaque opération refusée est vérifiée deux fois : une `ErreurDomaine` est levée, et l'état de la vente (statut, enchères, date de clôture, meilleure enchère, résultat) est **identique** avant et après. Une opération invalide ne compromet donc jamais la cohérence du modèle.

| Règle du sujet | Cas testés |
| --- | --- |
| Conditions de la vente | montant ≤ 0 ou non entier refusé ; réserve facultative, ≥ prix de départ ; ouverture strictement avant la clôture |
| Création et ouverture | vente créée à l'état CREEE ; ouverture refusée avant la date ; double ouverture refusée |
| 1re enchère ≥ prix de départ | sous le prix refusée ; égale au prix acceptée |
| Enchère suivante ≥ meilleure + incrément | incrément manquant refusé ; égale à meilleure + incrément acceptée ; la meilleure enchère est la dernière acceptée |
| Vendeur interdit d'enchérir | refusé sur sa propre vente |
| Enchère seulement pendant la période d'ouverture | vente non ouverte, pile à l'heure de clôture ou après : refusée |
| Prolongation de 2 minutes, répétable | rien à plus de 2 min de la fin ; +2 min à 2 min pile ; prolongations successives ; une enchère refusée ne prolonge pas |
| Annulation sans enchère et avant clôture | possible depuis CREEE ou OUVERTE sans enchère ; refusée avec une enchère ou après la clôture |
| Attribution à la clôture si la réserve est atteinte | adjugée au meilleur enchérisseur ; réserve atteinte tout juste ; réserve non atteinte ou aucune enchère : sans acquéreur ; sans réserve : la meilleure enchère l'emporte ; clôture refusée avant l'heure (y compris l'ancienne heure après une prolongation) |
| États finaux | plus aucune opération possible après CLOTUREE ou ANNULEE |
| Protection de l'agrégat | la liste des enchères ne peut pas être modifiée depuis l'extérieur |

## Règles complémentaires retenues

Le sujet laisse certains points ouverts. Voici nos choix, détaillés dans [Conceptualisation.md](Conceptualisation.md) :

- **Les montants sont en centimes entiers**, pour éviter les erreurs d'arrondi.
- **La période d'ouverture est [ouverture, clôture[** : une enchère déposée à l'heure exacte de clôture est refusée.
- **Les « deux dernières minutes » incluent la borne** : pour une clôture à 14h55, une enchère acceptée à partir de 14h53 repousse la clôture à 14h57.
- **La prolongation part de la clôture actuelle**, qui peut déjà avoir été prolongée.
- **La vente ne peut être ouverte qu'à partir de sa date d'ouverture**, et clôturée qu'à partir de sa date de clôture.
- **CLOTUREE et ANNULEE sont des états finaux.** Seules les transitions du cycle de vie sont permises : par exemple, une vente jamais ouverte ne peut pas être clôturée.
- **L'heure courante (`maintenant`) est passée en paramètre** à chaque opération, ce qui permet de tester les règles de temps sans attendre.

## Évolutions par rapport à la conceptualisation

- **Égalités sur les montants** : la conceptualisation disait « supérieure » au prix de départ et à la meilleure enchère + incrément. Le sujet, et donc le code, acceptent l'égalité (« supérieure ou égale », « au moins égal »).
- **Pas de persistance** : une couche API et base de données a été commencée, puis retirée, car le sujet ne l'exige pas. Le rendu se concentre sur le modèle métier.

<!-- À compléter une fois le domaine terminé : autres écarts entre la conceptualisation et le code, et leur justification. -->
