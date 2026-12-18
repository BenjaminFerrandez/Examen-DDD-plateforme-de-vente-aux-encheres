const Montant = require('./Montant');
const { ConditionsInvalides } = require('./erreurs');

class ConditionsDeVente {
    #prixDepart;
    #increment;
    #prixReserve;

    constructor({ prixDepart, increment, prixReserve = null }) {
        if (!(prixDepart instanceof Montant)) {
            throw new TypeError('Le prix de départ doit être un Montant');
        }

        if (!(increment instanceof Montant)) {
            throw new TypeError('L\'incrément doit être un Montant');
        }

        if (prixReserve !== null && !(prixReserve instanceof Montant)) {
            throw new TypeError('Le prix de réserve doit être un Montant ou null');
        }

        if (prixReserve !== null && !prixReserve.superieurOuEgal(prixDepart)) {
            throw new ConditionsInvalides('Le prix de réserve doit être supérieur ou égal au prix de départ', {
                prixDepart: prixDepart.centimes,
                prixReserve: prixReserve.centimes,
            });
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
