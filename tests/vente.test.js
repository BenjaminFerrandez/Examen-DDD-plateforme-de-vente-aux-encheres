const { test, describe } = require("node:test");
const assert = require("node:assert/strict");

const Vente = require("../src/domain/Vente");
const Montant = require("../src/domain/Montant");
const ConditionsDeVente = require("../src/domain/ConditionsDeVente");
const PeriodeDeVente = require("../src/domain/PeriodeDeVente");
const StatutVente = require("../src/domain/StatutVente");
const { ErreurDomaine } = require("../src/domain/erreurs");

const heureEnDate = (heure) => new Date(`2026-01-15T${heure}Z`);
const OUVERTURE = heureEnDate("10:00:00");
const CLOTURE = heureEnDate("12:00:00");

const VENDEUR = "vendeur-1";
const ALICE = "acheteur-1";
const BOB = "acheteur-2";

function nouvelleVente({ prixReserve = 1500 } = {}) {
    return Vente.creer({
        id: "vente-1",
        vendeurId: VENDEUR,
        objet: "Vélo de course",
        conditions: new ConditionsDeVente({
            prixDepart: new Montant(1000),
            increment: new Montant(100),
            prixReserve: prixReserve === null ? null : new Montant(prixReserve),
        }),
        periode: new PeriodeDeVente(OUVERTURE, CLOTURE),
    });
}

function venteOuverte(options) {
    const vente = nouvelleVente(options);
    vente.ouvrir(OUVERTURE);
    return vente;
}

function etat(vente) {
    return {
        statut: vente.statut,
        nbEncheres: vente.encheres.length,
        cloture: vente.periode.cloture.getTime(),
        meilleure: vente.meilleureEnchere()?.nouveauPrix.centimes ?? null,
        resultat: vente.resultat,
    };
}

function assertRefuseSansEffet(vente, action) {
    const avant = etat(vente);
    assert.throws(action, ErreurDomaine);
    assert.deepEqual(etat(vente), avant);
}

describe("Objets-valeurs", () => {
    test("un montant doit être un entier strictement positif (en centimes)", () => {
        assert.throws(() => new Montant(0), ErreurDomaine);
        assert.throws(() => new Montant(-100), ErreurDomaine);
        assert.throws(() => new Montant(10.5), ErreurDomaine);
        assert.equal(new Montant(1).centimes, 1);
    });

    test("le prix de réserve ne peut pas être inférieur au prix de départ", () => {
        assert.throws(
            () =>
                new ConditionsDeVente({
                    prixDepart: new Montant(1000),
                    increment: new Montant(100),
                    prixReserve: new Montant(999),
                }),
            ErreurDomaine,
        );
    });

    test("le prix de réserve est facultatif et peut être égal au prix de départ", () => {
        assert.doesNotThrow(
            () => new ConditionsDeVente({ prixDepart: new Montant(1000), increment: new Montant(100), prixReserve: null }),
        );
        assert.doesNotThrow(
            () =>
                new ConditionsDeVente({
                    prixDepart: new Montant(1000),
                    increment: new Montant(100),
                    prixReserve: new Montant(1000),
                }),
        );
    });

    test("l'ouverture doit être strictement avant la clôture", () => {
        assert.throws(() => new PeriodeDeVente(CLOTURE, OUVERTURE), ErreurDomaine);
        assert.throws(() => new PeriodeDeVente(OUVERTURE, OUVERTURE), ErreurDomaine);
    });
});

describe("Création et ouverture", () => {
    test("une vente créée est CREEE, sans enchère ni résultat", () => {
        const vente = nouvelleVente();

        assert.equal(vente.statut, StatutVente.CREEE);
        assert.deepEqual(vente.encheres, []);
        assert.equal(vente.meilleureEnchere(), null);
        assert.equal(vente.resultat, null);
    });

    test("on ne peut pas ouvrir avant la date d'ouverture", () => {
        const vente = nouvelleVente();
        assertRefuseSansEffet(vente, () => vente.ouvrir(heureEnDate("09:59:59")));
        assert.equal(vente.statut, StatutVente.CREEE);
    });

    test("on peut ouvrir à partir de la date d'ouverture", () => {
        const vente = nouvelleVente();
        vente.ouvrir(OUVERTURE);
        assert.equal(vente.statut, StatutVente.OUVERTE);
    });

    test("on ne peut pas ouvrir une vente déjà ouverte", () => {
        const vente = venteOuverte();
        assertRefuseSansEffet(vente, () => vente.ouvrir(heureEnDate("10:30:00")));
    });
});

