class Montant {
  #centimes;

  constructor(centimes) {
    if (!Number.isSafeInteger(centimes) || centimes < 0) {
      throw new RangeError('Le montant doit etre un entier positif ou nul en centimes.');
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