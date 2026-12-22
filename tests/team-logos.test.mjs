import test from 'node:test';
import assert from 'node:assert/strict';
import { teamInitials, teamLogo, teamSymbol } from '../src/team-logos.js';

test('a mascot in the name picks a matching symbol', () => {
  assert.equal(teamSymbol('Harbor Wolves'), 'paw');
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
test('a logo is stable and safe for any name', () => {
  assert.equal(teamLogo('Cedar Jets'), teamLogo('Cedar Jets'));
  for (const name of ['', '!!!', '<b>', '76', '東京 バスケ']) assert.match(teamLogo(name), /^<svg/);
});
