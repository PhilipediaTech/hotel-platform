import { mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createChangeCheck } from './watch.mjs';

/** @type {string} */
let dir;
/** @type {string} */
let file;
const SAVED = new Date('2026-12-01T10:00:00Z');

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'watch-'));
  file = path.join(dir, 'server.ts');
  writeFileSync(file, 'one');
  utimesSync(file, SAVED, SAVED);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('createChangeCheck', () => {
  it('ignores a file that was only read', () => {
    const changed = createChangeCheck([dir]);
    readFileSync(file);
    utimesSync(file, new Date(), SAVED); // the read moves only the last-access time
    expect(changed(file)).toBe(false);
  });

  it('reports a save once', () => {
    const changed = createChangeCheck([dir]);
    writeFileSync(file, 'two');
    expect(changed(file)).toBe(true);
    expect(changed(file)).toBe(false);
  });

  it('reports added and removed files', () => {
    const changed = createChangeCheck([dir]);
    const added = path.join(dir, 'new.ts');
    writeFileSync(added, 'x');
    expect(changed(added)).toBe(true);
    rmSync(file);
    expect(changed(file)).toBe(true);
  });
});
