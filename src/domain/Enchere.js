const Montant = require('./Montant');

class Enchere {
    #acheteurId;
    #nouveauPrix;
    #date;

    constructor(acheteurId, nouveauPrix, date) {
        if (typeof acheteurId !== 'string' || acheteurId.trim() === '') {
            throw new TypeError('L\'identifiant de l\'acheteur doit être une chaîne de caractères non vide');
        }
        if (!(nouveauPrix instanceof Montant)) {
            throw new TypeError('Le nouveau prix doit être montant');
        }
        if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
            throw new TypeError('La date doit être une date valide');
        }

        this.#acheteurId = acheteurId;
        this.#nouveauPrix = nouveauPrix;
        this.#date = new Date(date.getTime());
    }

    get acheteurId() {
        return this.#acheteurId;
    }

    get nouveauPrix() {
        return this.#nouveauPrix;
    }

    get date() {
        return new Date(this.#date.getTime());
    }
}

module.exports = Enchere;