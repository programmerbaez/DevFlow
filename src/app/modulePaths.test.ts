import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('portable TypeScript module paths', () => {
  it('does not have extensionless imports that collide on case-insensitive filesystems', () => {
    const root = new URL('../', import.meta.url);
    const modules = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((path) => /\.tsx?$/.test(path));
    const seen = new Map<string, string>();
    const collisions: string[] = [];
    for (const path of modules) {
      const key = path.replace(/\\/g, '/').replace(/\.tsx?$/, '').toLowerCase();
      const previous = seen.get(key);
      if (previous) collisions.push(`${previous} / ${path}`);
      else seen.set(key, path);
    }
    expect(collisions).toEqual([]);
  });
});
