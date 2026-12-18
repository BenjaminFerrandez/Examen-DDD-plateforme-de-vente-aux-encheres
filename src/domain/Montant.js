const { MontantInvalide } = require('./erreurs');

class Montant {
  #centimes;

  constructor(centimes) {
    if (!Number.isSafeInteger(centimes) || centimes <= 0) {
      throw new MontantInvalide(centimes);
    }

    this.#centimes = centimes;
  }

  get centimes() {
    return this.#centimes;
  }

  ajouter(montant) {
    if (!(montant instanceof Montant)) {
      throw new TypeError('Le montant a ajouter doit etre une instance de Montant.');
    }

    return new Montant(this.#centimes + montant.#centimes);
  }

  superieurOuEgal(montant) {
    if (!(montant instanceof Montant)) {
      throw new TypeError('La comparaison attend une instance de Montant.');
    }

    return this.#centimes >= montant.#centimes;
  }
}

module.exports = Montant;
