import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function runGit(args) {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 1500,
    }).trim();
  } catch {
    return null;
  }
}

function readGitHeadFiles() {
  try {
    const gitDir = path.join(ROOT, '.git');
    if (!fs.existsSync(gitDir)) return null;
    const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    if (head.startsWith('ref:')) {
      const ref = head.slice(4).trim();
      const branch = ref.replace(/^refs\/heads\//, '') || ref;
      const refPath = path.join(gitDir, ...ref.split('/'));
      const sha = fs.existsSync(refPath) ? fs.readFileSync(refPath, 'utf8').trim() : null;
      return { branch, commit: sha };
    }
    return { branch: 'detached', commit: head };
  } catch {
    return null;
  }
}

function readBuildInfoFile() {
  const candidates = [
    path.join(ROOT, 'public', 'build-info.json'),
    path.join(ROOT, 'build-info.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (data?.branch || data?.commit || data?.short) return data;
    } catch {
      // ignore
    }
  }
  return null;
}

/**
 * Resolves branch + commit for the bottom-right debug badge.
 * Prefers live git, then .git files, env, then public/build-info.json (Docker builds).
 */
export function getGitDebugInfo() {
  const fromEnv = {
    branch: process.env.GIT_BRANCH || process.env.BRANCH_NAME || null,
    commit: process.env.GIT_COMMIT || process.env.SOURCE_COMMIT || process.env.COMMIT_SHA || null,
  };
  const baked = readBuildInfoFile();

  const branch =
    runGit(['rev-parse', '--abbrev-ref', 'HEAD']) || fromEnv.branch || baked?.branch || null;
  const commitFull =
    runGit(['rev-parse', 'HEAD']) || fromEnv.commit || baked?.commit || null;
  const fromFiles = !branch || !commitFull ? readGitHeadFiles() : null;

  const resolvedBranch = branch || fromFiles?.branch || 'unknown';
  const resolvedCommit = commitFull || fromFiles?.commit || 'unknown';
  const short = resolvedCommit === 'unknown' ? 'unknown' : resolvedCommit.slice(0, 7);
  const dirty = Boolean(runGit(['status', '--porcelain']));

  return {
    branch: resolvedBranch,
    commit: resolvedCommit,
    short,
    dirty,
    label: `${resolvedBranch}@${short}${dirty ? '*' : ''}`,
  };
}
