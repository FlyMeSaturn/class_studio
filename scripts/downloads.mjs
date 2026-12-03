import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { publicRoot, resourcePaths, visibleLessons } from './catalog.mjs';

export const repository = 'FlyMeSaturn/class_studio';
const hash = value => createHash('sha256').update(value).digest('hex');

export async function readDownloadBytes(file, assetRoot = publicRoot) {
  const bytes = await readFile(path.join(assetRoot, file));
  // Standalone app downloads use identical line endings on Windows and the Linux publisher.
  return /\.html$/i.test(file) ? Buffer.from(bytes.toString('utf8').replace(/\r\n|\r|\n/g, '\r\n')) : bytes;
}

// Select attachments from the same published catalog as the site, never by scanning public/.
export function downloadResources(data) {
  const selected = new Map();
  function add(file, name) {
    if (file.download === false || selected.has(file.path)) return;
    const extension = path.extname(file.path);
    const filename = (file.downloadName || name || `${file.label}${extension}`).normalize('NFC')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '');
    selected.set(file.path, { path: file.path, name: filename, label: file.label || name || filename });
  }
  for (const item of [...visibleLessons(data), ...data.collections].filter(item => item.status === 'published')) {
    for (const file of item.files || []) {
      const name = /^lesson-plan/.test(path.basename(file.path))
        ? `수업공방_${item.title}${path.extname(file.path)}` : undefined;
      add(file, name);
    }
    for (const group of item.linkGroups || []) for (const file of group.files || []) {
      add(file, `${group.title} - ${file.label}${path.extname(file.path)}`);
    }
    for (const material of item.materials || []) add(material);
    for (const app of (item.webApps || []).filter(app => app.id)) {
      add({ path: app.path, downloadName: app.downloadName, label: app.title }, `${app.title}.html`);
      if (app.manual) add({ path: app.manual, label: `${app.title} 사용 설명서` }, `${app.title}_사용 설명서.pdf`);
    }
  }
  return [...selected.values()].sort((a, b) => a.path.localeCompare(b.path, 'en'));
}

export async function createDownloadManifest(data, assetRoot = publicRoot) {
  const files = [];
  const names = new Set();
  for (const file of downloadResources(data)) {
    const bytes = await readDownloadBytes(file.path, assetRoot);
    if (!bytes.length || bytes.length >= 2 * 1024 ** 3) throw new Error(`릴리즈 파일 크기를 확인하세요: ${file.path}`);
    // GitHub rewrites non-ASCII asset names. Keep stable ASCII names and Korean display labels.
    let name = file.path.replace(/^files\//, '').replaceAll('/', '--');
    if (names.has(name)) {
      const extension = path.extname(name);
      name = `${name.slice(0, -extension.length)}_${hash(file.path).slice(0, 10)}${extension}`;
    }
    names.add(name);
    files.push({ ...file, name, bytes: bytes.length, sha256: hash(bytes) });
  }
  // A content-specific release keeps old download links valid, including immutable releases.
  const revision = hash(JSON.stringify(files)).slice(0, 16);
  const tag = `downloads-${revision}`;
  return {
    repository, tag,
    files: files.map(file => ({ ...file,
      url: `https://github.com/${repository}/releases/download/${tag}/${encodeURIComponent(file.name)}`,
    })),
  };
}

export function siteResourcePaths(item, downloads) {
  const migrated = new Set(downloads.files.map(file => file.path));
  // PDF opening and app execution still need same-origin files. Editable originals are served by Releases.
  return resourcePaths(item).filter(file => !migrated.has(file) || /\.(pdf|html)$/i.test(file));
}
