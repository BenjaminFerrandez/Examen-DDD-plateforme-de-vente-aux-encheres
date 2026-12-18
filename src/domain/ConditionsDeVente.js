const Montant = require('./Montant');

class ConditionsDeVente {
    #prixDepart;
    #increment;
    #prixReserve;

    constructor(prixDepart, increment, prixReserve = null) {
        if (!(prixDepart instanceof Montant)) {
            throw new TypeError('Le prix de départ doit être un Montant');
        }

        if (!(increment instanceof Montant)) {
            throw new TypeError('L\'incrément doit être un Montant');
        }

        if (prixReserve !== null && !(prixReserve instanceof Montant)) {
            throw new TypeError('Le prix de réserve doit être un Montant ou null');
        }

        if (prixDepart.centimes <= 0) {
            throw new RangeError('Le prix de départ doit être supérieur à 0');
        }

        if (increment.centimes <= 0) {
            throw new RangeError('L\'incrément doit être supérieur à 0');
        }

        if (prixReserve !== null && prixReserve.centimes < prixDepart.centimes) {
            throw new RangeError('Le prix de réserve doit être supérieur ou égal au prix de départ');
        }

        this.#prixDepart = prixDepart;
        this.#increment = increment;
        this.#prixReserve = prixReserve;
    }

    get prixDepart() {
        return this.#prixDepart;
    }

    get increment() {
        return this.#increment;
    }

    get prixReserve() {
        return this.#prixReserve;
    }

    reserveAtteinte(montant) {
        if (!(montant instanceof Montant)) {
            throw new TypeError('Le montant à comparer doit être un Montant');
        }

        return this.#prixReserve === null || montant.superieurOuEgal(this.#prixReserve);
    }
}

module.exports = ConditionsDeVente;