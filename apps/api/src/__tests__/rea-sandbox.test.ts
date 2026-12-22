import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { validateSandboxedTargetPath } from '../adapters/rea/sandbox.js';
import { ReaSandboxError } from '../adapters/rea/types.js';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'jarvis-rea-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('REA sandbox path validation', () => {
  it('rejects requests when REA_ALLOWED_ROOTS is empty', () => {
    expect(() => validateSandboxedTargetPath('./app', [])).toThrow(ReaSandboxError);
  });

  it('allows a file strictly inside an allowlisted root', () => {
    const root = createTempDir();
    const target = join(root, 'index.js');
    writeFileSync(target, 'console.log("ok")');

    expect(validateSandboxedTargetPath(target, [root])).toBe(target);
  });

  it('blocks traversal outside the allowlisted root', () => {
    const allowed = createTempDir();
    const secret = createTempDir();
    const outsideFile = join(secret, 'secret.txt');
    writeFileSync(outsideFile, 'top-secret');

    expect(() => validateSandboxedTargetPath(outsideFile, [allowed])).toThrow(
      /outside REA_ALLOWED_ROOTS/
    );
  });

  it('blocks encoded traversal tokens and null bytes', () => {
    const allowed = createTempDir();
    expect(() => validateSandboxedTargetPath('%2e%2e/etc/passwd', [allowed])).toThrow(
      ReaSandboxError
    );
    expect(() => validateSandboxedTargetPath('app\0.js', [allowed])).toThrow(ReaSandboxError);
  });
});
