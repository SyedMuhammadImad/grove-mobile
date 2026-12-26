import assert from 'node:assert/strict';
import test from 'node:test';
import { TRANSLATIONS, translateText, validLanguage } from '../src/languages';

test('interface translations cover current high-visibility controls in both languages', () => {
  for (const locale of ['es', 'ur'] as const) {
    for (const label of ['Focus routines', 'Save current mix', 'Start breathing guide', 'Screen-time perspective', 'Choose usage access in Settings', 'Pomodoro rhythm']) {
      assert.notEqual(translateText(label, locale), label, `${locale}: ${label}`);
    }
    assert.equal(translateText('constructor', locale), 'constructor');
    assert.equal(translateText('__proto__', locale), '__proto__');
    assert.equal(translateText('my private note', locale), 'my private note');
    assert.equal(translateText('  Focus routines  ', locale), `  ${TRANSLATIONS[locale]['Focus routines']}  `);
  }
  assert.equal(validLanguage('fr'), false);
});
