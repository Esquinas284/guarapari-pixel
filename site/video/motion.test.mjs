import test from 'node:test';
import assert from 'node:assert/strict';
import { createCameraTrack, entrance, actions } from './motion.js';

const places = { a: { x: 0, y: 0 }, b: { x: 10, y: 5 } };
test('câmera segue linearmente e herda zoom entre planos no mesmo local', () => {
  const track = createCameraTrack([[0, 1, 'a', 'a', 5, 6], [1, 2, 'a', 'a', 5, 6], [2, 3, 'a', 'b', 4, 5]], places);
  assert.equal(track.shots[1].z0, 6);
  assert.equal(track.shots[1].z1, 7);
  assert.ok(Math.abs(track.at(1).z - track.at(0.999999).z) < 0.00001);
  assert.equal(track.at(2.5).x, 5);
});
test('punch é opcional e limitado; zoom reverso falha antes de renderizar', () => {
  assert.throws(() => createCameraTrack([[0, 1, 'a', 'a', 6, 5]], places), /reverte o zoom/);
  assert.throws(() => createCameraTrack([[0, 1, 'a', 'a', 5, 6]], places, { punches: [0, .1, .2, .3, .4] }), /limite 4/);
  const track = createCameraTrack([[0, 1, 'a', 'a', 5, 6]], places, { punches: [.5] });
  assert.equal(track.at(.4).z, createCameraTrack([[0, 1, 'a', 'a', 5, 6]], places).at(.4).z);
  assert.ok(track.at(.5).z > createCameraTrack([[0, 1, 'a', 'a', 5, 6]], places).at(.5).z);
});
test('entrada comum não passa do tamanho final e ações têm extremos estáveis', () => {
  assert.equal(entrance(1, 0), 1);
  assert.equal(entrance(0.08, 0), 0.5);
  assert.ok(entrance(0.12, 0, { pop: true }) > 1);
  assert.deepEqual(actions.walk(places.a, places.b, 1, 0, 2).x, 5);
  assert.equal(actions.godzillaSad(10, 10, 2, 1).sad, 1);
  assert.equal(actions.cheer(10, 10, 2, 1).y, 10); // comemoração termina, sem pulso infinito
});
