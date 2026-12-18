const assert = require('node:assert/strict');
const test = require('node:test');
const Montant = require('../src/domain/Montant');
const ResultatVente = require('../src/domain/ResultatVente');

test('représente une vente attribuée à un acquéreur', () => {
  const montant = new Montant(2500);
  const resultat = new ResultatVente('acheteur-1', montant);

  assert.equal(resultat.acquereurId, 'acheteur-1');
  assert.equal(resultat.montant, montant);
  assert.equal(resultat.estSansAcquereur(), false);
});

test('représente une vente sans acquéreur', () => {
  const resultat = new ResultatVente();

  assert.equal(resultat.acquereurId, null);
  assert.equal(resultat.montant, null);
  assert.equal(resultat.estSansAcquereur(), true);
});

test('refuse un résultat partiel ou des valeurs invalides', () => {
  const montant = new Montant(2500);

  assert.throws(() => new ResultatVente('acheteur-1', null), TypeError);
  assert.throws(() => new ResultatVente(null, montant), TypeError);
  assert.throws(() => new ResultatVente('', montant), TypeError);
  assert.throws(() => new ResultatVente('acheteur-1', 2500), TypeError);
});
