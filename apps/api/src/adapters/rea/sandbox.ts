import { realpathSync } from 'node:fs';
import { isAbsolute, normalize, relative, resolve } from 'node:path';
import { ReaSandboxError } from './types.js';

export function validateSandboxedTargetPath(targetPath: string, allowedRoots: string[]): string {
  if (allowedRoots.length === 0) {
    throw new ReaSandboxError(
      'NO_ALLOWED_ROOTS',
      'REA_ALLOWED_ROOTS is empty. Configure at least one authorized directory before running live CLI analysis.'
    );
  }

  if (targetPath.includes('\0') || targetPath.startsWith('\\\\') || /%2e%2e/i.test(targetPath)) {
    throw new ReaSandboxError('PATH_TRAVERSAL', 'Target path contains forbidden traversal tokens.');
  }

  const normalizedInput = normalize(targetPath);
  const firstRoot = allowedRoots[0];
  const candidate = isAbsolute(normalizedInput)
    ? resolve(normalizedInput)
    : resolve(firstRoot ?? '', normalizedInput);

  let realCandidate: string;
  try {
    realCandidate = realpathSync(candidate);
  } catch {
    throw new ReaSandboxError('TARGET_NOT_FOUND', 'Target path does not exist or is unreadable.');
  }

  const isAllowed = allowedRoots.some(root => {
    try {
      const realRoot = realpathSync(resolve(root));
      const rel = relative(realRoot, realCandidate);
      return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
    } catch {
      return false;
    }
  });

  if (!isAllowed) {
    throw new ReaSandboxError(
      'PATH_OUTSIDE_ALLOWLIST',
      'Target path resolves outside REA_ALLOWED_ROOTS and was blocked by the sandbox.'
    );
  }

  return realCandidate;
}
