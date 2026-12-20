import { writeFileSync, readFileSync } from 'node:fs';
import tokens from './tokens.json' with { type: 'json' };

const vars = Object.entries(tokens);
const native = { colors: {}, fontSize: {}, space: {}, radius: {}, easing: {} };
const camel = (key) => key.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
for (const [key, value] of vars) {
  const bezier = /^cubic-bezier\(([^)]+)\)$/.exec(value);
  if (bezier) native.easing[camel(key)] = bezier[1].split(',').map(Number);
  else if (value.startsWith('#')) native.colors[camel(key)] = value;
  else if (/^(text|space|radius)-/.test(key)) {
    const [group, name] = key.split('-');
    const match = /^([\d.]+)(rem|px)$/.exec(value);
    if (!match) throw Error('Expected rem or px for ' + key);
    native[group === 'text' ? 'fontSize' : group][name] = Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  }
}
function emit(file, content) {
  const path = new URL(file, import.meta.url);
  if (process.argv.includes('--check')) {
    if (readFileSync(path, 'utf8') !== content) throw Error('Run npm run tokens to refresh ' + file);
  } else writeFileSync(path, content);
}
emit(
  'tokens.css',
  '/* Generated from tokens.json */\n:root {\n' +
    vars.map(([name, value]) => '  --cc-' + name + ': ' + value + ';').join('\n') +
    '\n}\n',
);
emit(
  'index.ts',
  '// Generated from tokens.json\n' +
    Object.entries(native)
      .map(([key, values]) => 'export const ' + key + ' = ' + JSON.stringify(values, null, 2) + ' as const;')
      .join('\n') +
    '\n',
);
