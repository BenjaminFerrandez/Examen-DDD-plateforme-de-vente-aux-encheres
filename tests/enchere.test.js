const assert = require('node:assert/strict');
const test = require('node:test');
const Enchere = require('../src/domain/Enchere');
const Montant = require('../src/domain/Montant');

test('construit une enchère et expose ses valeurs', () => {
  const date = new Date('2026-12-18T10:30:00.000Z');
  const montant = new Montant(1250);
  const enchere = new Enchere('acheteur-1', montant, date);

  assert.equal(enchere.acheteurId, 'acheteur-1');
  assert.equal(enchere.nouveauPrix, montant);
  assert.equal(enchere.date.getTime(), date.getTime());
});

test('refuse un identifiant, un montant ou une date invalide', () => {
  const montant = new Montant(1250);
  const date = new Date('2026-12-18T10:30:00.000Z');

  assert.throws(() => new Enchere('', montant, date), TypeError);
  assert.throws(() => new Enchere('acheteur-1', 1250, date), TypeError);
  assert.throws(() => new Enchere('acheteur-1', montant, new Date(Number.NaN)), TypeError);
});

test('copie la date reçue et la date retournée par son getter', () => {
  const date = new Date('2026-12-18T10:30:00.000Z');
  const enchere = new Enchere('acheteur-1', new Montant(1250), date);
  const instantInitial = date.getTime();

  date.setFullYear(2030);
  assert.equal(enchere.date.getTime(), instantInitial);

  const dateLue = enchere.date;
  dateLue.setFullYear(2040);
  assert.equal(enchere.date.getTime(), instantInitial);
});
