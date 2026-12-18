const Montant = require('./Montant');
const ConditionsDeVente = require('./ConditionsDeVente');
const PeriodeDeVente = require('./PeriodeDeVente');
const Enchere = require('./Enchere');
const ResultatVente = require('./ResultatVente');
const StatutVente = require('./StatutVente');
const {
    OuvertureImpossible,
    EnchereRefusee,
    AnnulationImpossible,
    ClotureImpossible,
} = require('./erreurs');

const CREATION_AUTORISEE = Symbol('Vente.creer');

function verifierTexte(valeur, nom) {
    if (typeof valeur !== 'string' || valeur.trim() === '') {
        throw new TypeError(`${nom} doit être une chaîne de caractères non vide`);
    }
}

function verifierDate(maintenant) {
    if (!(maintenant instanceof Date) || Number.isNaN(maintenant.getTime())) {
        throw new TypeError('maintenant doit être une date valide');
    }
}

class Vente {
    #id;
    #vendeurId;
    #objet;
    #conditions;
    #periode;
    #encheres = [];
    #statut = StatutVente.CREEE;
    #resultat = null;

    constructor(jeton, { id, vendeurId, objet, conditions, periode }) {
        if (jeton !== CREATION_AUTORISEE) {
            throw new TypeError('Utiliser Vente.creer() pour créer une vente');
        }
        this.#id = id;
        this.#vendeurId = vendeurId;
        this.#objet = objet;
        this.#conditions = conditions;
        this.#periode = periode;
    }

    static creer({ id, vendeurId, objet, conditions, periode }) {
        verifierTexte(id, "L'identifiant de la vente");
        verifierTexte(vendeurId, "L'identifiant du vendeur");
        verifierTexte(objet, "L'objet mis en vente");
        if (!(conditions instanceof ConditionsDeVente)) {
            throw new TypeError('Les conditions doivent être des ConditionsDeVente');
        }
        if (!(periode instanceof PeriodeDeVente)) {
            throw new TypeError('La période doit être une PeriodeDeVente');
        }

        return new Vente(CREATION_AUTORISEE, { id, vendeurId, objet, conditions, periode });
    }

    get id() {
        return this.#id;
    }

    get vendeurId() {
        return this.#vendeurId;
    }

    get objet() {
        return this.#objet;
    }

    get conditions() {
        return this.#conditions;
    }

    get periode() {
        return this.#periode;
    }

    get statut() {
        return this.#statut;
    }

    get resultat() {
        return this.#resultat;
    }

    get encheres() {
        return Object.freeze([...this.#encheres]);
    }

    meilleureEnchere() {
        return this.#encheres.at(-1) ?? null;
    }

    ouvrir(maintenant) {
        verifierDate(maintenant);
        StatutVente.verifierTransition(this.#statut, StatutVente.OUVERTE);
        if (maintenant < this.#periode.ouverture) {
            throw new OuvertureImpossible("La date d'ouverture n'est pas encore atteinte", {
                ouverture: this.#periode.ouverture.toISOString(),
            });
        }

        this.#statut = StatutVente.OUVERTE;
    }

    encherir(acheteurId, montant, maintenant) {
        verifierTexte(acheteurId, "L'identifiant de l'acheteur");
        if (!(montant instanceof Montant)) {
            throw new TypeError('Le montant doit être un Montant');
        }
        verifierDate(maintenant);

        if (this.#statut !== StatutVente.OUVERTE) {
            throw new EnchereRefusee(`La vente n'est pas ouverte (statut ${this.#statut})`, { statut: this.#statut });
        }
        if (!this.#periode.estOuverte(maintenant)) {
            throw new EnchereRefusee("L'enchère est hors de la période d'ouverture", {
                ouverture: this.#periode.ouverture.toISOString(),
                cloture: this.#periode.cloture.toISOString(),
            });
        }
        if (acheteurId === this.#vendeurId) {
            throw new EnchereRefusee('Le vendeur ne peut pas enchérir sur sa propre vente');
        }

        const minimum = this.#montantMinimal();
        if (!montant.superieurOuEgal(minimum)) {
            throw new EnchereRefusee(`L'enchère doit être d'au moins ${minimum.centimes} centimes`, {
                montant: montant.centimes,
                minimum: minimum.centimes,
            });
        }

        const enchere = new Enchere(acheteurId, montant, maintenant);
        const periode = this.#periode.dansLesDeuxDernieresMinutes(maintenant)
            ? this.#periode.prolonger()
            : this.#periode;

        this.#encheres.push(enchere);
        this.#periode = periode;
    }

    annuler(demandeurId, maintenant) {
        verifierTexte(demandeurId, "L'identifiant du demandeur");
        verifierDate(maintenant);
        StatutVente.verifierTransition(this.#statut, StatutVente.ANNULEE);
        if (demandeurId !== this.#vendeurId) {
            throw new AnnulationImpossible('Seul le vendeur peut annuler sa vente', { demandeurId });
        }
        if (this.#encheres.length > 0) {
            throw new AnnulationImpossible('Une enchère a déjà été acceptée', { nbEncheres: this.#encheres.length });
        }
        if (this.#statut === StatutVente.OUVERTE && maintenant >= this.#periode.cloture) {
            throw new AnnulationImpossible('La date de clôture est passée : la vente doit être clôturée', {
                cloture: this.#periode.cloture.toISOString(),
            });
        }

        this.#statut = StatutVente.ANNULEE;
    }

    cloturer(maintenant) {
        verifierDate(maintenant);
        StatutVente.verifierTransition(this.#statut, StatutVente.CLOTUREE);
        if (maintenant < this.#periode.cloture) {
            throw new ClotureImpossible("La date de clôture n'est pas encore atteinte", {
                cloture: this.#periode.cloture.toISOString(),
            });
        }

        const meilleure = this.meilleureEnchere();
        const resultat =
            meilleure && this.#conditions.reserveAtteinte(meilleure.nouveauPrix)
                ? new ResultatVente(meilleure.acheteurId, meilleure.nouveauPrix)
                : new ResultatVente();

        this.#statut = StatutVente.CLOTUREE;
        this.#resultat = resultat;
        return resultat;
    }

    #montantMinimal() {
        const meilleure = this.meilleureEnchere();
        return meilleure ? meilleure.nouveauPrix.ajouter(this.#conditions.increment) : this.#conditions.prixDepart;
    }
}

module.exports = Vente;