describe("Enchères", () => {
    test("on ne peut pas enchérir sur une vente qui n'est pas ouverte", () => {
        const vente = nouvelleVente();
        assertRefuseSansEffet(vente, () => vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00")));
    });

    test("une enchère pile à l'heure de clôture est refusée (période [ouverture, clôture[)", () => {
        const vente = venteOuverte();
        assertRefuseSansEffet(vente, () => vente.encherir(ALICE, new Montant(1000), CLOTURE));
    });

    test("une enchère après la clôture est refusée", () => {
        const vente = venteOuverte();
        assertRefuseSansEffet(vente, () => vente.encherir(ALICE, new Montant(1000), heureEnDate("12:30:00")));
    });

    test("le vendeur ne peut pas enchérir sur sa propre vente", () => {
        const vente = venteOuverte();
        assertRefuseSansEffet(vente, () => vente.encherir(VENDEUR, new Montant(5000), heureEnDate("10:30:00")));
    });

    test("la première enchère sous le prix de départ est refusée", () => {
        const vente = venteOuverte();
        assertRefuseSansEffet(vente, () => vente.encherir(ALICE, new Montant(999), heureEnDate("10:30:00")));
    });

    test("la première enchère au prix de départ est acceptée", () => {
        const vente = venteOuverte();

        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));

        assert.equal(vente.encheres.length, 1);
        assert.equal(vente.meilleureEnchere().acheteurId, ALICE);
        assert.equal(vente.meilleureEnchere().nouveauPrix.centimes, 1000);
    });

    test("une surenchère sans l'incrément minimal est refusée", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));

        assertRefuseSansEffet(vente, () => vente.encherir(BOB, new Montant(1099), heureEnDate("10:40:00")));
        assertRefuseSansEffet(vente, () => vente.encherir(BOB, new Montant(1000), heureEnDate("10:40:00")));
    });

    test("une surenchère égale à meilleure enchère + incrément est acceptée", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));

        vente.encherir(BOB, new Montant(1100), heureEnDate("10:40:00"));

        assert.equal(vente.encheres.length, 2);
        assert.equal(vente.meilleureEnchere().acheteurId, BOB);
        assert.equal(vente.meilleureEnchere().nouveauPrix.centimes, 1100);
    });

    test("la meilleure enchère est la dernière acceptée", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));
        vente.encherir(BOB, new Montant(1200), heureEnDate("10:40:00"));
        vente.encherir(ALICE, new Montant(1500), heureEnDate("10:50:00"));

        assert.equal(vente.meilleureEnchere().acheteurId, ALICE);
        assert.equal(vente.meilleureEnchere().nouveauPrix.centimes, 1500);
    });

    test("les enchères ne peuvent pas être modifiées depuis l'extérieur", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));

        try {
            vente.encheres.push("intrus");
        } catch {
            
        }
        try {
            vente.encheres.length = 0;
        } catch {
            
        }

        assert.equal(vente.encheres.length, 1);
    });
});

describe("Prolongation", () => {
    test("une enchère plus de 2 minutes avant la clôture ne prolonge pas", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("11:57:59"));
        assert.equal(vente.periode.cloture.getTime(), CLOTURE.getTime());
    });

    test("une enchère pile 2 minutes avant la clôture repousse la clôture de 2 minutes", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("11:58:00"));
        assert.equal(vente.periode.cloture.getTime(), heureEnDate("12:02:00").getTime());
    });

    test("la prolongation peut se répéter à partir de la nouvelle clôture", () => {
        const vente = venteOuverte();

        vente.encherir(ALICE, new Montant(1000), heureEnDate("11:59:00"));
        vente.encherir(BOB, new Montant(1100), heureEnDate("12:01:00"));

        assert.equal(vente.encheres.length, 2);
        assert.equal(vente.periode.cloture.getTime(), heureEnDate("12:04:00").getTime());
    });

    test("une enchère refusée dans les 2 dernières minutes ne prolonge pas", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("11:00:00"));

        assertRefuseSansEffet(vente, () => vente.encherir(BOB, new Montant(1050), heureEnDate("11:59:00")));
        assert.equal(vente.periode.cloture.getTime(), CLOTURE.getTime());
    });
});

