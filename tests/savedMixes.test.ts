import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSavedMixes, serializeSavedMixes, validSavedMix } from '../src/savedMixCodec';

test('saved mixes reject malformed or inaudible local records', () => {
  assert.deepEqual(parseSavedMixes(null), []);
  assert.throws(() => parseSavedMixes('broken'));
  assert.throws(() => parseSavedMixes(JSON.stringify([{ name: 'Quiet', layers: { rain: .5 } }, { name: 'Bad', layers: { unknown: 1 } }])));
  assert.throws(() => parseSavedMixes(JSON.stringify(Array.from({ length: 13 }, (_, i) => ({ name: `Mix ${i}`, layers: { rain: .5 } })))));
  assert.throws(() => parseSavedMixes(JSON.stringify([{ name: 'Quiet', layers: { rain: .5 } }, { name: 'quiet', layers: { wind: .5 } }])));
  assert.deepEqual(parseSavedMixes(JSON.stringify([{ name: 'Quiet', layers: { rain: .5 } }])), [{ name: 'Quiet', layers: { rain: .5 } }]);
  assert.equal(validSavedMix({ name: 'Silence', layers: { rain: 0 } }), false);
  assert.equal(validSavedMix({ name: ' Valid ', layers: { rain: .5 } }), false);
  assert.throws(() => serializeSavedMixes([{ name: 'Quiet', layers: { rain: .5 } }, { name: 'quiet', layers: { wind: .5 } }]));
});
