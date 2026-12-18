const { TransitionInterdite } = require("./erreurs");

const CREEE = "CREEE";
const OUVERTE = "OUVERTE";
const CLOTUREE = "CLOTUREE";
const ANNULEE = "ANNULEE";

const TRANSITIONS = Object.freeze({
    [CREEE]: Object.freeze([OUVERTE, ANNULEE]),
    [OUVERTE]: Object.freeze([CLOTUREE, ANNULEE]),
    [CLOTUREE]: Object.freeze([]),
    [ANNULEE]: Object.freeze([]),
});

function peutPasser(actuel, vise) {
    return TRANSITIONS[actuel]?.includes(vise) ?? false;
}

function verifierTransition(actuel, vise) {
    if (!peutPasser(actuel, vise)) {
        throw new TransitionInterdite(actuel, vise);
    }
    return vise;
}

function estFinal(statut) {
    return TRANSITIONS[statut]?.length === 0;
}

module.exports = Object.freeze({
    CREEE,
    OUVERTE,
    CLOTUREE,
    ANNULEE,
    peutPasser,
    verifierTransition,
    estFinal,
});
