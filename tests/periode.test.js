const assert = require('node:assert/strict');
const test = require('node:test');
const PeriodeDeVente = require('../src/domain/PeriodeDeVente');
const { PeriodeInvalide } = require('../src/domain/erreurs');

const ouverture = new Date('2026-12-18T10:00:00.000Z');
const cloture = new Date('2026-12-18T11:00:00.000Z');

test('refuse les dates invalides et une période sans durée positive', () => {
  assert.throws(
    () => new PeriodeDeVente('2026-12-18T10:00:00.000Z', cloture),
    TypeError,
  );
  assert.throws(
    () => new PeriodeDeVente(new Date(Number.NaN), cloture),
    PeriodeInvalide,
  );
  assert.throws(
    () => new PeriodeDeVente(ouverture, ouverture),
    PeriodeInvalide,
  );
  assert.throws(
    () => new PeriodeDeVente(cloture, ouverture),
    PeriodeInvalide,
  );
});

test('inclut la date d’ouverture et exclut la date de clôture', () => {
  const periode = new PeriodeDeVente(ouverture, cloture);

  assert.equal(periode.estOuverte(new Date(ouverture.getTime() - 1)), false);
  assert.equal(periode.estOuverte(ouverture), true);
  assert.equal(periode.estOuverte(new Date(cloture.getTime() - 1)), true);
  assert.equal(periode.estOuverte(cloture), false);
});

test('détecte précisément la fenêtre des deux dernières minutes', () => {
  const periode = new PeriodeDeVente(ouverture, cloture);
  const debutFenetre = new Date(cloture.getTime() - 2 * 60 * 1000);

  assert.equal(
    periode.dansLesDeuxDernieresMinutes(new Date(debutFenetre.getTime() - 1)),
    false,
  );
  assert.equal(periode.dansLesDeuxDernieresMinutes(debutFenetre), true);
  assert.equal(
    periode.dansLesDeuxDernieresMinutes(new Date(cloture.getTime() - 1)),
    true,
  );
  assert.equal(periode.dansLesDeuxDernieresMinutes(cloture), false);
});

test('prolonge de deux minutes sans modifier la période d’origine', () => {
  const periode = new PeriodeDeVente(ouverture, cloture);
  const periodeProlongee = periode.prolonger();

  assert.notEqual(periodeProlongee, periode);
  assert.equal(periodeProlongee.ouverture.getTime(), ouverture.getTime());
  assert.equal(periodeProlongee.cloture.getTime(), cloture.getTime() + 120_000);
  assert.equal(periode.cloture.getTime(), cloture.getTime());

  const nouvelleFenetre = periodeProlongee.dansLesDeuxDernieresMinutes(cloture);
  assert.equal(nouvelleFenetre, true);
});
