const { PeriodeInvalide } = require('./erreurs');

class PeriodeDeVente {
    #ouverture;
    #cloture;

    constructor(ouverture, cloture) {
        if (!(ouverture instanceof Date)) {
            throw new TypeError('La date d\'ouverture doit être une date');
        }
        if (!(cloture instanceof Date)) {
            throw new TypeError('La date de cloture doit être une date');
        }
        if (Number.isNaN(ouverture.getTime()) || Number.isNaN(cloture.getTime())) {
            throw new PeriodeInvalide('Les dates de la période doivent être valides');
        }
        if (ouverture.getTime() >= cloture.getTime()) {
            throw new PeriodeInvalide('La date de cloture doit être postérieure à la date d\'ouverture', {
                ouverture: ouverture.toISOString(),
                cloture: cloture.toISOString(),
            });
        }

        this.#ouverture = new Date(ouverture.getTime());
        this.#cloture = new Date(cloture.getTime());
    }

    get ouverture() {
        return new Date(this.#ouverture.getTime());
    }

    get cloture() {
        return new Date(this.#cloture.getTime());
    }

    estOuverte(maintenant = new Date()) {
        if (!(maintenant instanceof Date) || Number.isNaN(maintenant.getTime())) {
            throw new TypeError('La date de référence doit être une date valide');
        }

        return maintenant.getTime() >= this.#ouverture.getTime() && maintenant.getTime() < this.#cloture.getTime();
    }

    dansLesDeuxDernieresMinutes(maintenant = new Date()) {
        if (!(maintenant instanceof Date) || Number.isNaN(maintenant.getTime())) {
            throw new TypeError('La date de référence doit être une date valide');
        }

        // La fenêtre commence deux minutes avant la clôture actuelle.
        // La clôture est exclue : à cet instant, la vente n'est plus ouverte.
        const debutFenetre = this.#cloture.getTime() - 2 * 60 * 1000;
        const instant = maintenant.getTime();
        return instant >= this.#ouverture.getTime() && instant >= debutFenetre && instant < this.#cloture.getTime();
    }

    prolonger() {
        const nouvelleCloture = new Date(this.#cloture.getTime() + 2 * 60 * 1000);
        return new PeriodeDeVente(this.#ouverture, nouvelleCloture);
    }
}

module.exports = PeriodeDeVente;