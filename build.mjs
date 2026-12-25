import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = (name, encoding = 'utf8') =>
  readFileSync(new URL('./src/' + name, import.meta.url), encoding);
const style = read('style.css').replace('{{COURSE}}', () => read('course.webp', 'base64'));
const app = read('app.js').replace('/* WHEEL */', () => read('wheel.js'));
const page = read('template.html')
  .replace('{{STYLE}}', () => style)
  .replace('{{THREE}}', () => read('vendor/three.js'))
  .replace('{{APP}}', () => app);

const output = new URL('./index.html', import.meta.url);
if (process.argv.includes('--check')) {
  assert.ok(readFileSync(output, 'utf8') === page, 'Run node build.mjs to update index.html');
  console.log('index.html matches the source files');
} else {
  writeFileSync(output, page);
}
