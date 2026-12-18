const Vente = require("../domain/Vente");
const Montant = require("../domain/Montant");
const ConditionsDeVente = require("../domain/ConditionsDeVente");
const PeriodeDeVente = require("../domain/PeriodeDeVente");
const Enchere = require("../domain/Enchere");
const ResultatVente = require("../domain/ResultatVente");
const StatutVente = require("../domain/StatutVente");
const { TypeInvalide } = require("../domain/erreurs");

class VenteRepository {
    constructor(db) {
        this.db = db;
    }

    /**
     * @param {object} ligne      
     * @param {object[]} lignesEncheres
     */

    versDomaine(ligne, lignesEncheres = []) {
        if (!ligne) {
            return null;
        }

        const conditions = new ConditionsDeVente({
            prixDepart: new Montant(ligne.prix_depart),
            increment: new Montant(ligne.increment),
            prixReserve: ligne.prix_reserve === null ? null : new Montant(ligne.prix_reserve),
        });

        const periode = new PeriodeDeVente(new Date(ligne.ouverture), new Date(ligne.cloture));

        const encheres = lignesEncheres.map(
            (ligneEnchere) =>
                new Enchere({
                    acheteurId: ligneEnchere.acheteur_id,
                    ancienPrix: ligneEnchere.ancien_prix === null ? null : new Montant(ligneEnchere.ancien_prix),
                    nouveauPrix: new Montant(ligneEnchere.nouveau_prix),
                    date: new Date(ligneEnchere.date),
                }),
        );

        let resultat = null;
        if (ligne.statut === StatutVente.CLOTUREE) {
            resultat =
                ligne.acquereur_id === null
                    ? new ResultatVente({ acquereurId: null, montant: null })
                    : new ResultatVente({
                          acquereurId: ligne.acquereur_id,
                          montant: new Montant(ligne.montant_final),
                      });
        }

        return Vente.reconstituer({
            id: ligne.id,
            vendeurId: ligne.vendeur_id,
            objet: ligne.objet,
            conditions,
            periode,
            statut: StatutVente[ligne.statut],
            encheres,
            resultat,
        });
    }


    trouverParId(id) {
        const ligne = this.db.prepare("SELECT * FROM ventes WHERE id = ?").get(id);
        if (!ligne) return null;
        return this.versDomaine(ligne, this.chargerEncheres(ligne.id));
    }

    trouverToutes() {
        return this.db
            .prepare("SELECT * FROM ventes ORDER BY id")
            .all()
            .map((ligne) => this.versDomaine(ligne, this.chargerEncheres(ligne.id)));
    }

    rechercherParVendeur(vendeurId) {
        return this.db
            .prepare("SELECT * FROM ventes WHERE vendeur_id = ? ")
            .all(vendeurId)
            .map((ligne) => this.versDomaine(ligne, this.chargerEncheres(ligne.id)));
    }

    rechercherParObjet(objet) {
        return this.db
            .prepare("SELECT * FROM ventes WHERE objet LIKE ? ORDER BY id")
            .all(`%${objet}%`)
            .map((ligne) => this.versDomaine(ligne, this.chargerEncheres(ligne.id)));
    }

    chargerEncheres(venteId) {
        return this.db
            .prepare("SELECT * FROM encheres WHERE vente_id = ? ORDER BY rang")
            .all(venteId);
    }

    sauvegarder(vente) {
        if (!(vente instanceof Vente)) {
            throw new TypeInvalide(typeof(vente));
        }

        const { conditions, periode, resultat } = vente;

        this.db.prepare(`
            INSERT INTO ventes (id, vendeur_id, objet, statut, prix_depart, increment, prix_reserve,
                                ouverture, cloture, acquereur_id, montant_final)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                statut        = excluded.statut,
                cloture       = excluded.cloture,
                acquereur_id  = excluded.acquereur_id,
                montant_final = excluded.montant_final
        `).run(
            vente.id,
            vente.vendeurId,
            vente.objet,
            vente.statut,
            conditions.prixDepart.centimes,
            conditions.increment.centimes,
            conditions.prixReserve?.centimes ?? null,
            periode.ouverture.getTime(),
            periode.cloture.getTime(),
            resultat?.acquereurId ?? null,
            resultat?.montant?.centimes ?? null,
        );

        this.db.prepare("DELETE FROM encheres WHERE vente_id = ?").run(vente.id);
        const inserer = this.db.prepare(`
            INSERT INTO encheres (vente_id, rang, acheteur_id, ancien_prix, nouveau_prix, date)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
        vente.encheres.forEach((enchere, index) => {
            inserer.run(
                vente.id,
                index + 1,
                enchere.acheteurId,
                enchere.ancienPrix?.centimes ?? null,
                enchere.nouveauPrix.centimes,
                enchere.date.getTime(),
            );
        });
    }
}

module.exports = VenteRepository;