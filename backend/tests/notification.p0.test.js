const assert = require('assert');
const {
  normalizeNotificationChannel,
  buildNotificationEmailHtml,
} = require('../services/notificationService');

let passed = 0;
const check = (name, fn) => {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
};

check('normalizeNotificationChannel accepts valid values', () => {
  assert.strictEqual(normalizeNotificationChannel('IN_APP'), 'in_app');
  assert.strictEqual(normalizeNotificationChannel('email'), 'email');
  assert.strictEqual(normalizeNotificationChannel('both'), 'both');
});

check('normalizeNotificationChannel rejects invalid values', () => {
  assert.throws(() => normalizeNotificationChannel('sms'), /Unsupported notification channel/i);
  assert.throws(() => normalizeNotificationChannel(''), /Unsupported notification channel/i);
});

check('buildNotificationEmailHtml renders subject and CTA link', () => {
  const html = buildNotificationEmailHtml({
    subject: 'Giá vé giảm',
    body: 'Bạn nên đặt chỗ sớm.',
    ctaLabel: 'Xem chi tiết',
    ctaUrl: 'https://example.com/watch/123',
  });

  assert.match(html, /Giá vé giảm/);
  assert.match(html, /Xem chi tiết/);
  assert.match(html, /https:\/\/example\.com\/watch\/123/);
});

console.log(`\nNotification tests: ${passed} assertions run`);
if (process.exitCode) {
  console.error('FAILED');
  process.exit(1);
}
console.log('ALL PASSED');
