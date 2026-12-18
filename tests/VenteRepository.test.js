const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");

const { ouvrirBase, initialiserSchema, executerDansTransaction } = require("../src/infrastructure/db");
const VenteRepository = require("../src/infrastructure/VenteRepository");
const Vente = require("../src/domain/Vente");
const Montant = require("../src/domain/Montant");
const ConditionsDeVente = require("../src/domain/ConditionsDeVente");
const PeriodeDeVente = require("../src/domain/PeriodeDeVente");
const StatutVente = require("../src/domain/StatutVente");
const { TypeInvalide } = require("../src/domain/erreurs");

const OUVERTURE = new Date("2026-01-15T10:00:00Z");
const CLOTURE = new Date("2026-01-15T12:00:00Z");
const heureEnDate = (heure) => new Date(`2026-01-15T${heure}:00Z`);

let db;
let depot;

beforeEach(() => {
    db = ouvrirBase(":memory:");
    initialiserSchema(db);
    depot = new VenteRepository(db);

    const inserer = db.prepare("INSERT INTO utilisateurs (id, nom, prenom, email) VALUES (?, ?, ?, ?)");
    inserer.run("vendeur-1", "Martin", "Alice", "alice@exemple.fr");
    inserer.run("vendeur-2", "Durand", "Bruno", "bruno@exemple.fr");
    inserer.run("acheteur-1", "Petit", "Chloe", "chloe@exemple.fr");
    inserer.run("acheteur-2", "Moreau", "David", "david@exemple.fr");
});

afterEach(() => {
    db.close();
});

function nouvelleVente({ id = "vente-1", vendeurId = "vendeur-1", objet = "Vélo de course", prixReserve = 1500 } = {}) {
    return Vente.creer({
        id,
        vendeurId,
        objet,
        conditions: new ConditionsDeVente({
            prixDepart: new Montant(1000),
            increment: new Montant(100),
            prixReserve: prixReserve === null ? null : new Montant(prixReserve),
        }),
        periode: new PeriodeDeVente(OUVERTURE, CLOTURE),
    });
}



test("trouverParId renvoie null si la vente n'existe pas", () => {
    assert.equal(depot.trouverParId("inconnue"), null);
});

test("une vente créée puis sauvegardée est relue à l'identique", () => {
    depot.sauvegarder(nouvelleVente());

    const relue = depot.trouverParId("vente-1");

    assert.ok(relue instanceof Vente);
    assert.equal(relue.id, "vente-1");
    assert.equal(relue.vendeurId, "vendeur-1");
    assert.equal(relue.objet, "Vélo de course");
    assert.equal(relue.statut, StatutVente.CREEE);
    assert.equal(relue.conditions.prixDepart.centimes, 1000);
    assert.equal(relue.conditions.increment.centimes, 100);
    assert.equal(relue.conditions.prixReserve.centimes, 1500);
    assert.equal(relue.periode.ouverture.getTime(), OUVERTURE.getTime());
    assert.equal(relue.periode.cloture.getTime(), CLOTURE.getTime());
    assert.deepEqual(relue.encheres, []);
    assert.equal(relue.resultat, null);
});

test("une vente sans prix de réserve est relue avec une réserve nulle", () => {
    depot.sauvegarder(nouvelleVente({ prixReserve: null }));

    const relue = depot.trouverParId("vente-1");

    assert.equal(relue.conditions.prixReserve, null);
});

test("sauvegarder refuse autre chose qu'une Vente", () => {
    assert.throws(() => depot.sauvegarder({ id: "faux" }), TypeInvalide);
    assert.equal(depot.trouverToutes().length, 0);
});

test("sauvegarder échoue si le vendeur n'existe pas (clé étrangère)", () => {
    assert.throws(() => depot.sauvegarder(nouvelleVente({ vendeurId: "fantome" })));
    assert.equal(depot.trouverParId("vente-1"), null);
});



test("sauvegarder met à jour le statut et conserve les enchères dans l'ordre", () => {
    const vente = nouvelleVente();
    depot.sauvegarder(vente);

    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("10:30"));
    vente.encherir("acheteur-2", new Montant(1200), heureEnDate("11:00"));
    depot.sauvegarder(vente);

    const relue = depot.trouverParId("vente-1");

    assert.equal(relue.statut, StatutVente.OUVERTE);
    assert.equal(relue.encheres.length, 2);
    assert.equal(relue.encheres[0].acheteurId, "acheteur-1");
    assert.equal(relue.encheres[0].nouveauPrix.centimes, 1000);
    assert.equal(relue.encheres[1].acheteurId, "acheteur-2");
    assert.equal(relue.encheres[1].nouveauPrix.centimes, 1200);
    assert.equal(relue.encheres[1].date.getTime(), heureEnDate("11:00").getTime());
    assert.equal(relue.meilleureEnchere().nouveauPrix.centimes, 1200);
});

