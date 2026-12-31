import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { basename, delimiter, dirname, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';

const execute = promisify(execFile);

export function voiceTarOptions() {
  const env = { ...process.env };
  // Do not inherit earlier manual workarounds or tar flags.
  for (const key of Object.keys(env)) if (key.toUpperCase() === 'TAR_OPTIONS') delete env[key];
  let command = 'tar';
  if (process.platform === 'win32') {
    const roots = [process.env.ProgramFiles, process.env.ProgramW6432,
      process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean);
    const gitBin = roots.map(root => join(root, 'Git', 'usr', 'bin'))
      .find(bin => existsSync(join(bin, 'tar.exe')) && existsSync(join(bin, 'bzip2.exe')));
    if (gitBin) {
      command = join(gitBin, 'tar.exe');
      const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') ?? 'Path';
      const old = env[pathKey] ?? '';
      for (const key of Object.keys(env)) if (key.toLowerCase() === 'path') delete env[key];
      env[pathKey] = gitBin + delimiter + old;
    }
  }
  return { command, env };
}

export async function runVoiceTar(args, cwd) {
  const { command, env } = voiceTarOptions();
  try {
    return await execute(command, args, { cwd, env, windowsHide: true });
  } catch (cause) {
    throw new Error('Voice archive tar failed using ' + command + ': ' + (cause.stderr || cause.message) +
      (process.platform === 'win32' ? '\nUse Git for Windows with tar.exe and bzip2.exe installed.' : ''), { cause });
  }
}

export async function extractVoiceArchive(archive, destination) {
  const source = resolve(archive);
  const cwd = dirname(source);
  // Native Node sets cwd. GNU tar receives no drive letters or backslashes.
  const target = relative(cwd, resolve(destination)).replace(/\\/g, '/') || '.';
  await runVoiceTar(['-xf', basename(source), '-C', target], cwd);
}
