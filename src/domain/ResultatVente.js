const Montant = require('./Montant');

class ResultatVente {
    #acquereurId;
    #montant;

    constructor(acquereurId = null, montant = null) {
        const sansAcquereur = acquereurId === null && montant === null;
        if (!sansAcquereur) {
            if (acquereurId === null || montant === null) {
                throw new TypeError('Un acquéreur et un montant doivent être fournis ensemble');
            }
            if (typeof acquereurId !== 'string' || acquereurId.trim() === '') {
                throw new TypeError('L’identifiant de l’acquéreur doit être une chaîne non vide');
            }
            if (!(montant instanceof Montant)) {
                throw new TypeError('Le montant du résultat doit être un montant');
            }
        }

        this.#acquereurId = acquereurId;
        this.#montant = montant;
    }

    get acquereurId() {
        return this.#acquereurId;
    }

    get montant() {
        return this.#montant;
    }

    estSansAcquereur() {
        return this.#acquereurId === null;
    }
}

module.exports = ResultatVente;