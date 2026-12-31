import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractVoiceArchive, runVoiceTar, voiceTarOptions } from './voice-archive.mjs';

test('voice installer extracts real bzip2 archive using relative paths in a directory with spaces', async () => {
  const root = await mkdtemp(join(tmpdir(), 'luna voice test '));
  const old = process.env.TAR_OPTIONS;
  try {
    process.env.TAR_OPTIONS = '--invalid-test-option';
    assert.equal(voiceTarOptions().env.TAR_OPTIONS, undefined);
    await mkdir(join(root, 'input'));
    await mkdir(join(root, 'voice'));
    await writeFile(join(root, 'input', 'tokens.txt'), 'voice fixture');
    await runVoiceTar(['-cjf', 'sample.tar.bz2', '-C', 'input', 'tokens.txt'], root);
    await extractVoiceArchive(join(root, 'sample.tar.bz2'), join(root, 'voice'));
    assert.equal(await readFile(join(root, 'voice', 'tokens.txt'), 'utf8'), 'voice fixture');
  } finally {
    if (old === undefined) delete process.env.TAR_OPTIONS;
    else process.env.TAR_OPTIONS = old;
    await rm(root, { recursive: true, force: true });
  }
});
