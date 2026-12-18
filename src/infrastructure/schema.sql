PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS utilisateurs (
    id      TEXT PRIMARY KEY,
    nom     TEXT NOT NULL,
    prenom  TEXT NOT NULL,
    email   TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS ventes (
    id             TEXT PRIMARY KEY,
    vendeur_id     TEXT NOT NULL REFERENCES utilisateurs(id),
    objet          TEXT NOT NULL,
    statut         TEXT NOT NULL DEFAULT 'CREEE'
                   CHECK (statut IN ('CREEE', 'OUVERTE', 'CLOTUREE', 'ANNULEE')),

    
    prix_depart    INTEGER NOT NULL CHECK (prix_depart > 0),
    increment      INTEGER NOT NULL CHECK (increment > 0),
    prix_reserve   INTEGER CHECK (prix_reserve IS NULL OR prix_reserve >= prix_depart),
    
    ouverture      INTEGER NOT NULL,
    cloture        INTEGER NOT NULL,

    acquereur_id   TEXT REFERENCES utilisateurs(id),
    montant_final  INTEGER CHECK (montant_final IS NULL OR montant_final > 0),

    CHECK (ouverture < cloture),
    CHECK ((acquereur_id IS NULL) = (montant_final IS NULL)),
    CHECK (acquereur_id IS NULL OR statut = 'CLOTUREE'),
    CHECK (acquereur_id IS NULL OR acquereur_id <> vendeur_id)
);

CREATE TABLE IF NOT EXISTS encheres (
    vente_id      TEXT    NOT NULL REFERENCES ventes(id) ON DELETE CASCADE,
    rang          INTEGER NOT NULL CHECK (rang >= 1),
    acheteur_id   TEXT    NOT NULL REFERENCES utilisateurs(id),
    ancien_prix   INTEGER CHECK (ancien_prix IS NULL OR ancien_prix > 0),  -- vide pour la 1re enchère
    nouveau_prix  INTEGER NOT NULL CHECK (nouveau_prix > 0),
    date          INTEGER NOT NULL,

    PRIMARY KEY (vente_id, rang),
    CHECK (ancien_prix IS NULL OR nouveau_prix > ancien_prix),
    CHECK ((rang = 1) = (ancien_prix IS NULL))
);

CREATE INDEX IF NOT EXISTS idx_ventes_vendeur    ON ventes(vendeur_id);
CREATE INDEX IF NOT EXISTS idx_encheres_acheteur ON encheres(acheteur_id);