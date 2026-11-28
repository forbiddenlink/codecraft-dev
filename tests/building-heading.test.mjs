import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('building heading explicitly uses the light HUD text token', () => {
  const source = readFileSync(new URL('../src/components/game/buildings/BuildingMenu.tsx', import.meta.url), 'utf8');
  assert.match(source, /<h2 className="[^"]*text-\[rgb\(var\(--text-primary\)\)\][^"]*">Buildings<\/h2>/);
});
