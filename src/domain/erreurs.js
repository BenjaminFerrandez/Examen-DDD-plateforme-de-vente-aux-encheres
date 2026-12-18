class ErreurDomaine extends Error {
    constructor(message, details = {}) {
        super(message);
        this.name = this.constructor.name;
        this.details = details;
    }
}

class TransitionInterdite extends ErreurDomaine {
    constructor(statutActuel, statutVise) {
        super(`Une vente ${statutActuel} ne peut pas passer à l'état ${statutVise}.`, { statutActuel, statutVise });
    }
}

class MontantInvalide extends ErreurDomaine {
    constructor(centimes) {
        super("Le montant doit être un entier de centimes strictement positif.", { centimes });
    }
}

class ConditionsInvalides extends ErreurDomaine {}

class PeriodeInvalide extends ErreurDomaine {}

class OuvertureImpossible extends ErreurDomaine {}

class EnchereRefusee extends ErreurDomaine {}

class AnnulationImpossible extends ErreurDomaine {}

class ClotureImpossible extends ErreurDomaine {}

module.exports = {
    ErreurDomaine,
    TypeInvalide,
    TransitionInterdite,
    MontantInvalide,
    ConditionsInvalides,
    PeriodeInvalide,
    OuvertureImpossible,
    EnchereRefusee,
    AnnulationImpossible,
    ClotureImpossible,
};
