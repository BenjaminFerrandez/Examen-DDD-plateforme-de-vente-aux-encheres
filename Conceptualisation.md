# TP Final : Ventes aux enchères

## 1. Les acteurs et leurs principales actions

- **Vendeur** : crée la vente, fixe ses conditions, l'ouvre, l'annule.
- **Enchérisseur** : dépose une enchère.
- **Plateforme (système)** : accepte ou refuse les enchères, prolonge la vente, clôture la vente, attribue l'objet.

## 2. Glossaire des termes métier

| Terme | Définition |
| --- | --- |
| Vente | Mise aux enchères d'un objet par un vendeur. Elle a ses propres conditions et un cycle de vie. |
| Objet | Bien mis en vente par le vendeur et attribué à l'acquéreur à la clôture. |
| Vendeur | Particulier qui crée la vente, fixe ses conditions et peut l'annuler. Il ne peut pas enchérir sur sa propre vente. |
| Enchérisseur | Particulier qui dépose des enchères sur une vente dont il n'est pas le vendeur. |
| Enchère | Offre d'un montant faite par un enchérisseur sur une vente ouverte. Une enchère acceptée ne peut plus être retirée. |
| Montant | Somme d'argent en centimes, toujours positive. |
| Conditions de vente | Ensemble des règles fixées par le vendeur à la création : prix de départ, incrément minimal, prix de réserve facultatif, dates. |
| Prix de départ | Montant minimal de la première enchère. |
| Incrément minimal | Écart minimal entre une nouvelle enchère et la meilleure enchère existante. |
| Prix de réserve | Montant facultatif et caché aux enchérisseurs. En dessous, le vendeur refuse de céder son objet. Il est ≥ au prix de départ. |
| Meilleure enchère | Enchère acceptée au montant le plus élevé, c'est-à-dire la dernière acceptée. |
| Date d'ouverture | Moment à partir duquel on peut enchérir. |
| Date de clôture | Moment où la vente se termine. Une prolongation peut la repousser. |
| Période d'ouverture | Intervalle [ouverture, clôture[ pendant lequel on peut déposer une enchère. |
| Prolongation | Report de la date de clôture de 2 minutes quand une enchère est acceptée dans les 2 dernières minutes. Elle peut se répéter. |
| Ouverture | Passage de la vente à l'état ouverte, quand la date d'ouverture est atteinte. |
| Annulation | Arrêt de la vente par le vendeur, possible seulement s'il n'y a aucune enchère acceptée et que la vente n'est pas clôturée. |
| Clôture | Fin de la vente à sa date de clôture. Elle fixe le résultat. |
| Résultat de la vente | Issue de la vente clôturée : adjugée (acquéreur + montant) ou sans acquéreur. |
| Attribution (adjudication) | Remise de l'objet au meilleur enchérisseur à la clôture, si le prix de réserve est atteint. |
| Acquéreur | Meilleur enchérisseur à qui l'objet est attribué. |
| Vente sans acquéreur | Vente clôturée sans aucune enchère, ou dont la meilleure enchère n'atteint pas le prix de réserve. |

## 3. Entités, propriétés et relations

- **Entités** :
    - Vente
    - Utilisateur ( Vendeur / Acheteur )
- **Objets-valeurs** :
    - Montant : en centimes et positif
    - ConditionsDeVente : prix de départ, incrément, prix de réserve facultative
    - Enchère : ancien prix, nouveau prix
    - PeriodeDeVente : ouverture et clôture
    - ResultatVente : acquéreur et montant, ou sans acquéreur
    - StatutVente : enum (CREEE / OUVERTE / CLOTUREE / ANNULEE)

> 
> 
> 
> **Choix** :
> 
> - Une seule entité Utilisateur, car vendeur et acheteur sont des rôles relatifs à une vente : la même personne peut vendre un objet et enchérir sur un autre. Attention toute fois à ce qu’un vendeur ne puisse pas enchérir sur sa propre vente.
> - Enchere est un objet-valeur : une fois acceptée, elle ne change plus et n'a pas besoin d'identité. Garder l'ancien prix permet de vérifier l'incrément sur l'enchère elle-même.
> - Montant, ConditionsDeVente, PeriodeDeVente et ResultatVente se valident dès leur création, donc un objet invalide ne peut pas exister.
> - Montants en centimes entiers, pour éviter les erreurs d'arrondi.

## 4. Diagramme des concepts

