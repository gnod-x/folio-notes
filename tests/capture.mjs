import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('evidence', { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const report = [];
try {
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    timezoneId: 'Asia/Shanghai',
  });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4310/');
  await page.getByRole('heading', { name: '你的知识库' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [820, 1180],
    [768, 1024],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    const layout = await page.evaluate(() => ({
      viewport: innerWidth,
      scroll: document.documentElement.scrollWidth,
      cards: [...document.querySelectorAll('.pinned-grid .note-card')].map((card) => {
        const excerpt = card.querySelector('.note-excerpt').getBoundingClientRect();
        const tags = card.querySelector('.note-tags').getBoundingClientRect();
        const footer = card.querySelector('.note-card-footer').getBoundingClientRect();
        return { excerptBottom: excerpt.bottom, tagsTop: tags.top, footerTop: footer.top };
      }),
    }));
    assert.ok(layout.scroll <= width + 1);
    for (const card of layout.cards) {
      assert.ok(card.excerptBottom <= card.tagsTop + 1, 'Visible preview overlaps tags');
      assert.ok(card.excerptBottom <= card.footerTop + 1, 'Visible preview overlaps footer');
    }
    await page.screenshot({ path: `evidence/view-${width}.png`, fullPage: true });
    report.push({ width, height, overflow: false, previewOverlap: false });
    console.log('PASS: visible layout and screenshot at', width);
  }
  writeFileSync('evidence/layout.json', JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
