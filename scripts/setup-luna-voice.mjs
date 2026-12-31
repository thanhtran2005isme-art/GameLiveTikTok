import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { access, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = fileURLToPath(new URL('../.luna-voice/', import.meta.url));
const installed = join(root, 'vais1000');
const upstream = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/';
const downloads = [
  ['vits-piper-vi_VN-vais1000-medium.tar.bz2', 'fa1367710767d36ed5cf13b4a449e20c35ffd12791c2e47c2e64142bfa55551a'],
  ['lexicon-vi.txt', 'c9ba2697952d3bc68d3edb4faa83e6ba93d1d7ec799ee18db1c7b89d4163cddb'],
  ['vietnamese-tn.tar.bz2', '64c95ca7fe1f1f2800bc0c03aac0c70e268f53f314ea00bc9bf6e74cf8361737'],
];
const extract = promisify(execFile);

async function install() {
  if (await access(installed).then(() => true, () => false)) {
    console.log('Giọng Lu Na đã được cài.');
    return;
  }
  await mkdir(root, { recursive: true });
  const temporary = await mkdtemp(join(root, 'install-'));
  const files = join(temporary, 'voice');
  await mkdir(files);
  try {
    const results = await Promise.allSettled(downloads.map(async ([name, expected]) => {
      const archive = join(temporary, name);
      const response = await fetch(upstream + name, { signal: AbortSignal.timeout(150_000) });
      if (!response.ok || !response.body) throw new Error(`${name}: HTTP ${response.status}`);
      await pipeline(Readable.fromWeb(response.body), createWriteStream(archive));
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(archive)) hash.update(chunk);
      if (hash.digest('hex') !== expected) throw new Error(`File tải về không khớp bản đã xác minh: ${name}`);
      if (name.endsWith('.tar.bz2')) {
        await extract('tar', ['-xf', archive, '-C', files]);
      } else {
        await rename(archive, join(files, name));
      }
    }));
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
    await rename(files, installed);
    console.log('Đã cài giọng nữ tiếng Việt VAIS1000 cho Lu Na.');
  } finally {
    await rm(temporary, { force: true, recursive: true });
  }
}

await install();
