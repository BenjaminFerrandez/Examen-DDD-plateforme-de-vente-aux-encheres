class ErreurDomaine extends Error {
    constructor(message, details = {}) {
        super(message);
        this.name = this.constructor.name;
        this.details = details;
    }
}

class TypeInvalide extends ErreurDomaine {
    constructor(details, message = "Le champs renseigné n'est pas du type demandé.") {
        super(message, details)
    }
}

class TransitionInterdite extends ErreurDomaine {
    constructor(statutActuel, statutVise) {
        super(`Une vente ${statutActuel} ne peut pas passer à l'état ${statutVise}.`, { statutActuel, statutVise });
    }
}

module.exports = { ErreurDomaine, TypeInvalide, TransitionInterdite };
