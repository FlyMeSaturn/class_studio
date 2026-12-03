import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { downloadResources, createDownloadManifest, readDownloadBytes, siteResourcePaths } from '../scripts/downloads.mjs';

const fixture = () => ({
  parts: [{ id: 'inquiry' }],
  lessons: [{ id: 'sample', title: '수업', part: 'inquiry', order: 1, status: 'published',
    files: [{ path: 'files/lesson-plan.hwpx', label: '지도안' },
      { path: 'files/private.pdf', label: '보기 전용', download: false }],
    materials: [{ path: 'files/slides.pptx', pdf: 'files/slides.pdf', pages: [], label: 'PPT', downloadName: '수업 PPT.pptx' }],
    webApps: [{ id: 'demo', path: 'files/demo.html', title: '앱', manual: 'files/manual.pdf', manualPages: [] }],
    linkGroups: [{ title: '활동지', files: [{ path: 'files/worksheet.hwpx', label: '학생용' }] }],
  }, { id: 'draft', status: 'draft', files: [{ path: 'files/draft.hwpx', label: '초안' }] }],
  collections: [{ year: 2026, title: '자료집', status: 'published', cover: 'files/cover.webp',
    files: [{ path: 'files/book.pdf', label: '자료집', downloadName: '2026 자료집.pdf' }] }],
});

test('release selection covers download entry points and excludes drafts and view-only files', () => {
  const files = downloadResources(fixture());
  assert.equal(files.length, 6);
  assert.ok(files.some(f => f.path === 'files/demo.html'));
  assert.ok(files.some(f => f.path === 'files/manual.pdf'));
  assert.ok(!files.some(f => /private|draft|slides\.pdf|cover/.test(f.path)));
});

test('Pages keeps inline PDF, app and preview files while excluding editable downloads', () => {
  const data = fixture();
  const downloads = { files: downloadResources(data) };
  assert.deepEqual(siteResourcePaths(data.lessons[0], downloads).sort(),
    ['files/demo.html', 'files/manual.pdf', 'files/private.pdf', 'files/slides.pdf']);
  assert.deepEqual(siteResourcePaths(data.collections[0], downloads), ['files/book.pdf', 'files/cover.webp']);
});

test('content revisions preserve old release links and normalize Korean download names safely', async () => {
  const assetRoot = await mkdtemp(path.join(os.tmpdir(), 'class-studio-downloads-'));
  try {
    await mkdir(path.join(assetRoot, 'files'));
    const data = fixture();
    data.lessons[0].materials[0].downloadName = 'same.hwpx';
    data.lessons[0].files[0].downloadName = 'same.hwpx';
    for (const file of downloadResources(data)) await writeFile(path.join(assetRoot, file.path), file.path);
    const first = await createDownloadManifest(data, assetRoot);
    assert.equal(new Set(first.files.map(f => f.name)).size, first.files.length);
    assert.ok(first.files.every(f => /^[a-zA-Z0-9_.-]+$/.test(f.name)));
    assert.ok(first.files.every(f => new URL(f.url).hostname === 'github.com' && f.bytes > 0 && f.sha256.length === 64));
    data.lessons[0].overview = '설명만 수정';
    assert.deepEqual(await createDownloadManifest(data, assetRoot), first);
    await writeFile(path.join(assetRoot, 'files/book.pdf'), 'new edition');
    const second = await createDownloadManifest(data, assetRoot);
    assert.notEqual(second.tag, first.tag);
    assert.notEqual(second.files.find(f => f.path === 'files/book.pdf').url, first.files.find(f => f.path === 'files/book.pdf').url);
  } finally {
    await rm(assetRoot, { recursive: true, force: true });
  }
});

test('app download bytes are identical after Windows or Linux checkouts; binary originals are preserved', async () => {
  const assetRoot = await mkdtemp(path.join(os.tmpdir(), 'class-studio-download-bytes-'));
  try {
    await writeFile(path.join(assetRoot, 'app.html'), '<html>\r\n앱\r\n</html>');
    const windows = await readDownloadBytes('app.html', assetRoot);
    await writeFile(path.join(assetRoot, 'app.html'), '<html>\n앱\n</html>');
    assert.deepEqual(await readDownloadBytes('app.html', assetRoot), windows);
    const binary = Buffer.from([0, 10, 13, 255, 128]);
    await writeFile(path.join(assetRoot, 'original.pdf'), binary);
    assert.deepEqual(await readDownloadBytes('original.pdf', assetRoot), binary);
  } finally { await rm(assetRoot, { recursive: true, force: true }); }
});
