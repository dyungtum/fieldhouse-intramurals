import test from 'node:test';
import assert from 'node:assert/strict';
import { teamInitials, teamLogo, teamSymbol } from '../src/team-logos.js';

test('a mascot in the name picks a matching symbol', () => {
  assert.equal(teamSymbol('Harbor Wolves'), 'wolf');
  assert.equal(teamSymbol('Oak Grove Hawks 14U'), 'bird');
  assert.equal(teamSymbol('Summit Vipers'), 'snake');
  assert.equal(teamSymbol('LAKESIDE LIGHTNING'), 'bolt');
});
test('other names show their own initials, never another letter', () => {
  assert.equal(teamSymbol('Harbor Rush'), '');
  assert.match(teamLogo('Harbor Rush'), />HR<\/text>/);
  assert.equal(teamInitials('14U Metro Elite'), 'ME');
  assert.equal(teamInitials('Únete Águila'), 'ÚÁ');
});
test('every symbol draws a finished logo in the team\'s own tones', () => {
  for (const name of ['Bolts', 'Blaze', 'Storm', 'Summit', 'Comets', 'Wolves', 'Tigers', 'Bears', 'Bulldogs', 'Hawks', 'Jets', 'Rockets', 'Knights', 'Vipers', 'Kings', 'Bulls', 'Sharks', 'Waves', 'Suns', 'Hoopers']) {
    const logo = teamLogo('Harbor ' + name);
    assert.ok(teamSymbol(name), name);
    assert.doesNotMatch(logo, /="[WLMEF]"|NaN|undefined/, name);
    assert.doesNotMatch(logo, /<text/, name);
  }
});
test('a logo is stable and safe for any name', () => {
  assert.equal(teamLogo('Cedar Jets'), teamLogo('Cedar Jets'));
  for (const name of ['', '!!!', '<b>', '76', '東京 バスケ']) assert.match(teamLogo(name), /^<svg/);
});