test("sauvegarder deux fois la même vente ne crée pas de doublon", () => {
    const vente = nouvelleVente();
    depot.sauvegarder(vente);
    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("10:30"));
    depot.sauvegarder(vente);
    depot.sauvegarder(vente);

    assert.equal(depot.trouverToutes().length, 1);
    assert.equal(depot.trouverParId("vente-1").encheres.length, 1);
});

test("la prolongation de la clôture est enregistrée", () => {
    const vente = nouvelleVente();
    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("11:59"));
    depot.sauvegarder(vente);

    const relue = depot.trouverParId("vente-1");

    assert.equal(relue.periode.cloture.getTime(), heureEnDate("12:01").getTime());
});

test("une vente relue reste utilisable : on peut enchérir dessus", () => {
    const vente = nouvelleVente();
    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("10:30"));
    depot.sauvegarder(vente);

    const relue = depot.trouverParId("vente-1");
    relue.encherir("acheteur-2", new Montant(1100), heureEnDate("10:45"));
    depot.sauvegarder(relue);

    assert.equal(depot.trouverParId("vente-1").encheres.length, 2);
});



test("une vente adjugée est relue avec son acquéreur et son montant", () => {
    const vente = nouvelleVente();
    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("10:30"));
    vente.encherir("acheteur-2", new Montant(1600), heureEnDate("11:00"));
    vente.cloturer(CLOTURE);
    depot.sauvegarder(vente);

    const relue = depot.trouverParId("vente-1");

    assert.equal(relue.statut, StatutVente.CLOTUREE);
    assert.equal(relue.resultat.acquereurId, "acheteur-2");
    assert.equal(relue.resultat.montant.centimes, 1600);
});

test("une vente clôturée sous la réserve est relue sans acquéreur", () => {
    const vente = nouvelleVente();
    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("10:30"));
    vente.cloturer(CLOTURE);
    depot.sauvegarder(vente);

    const relue = depot.trouverParId("vente-1");

    assert.equal(relue.statut, StatutVente.CLOTUREE);
    assert.equal(relue.resultat.estSansAcquereur(), true);
    assert.equal(relue.encheres.length, 1);
});

test("une vente annulée est relue avec le statut ANNULEE", () => {
    const vente = nouvelleVente();
    vente.annuler(heureEnDate("09:00"));
    depot.sauvegarder(vente);

    assert.equal(depot.trouverParId("vente-1").statut, StatutVente.ANNULEE);
});



test("rechercherParVendeur ne renvoie que les ventes de ce vendeur", () => {
    depot.sauvegarder(nouvelleVente({ id: "vente-1", vendeurId: "vendeur-1" }));
    depot.sauvegarder(nouvelleVente({ id: "vente-2", vendeurId: "vendeur-2" }));
    depot.sauvegarder(nouvelleVente({ id: "vente-3", vendeurId: "vendeur-1" }));

    const ids = depot.rechercherParVendeur("vendeur-1").map((v) => v.id).sort();

    assert.deepEqual(ids, ["vente-1", "vente-3"]);
});

test("rechercherParObjet trouve une partie du nom de l'objet", () => {
    depot.sauvegarder(nouvelleVente({ id: "vente-1", objet: "Vélo de course" }));
    depot.sauvegarder(nouvelleVente({ id: "vente-2", objet: "Lampe ancienne" }));

    const trouvees = depot.rechercherParObjet("course");

    assert.deepEqual(trouvees.map((v) => v.id), ["vente-1"]);
});

test("les recherches chargent aussi les enchères", () => {
    const vente = nouvelleVente();
    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("10:30"));
    depot.sauvegarder(vente);

    assert.equal(depot.trouverToutes()[0].encheres.length, 1);
    assert.equal(depot.rechercherParVendeur("vendeur-1")[0].encheres.length, 1);
    assert.equal(depot.rechercherParObjet("Vélo")[0].encheres.length, 1);
});



test("une erreur dans la transaction annule toute la sauvegarde", () => {
    const vente = nouvelleVente();
    depot.sauvegarder(vente);

    vente.ouvrir(OUVERTURE);
    vente.encherir("acheteur-1", new Montant(1000), heureEnDate("10:30"));

    assert.throws(() =>
        executerDansTransaction(db, () => {
            depot.sauvegarder(vente);
            throw new Error("panne au milieu");
        }),
    );

    const relue = depot.trouverParId("vente-1");
    assert.equal(relue.statut, StatutVente.CREEE);
    assert.equal(relue.encheres.length, 0);
});
