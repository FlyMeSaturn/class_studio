import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { validateAnalytics, analyticsTag } from '../scripts/analytics.mjs';

const active = { measurementId: 'G-TEST123456' };
function browser(origin = 'https://flymesaturn.github.io', pathname = '/class_studio/library/', referrer = '') {
  const scripts = [];
  const context = {
    URL,
    window: { location: { origin, pathname, search: '?v=cache&private=value', hash: '#private' } },
    document: { referrer, createElement: () => ({}), head: { appendChild: tag => scripts.push(tag) } },
  };
  return { context, scripts };
}
const snippet = () => analyticsTag(active).replace(/^<script[^>]*>\n/, '').replace(/\n<\/script>$/, '');

test('tracking stays absent until a real measurement ID is configured; malformed IDs fail', () => {
  assert.equal(analyticsTag({ measurementId: null }), '');
  for (const config of [null, {}, [], { measurementId: '' }, { measurementId: 'G-<script>' }, { measurementId: 'g-test123456' }]) {
    assert.throws(() => validateAnalytics(config));
  }
});

test('a production page records one page view, strips URL details and disables advertising signals', () => {
  const { context, scripts } = browser(undefined, undefined, 'https://example.com/private/path?token=private#secret');
  vm.runInNewContext(snippet(), context);
  const configs = context.window.dataLayer.map(entry => Array.from(entry)).filter(entry => entry[0] === 'config');
  assert.equal(configs.length, 1);
  assert.equal(configs[0][1], active.measurementId);
  const options = configs[0][2];
  assert.equal(options.page_location, 'https://flymesaturn.github.io/class_studio/library/');
  assert.equal(options.page_referrer, 'https://example.com/');
  assert.equal(options.allow_google_signals, false);
  assert.equal(options.allow_ad_personalization_signals, false);
  assert.equal(options.cookie_path, '/class_studio/');
  assert.equal(options.send_page_view, true);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-TEST123456');
  vm.runInNewContext(snippet(), context);
  assert.equal(context.window.dataLayer.length, 2);
  assert.equal(scripts.length, 1);
});

test('local previews and other GitHub projects never load Google tracking', () => {
  for (const [origin, pathname] of [
    ['http://127.0.0.1:4173', '/class_studio/'],
    ['https://flymesaturn.github.io', '/different-project/'],
  ]) {
    const { context, scripts } = browser(origin, pathname);
    vm.runInNewContext(snippet(), context);
    assert.equal(context.window.dataLayer, undefined);
    assert.equal(scripts.length, 0);
  }
});

test('internal referral paths are preserved without query strings or fragments', () => {
  const { context } = browser(undefined, undefined, 'https://flymesaturn.github.io/class_studio/?v=old#inquiry');
  vm.runInNewContext(snippet(), context);
  assert.equal(context.window.dataLayer[1][2].page_referrer, 'https://flymesaturn.github.io/class_studio/');
});

test('a visitor opt-out prevents loading Google or queuing page views', () => {
  const { context, scripts } = browser();
  context.window.localStorage = { getItem: key => key === 'class_studio_analytics_disabled' ? 'true' : null };
  vm.runInNewContext(snippet(), context);
  assert.equal(context.window.dataLayer, undefined);
  assert.equal(scripts.length, 0);
});
