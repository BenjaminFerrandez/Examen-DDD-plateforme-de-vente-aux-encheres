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
  enchere.test.js        tests de l'objet-valeur Enchere
  periode.test.js        tests de PeriodeDeVente (période, fenêtre des 2 minutes, prolongation)
  resultatVente.test.js  tests de ResultatVente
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
| Annulation par le vendeur, sans enchère et avant clôture | possible depuis CREEE ou OUVERTE sans enchère ; refusée si le demandeur n'est pas le vendeur, avec une enchère, après la clôture, ou quand la date de clôture est passée |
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
- **Une vente ouverte dont la date de clôture est passée ne peut plus être annulée** : elle n'est pas encore à l'état CLOTUREE, mais elle est terminée. Elle doit donc être clôturée, ce qui donne une vente sans acquéreur si elle n'a reçu aucune enchère. Une vente jamais ouverte (CREEE) reste annulable par son vendeur.
- **L'heure courante (`maintenant`) est passée en paramètre** à chaque opération, ce qui permet de tester les règles de temps sans attendre.

## Évolutions par rapport à la conceptualisation

- **Égalités sur les montants** : la conceptualisation disait « supérieure » au prix de départ et à la meilleure enchère + incrément. Le sujet, et donc le code, acceptent l'égalité (« supérieure ou égale », « au moins égal »).
- **Enchère sans `ancienPrix`** : la classe `Enchere` du diagramme n'avait déjà plus d'ancien prix, mais le reste de la conceptualisation en parlait encore : la liste des objets-valeurs (« ancien prix, nouveau prix »), le bloc Choix (« garder l'ancien prix permet de vérifier l'incrément ») et la note du diagramme sur `Enchere` (« nouveauPrix ≥ ancienPrix + increment »). Dans le code, une `Enchere` ne contient que l'acheteur, le montant (`nouveauPrix`) et la date. L'ancien prix est simplement la meilleure enchère précédente, que la `Vente` connaît déjà. Le stocker dans chaque enchère dupliquait cette information et risquait de créer une incohérence. C'est donc la `Vente` qui vérifie l'incrément, par rapport à sa meilleure enchère.
- **Montant strictement positif partout** : `Montant` refuse 0. Les règles « prix de départ > 0 » et « incrément > 0 » sont donc garanties dès la création des montants, et `ConditionsDeVente` n'a plus à les revérifier.
- **Erreurs métier typées** : toute règle métier violée lève une erreur qui hérite de `ErreurDomaine` (`MontantInvalide`, `ConditionsInvalides`, `PeriodeInvalide`, `TransitionInterdite`, `OuvertureImpossible`, `EnchereRefusee`, `AnnulationImpossible`, `ClotureImpossible`). Les `TypeError` restent réservées aux erreurs de programmation (par exemple, passer autre chose qu'un `Montant`).
- **Cycle de vie centralisé dans `StatutVente`** : les transitions du diagramme d'états sont écrites dans une table (`CREEE → OUVERTE | ANNULEE`, `OUVERTE → CLOTUREE | ANNULEE`). Chaque méthode de `Vente` la consulte avant de changer de statut. Toute transition absente du diagramme lève `TransitionInterdite`.
- **Annulation réservée au vendeur** : le diagramme de la conceptualisation prévoyait `annuler(maintenant)`, mais le sujet précise que c'est **le vendeur** qui annule sa vente. La méthode devient donc `annuler(demandeurId, maintenant)`, et lève `AnnulationImpossible` si le demandeur n'est pas le vendeur. Il n'y a pas d'authentification (le sujet ne l'exige pas) : c'est l'appelant qui fournit l'identifiant du demandeur, et le domaine vérifie la règle.
- **Création contrôlée** : une vente se crée uniquement par `Vente.creer(...)`. Le constructeur est réservé à cette méthode, et tous les champs sont privés (`#`), exposés en lecture seule.
- **Pas de persistance** : une couche API et base de données a été commencée, puis retirée, car le sujet ne l'exige pas. Le rendu se concentre sur le modèle métier. La méthode `Vente.reconstituer`, prévue pour recharger une vente depuis la base, n'a donc pas été implémentée.
