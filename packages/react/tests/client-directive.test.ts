import {expect, it} from 'bun:test';
import {readFileSync} from 'node:fs';

for (const entry of ['index', 'hooks', 'sortable']) {
  it.each(['js', 'cjs'])(`preserves 'use client' in ${entry}.%s`, (format) => {
    const url = new URL(`../${entry}.${format}`, import.meta.url);
    const code = readFileSync(url, 'utf8');

    expect(code).toMatch(/^(?:['"]use strict['"];\s*)?['"]use client['"];/);
  });
}