```mermaid
%%{init: {'theme': 'neutral'}}%%
classDiagram
    direction LR

    class Vente {
        <<RacineAgregat>>
        +id
        +vendeurId
        +objet : string
        +conditions : ConditionsDeVente
        +periode : PeriodeDeVente
        +encheres : Enchere[]
        +statut : StatutVente
        +resultat : ResultatVente
        +ouvrir(maintenant)
        +encherir(acheteurId, montant, maintenant)
        +annuler(maintenant)
        +cloturer(maintenant) ResultatVente
        +meilleureEnchere() Enchere
    }

    class Utilisateur {
        <<Entite>>
        +id
        +nom
        +prenom
        +email
    }

    class Enchere {
        <<ObjetValeur>>
        +acheteurId
        +nouveauPrix : Montant
        +date : datetime
    }

    class ConditionsDeVente {
        <<ObjetValeur>>
        +prixDepart : Montant
        +increment : Montant
        +prixReserve : Montant
        +reserveAtteinte(montant) boolean
    }

    class PeriodeDeVente {
        <<ObjetValeur>>
        +ouverture : datetime
        +cloture : datetime
        +estOuverte(maintenant) boolean
        +dansLesDeuxDernieresMinutes(maintenant) boolean
        +prolonger() PeriodeDeVente
    }

    class Montant {
        <<ObjetValeur>>
        +centimes : int
        +ajouter(montant) Montant
        +superieurOuEgal(montant) boolean
    }

    class ResultatVente {
        <<ObjetValeur>>
        +acquereurId
        +montant : Montant
        +estSansAcquereur() boolean
    }

    class StatutVente {
        <<enumeration>>
        CREEE
        OUVERTE
        CLOTUREE
        ANNULEE
    }

    Vente "1" *-- "0..*" Enchere : contient
    Vente *-- "1" ConditionsDeVente
    Vente *-- "1" PeriodeDeVente
    Vente *-- "0..1" ResultatVente
    Vente --> StatutVente
    Enchere --> Montant
    ConditionsDeVente --> Montant
    ResultatVente --> Montant

    Utilisateur "1" .. "0..*" Vente : vend
    Utilisateur "1" .. "0..*" Enchere : enchérit

    note for Enchere "1re enchère : ancienPrix vide, nouveauPrix ≥ prixDepart. Suivantes : nouveauPrix ≥ ancienPrix + increment"
    note for PeriodeDeVente "Invariant : ouverture < clôture ; prolonger() repousse la clôture de 2 min"
    note for ConditionsDeVente "Invariants : prixDepart > 0 ; increment > 0 ; prixReserve facultatif et ≥ prixDepart"
```

> **Choix** : les liens vers Utilisateur sont en pointillés car Vente ne garde que des ids. acheteurId et date sont dans Enchere pour savoir à qui attribuer l'objet et vérifier que l'acheteur n'est pas le vendeur.
> 

## 5. Invariants et agrégats

**Un seul agrégat, Vente (la racine), qui contient les enchères.** La validité d'une enchère dépend de l'état de la vente : la meilleure enchère, les dates et le statut. Ces règles doivent donc rester dans une même frontière de cohérence. Les utilisateurs forment un autre agrégat et la vente ne garde que leur id.

Invariants :

- Le prix de départ est supérieur à 0, incrément est supérieur à 0, le prix de réserve est supérieur ou égal au prix de départ
- La date d'ouverture est inférieure à la date de clôture
- Une enchère n'est acceptée que si la vente est OUVERTE et que l'heure est dans [ouverture, clôture[
- La première enchère doit être supérieure au prix de départ, les suivantes doivent être supérieures à la meilleure enchère + incrément
- Un vendeur ne peut pas enchérir sur sa vente
- Une enchère acceptée à moins de 2 minutes de la clôture repousse la clôture de 2 minutes. Par exemple, pour une enchère se terminant à 14h55, toutes surenchère à partir de 14h53 rajouteront 2 minutes à la date de clôture de la vente. La vente se terminera alors à 14h57.
- L'annulation n'est possible que s'il n'y a aucune enchère et que la vente n'est pas clôturée
- À ****la clôture, l'objet va à la meilleure enchère si elle atteint le prix de réserve, sinon la vente se termine sans acquéreur
- CLOTUREE et ANNULEE sont des états finaux
- Une opération refusée ne modifie rien : on vérifie tout avant de changer l'état

> 
> 
> 
> **Choix** :
> 
> - Un seul agrégat Vente, car toutes les règles sur les enchères dépendent de l'état de la vente. On ne peut ajouter une enchère que par Vente.encherir(), qui vérifie tout avant de modifier quoi que ce soit.
> - Utilisateur est un agrégat à part, référencé par son id, car la vente n'a pas besoin de son profil.
> - Règles ajoutées : enchère acceptée impossible à retirer, pas d'égalité possible entre deux enchères grâce à l'incrément.

## 6. Cycle de vie d'une vente

```mermaid
%%{init: {'theme': 'neutral'}}%%
stateDiagram-v2
    direction LR
    [*] --> CREEE : créer (Vendeur)
    CREEE --> OUVERTE : ouvrir (date d'ouverture atteinte)
    CREEE --> ANNULEE : annuler (Vendeur)
    OUVERTE --> OUVERTE : enchère acceptée (+2 min si fin proche)
    OUVERTE --> ANNULEE : annuler (aucune enchère)
    OUVERTE --> CLOTUREE : clôturer (date de clôture atteinte)
    note right of CLOTUREE
        Résultat : adjugée ou sans acquéreur
    end note
```

> 
> 
> 
> **Choix** :
> 
> - Statut explicite, pour limiter les transitions possibles à celles du diagramme.
> - Une enchère à l'heure exacte de clôture est refusée, car la période est [ouverture, clôture[.
> - La prolongation repousse la date de clôture actuelle de 2 minutes et crée une nouvelle PeriodeDeVente.
> - Les conditions sont figées après l'ouverture, et l'annulation est permise avant l'ouverture.
> - L'heure courante est passée en paramètre, pour pouvoir tester ces transitions sans attendre.