describe("Annulation", () => {
    test("une vente créée peut être annulée", () => {
        const vente = nouvelleVente();
        vente.annuler(VENDEUR, heureEnDate("09:00:00"));
        assert.equal(vente.statut, StatutVente.ANNULEE);
    });

    test("une vente ouverte sans enchère peut être annulée", () => {
        const vente = venteOuverte();
        vente.annuler(VENDEUR, heureEnDate("10:30:00"));
        assert.equal(vente.statut, StatutVente.ANNULEE);
    });

    test("seul le vendeur peut annuler sa vente", () => {
        const vente = nouvelleVente();
        assertRefuseSansEffet(vente, () => vente.annuler(ALICE, heureEnDate("09:00:00")));
        assert.equal(vente.statut, StatutVente.CREEE);
    });

    test("une vente avec une enchère ne peut pas être annulée", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));

        assertRefuseSansEffet(vente, () => vente.annuler(VENDEUR, heureEnDate("10:40:00")));
        assert.equal(vente.statut, StatutVente.OUVERTE);
    });

    test("une vente clôturée ne peut pas être annulée", () => {
        const vente = venteOuverte();
        vente.cloturer(CLOTURE);
        assertRefuseSansEffet(vente, () => vente.annuler(VENDEUR, heureEnDate("12:30:00")));
    });

    test("une vente ouverte dont la date de clôture est passée doit être clôturée, pas annulée", () => {
        const vente = venteOuverte();
        assertRefuseSansEffet(vente, () => vente.annuler(VENDEUR, CLOTURE));
        assert.equal(vente.statut, StatutVente.OUVERTE);
    });

    test("une vente annulée ne peut plus rien faire (état final)", () => {
        const vente = nouvelleVente();
        vente.annuler(VENDEUR, heureEnDate("09:00:00"));

        assertRefuseSansEffet(vente, () => vente.ouvrir(OUVERTURE));
        assertRefuseSansEffet(vente, () => vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00")));
        assertRefuseSansEffet(vente, () => vente.annuler(VENDEUR, heureEnDate("10:30:00")));
        assertRefuseSansEffet(vente, () => vente.cloturer(CLOTURE));
    });
});

describe("Clôture", () => {
    test("on ne peut pas clôturer avant la date de clôture", () => {
        const vente = venteOuverte();
        assertRefuseSansEffet(vente, () => vente.cloturer(heureEnDate("11:59:59")));
    });

    test("on ne peut pas clôturer à l'ancienne date après une prolongation", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("11:59:00"));

        assertRefuseSansEffet(vente, () => vente.cloturer(CLOTURE));
    });

    test("on ne peut pas clôturer une vente qui n'a pas été ouverte", () => {
        const vente = nouvelleVente();
        assertRefuseSansEffet(vente, () => vente.cloturer(CLOTURE));
    });

    test("réserve atteinte : l'objet est attribué au meilleur enchérisseur", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));
        vente.encherir(BOB, new Montant(1600), heureEnDate("11:00:00"));

        const resultat = vente.cloturer(CLOTURE);

        assert.equal(vente.statut, StatutVente.CLOTUREE);
        assert.equal(resultat.estSansAcquereur(), false);
        assert.equal(resultat.acquereurId, BOB);
        assert.equal(resultat.montant.centimes, 1600);
        assert.equal(vente.resultat, resultat);
    });

    test("une enchère égale au prix de réserve suffit", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1500), heureEnDate("10:30:00"));

        const resultat = vente.cloturer(CLOTURE);

        assert.equal(resultat.acquereurId, ALICE);
    });

    test("réserve non atteinte : vente sans acquéreur", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1400), heureEnDate("10:30:00"));

        const resultat = vente.cloturer(CLOTURE);

        assert.equal(vente.statut, StatutVente.CLOTUREE);
        assert.equal(resultat.estSansAcquereur(), true);
    });

    test("aucune enchère : vente sans acquéreur", () => {
        const vente = venteOuverte();

        const resultat = vente.cloturer(CLOTURE);

        assert.equal(resultat.estSansAcquereur(), true);
    });

    test("sans prix de réserve, la meilleure enchère l'emporte", () => {
        const vente = venteOuverte({ prixReserve: null });
        vente.encherir(ALICE, new Montant(1000), heureEnDate("10:30:00"));

        const resultat = vente.cloturer(CLOTURE);

        assert.equal(resultat.acquereurId, ALICE);
        assert.equal(resultat.montant.centimes, 1000);
    });

    test("une vente clôturée ne peut plus rien faire (état final)", () => {
        const vente = venteOuverte();
        vente.encherir(ALICE, new Montant(1600), heureEnDate("10:30:00"));
        vente.cloturer(CLOTURE);

        assertRefuseSansEffet(vente, () => vente.ouvrir(heureEnDate("12:30:00")));
        assertRefuseSansEffet(vente, () => vente.encherir(BOB, new Montant(2000), heureEnDate("12:30:00")));
        assertRefuseSansEffet(vente, () => vente.cloturer(heureEnDate("12:30:00")));
        assertRefuseSansEffet(vente, () => vente.annuler(VENDEUR, heureEnDate("12:30:00")));
    });
});
