// 보기 화면 시험: node test/e2e-view.mjs — pdf.js 숨은 캔버스가 화면을 밀어내지 않는지 (1.7.3)
import fs from 'fs';
import os from 'os';
import path from 'path';
import assert from 'assert/strict';
import { _electron as electron } from 'playwright-core';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { PDFDocument, StandardFonts } = require('pdf-lib');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdftool-view-'));
const d = await PDFDocument.create();
const f = await d.embedFont(StandardFonts.Helvetica);
for (let i = 0; i < 3; i++) d.addPage([595, 842]).drawText(`page ${i + 1} text`, { x: 60, y: 760, size: 32, font: f });
const pdf = path.join(dir, 'view.pdf');
fs.writeFileSync(pdf, await d.save());

const app = await electron.launch({ args: ['.', `--user-data-dir=${path.join(dir, 'ud')}`, '--view', pdf] });
try {
  const win = await app.firstWindow();
  await win.waitForSelector('.hiddenCanvasElement', { state: 'attached', timeout: 15000 }); // 이 캔버스가 생겨야 뜻있는 시험
  const m = await win.evaluate(() => ({
    canvas: [...document.querySelectorAll('.hiddenCanvasElement')].map((e) => getComputedStyle(e).display),
    body: document.querySelector('.body').getBoundingClientRect().height,
    view: document.querySelector('.vscroll').getBoundingClientRect().height,
    inner: innerHeight,
  }));
  console.log(m);
  assert.ok(m.canvas.every((x) => x === 'none'));
  assert.ok(m.body > m.inner - 60 && m.view > m.inner / 2);
  console.log('✓ 보기 화면이 가려지지 않음');
} finally { await app.close(); }
