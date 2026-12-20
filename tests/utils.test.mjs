import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreResult, progress, programDay, deadline, overdue, httpsUrl } from '../assets/js/utils.js';

test('D01: enam aspek, bobot, nilai 0/100 dan validasi', () => {
  assert.equal(scoreResult([100, 0, 100, 0, 100, 0]).total, 50);
  assert.equal(scoreResult([0, 0, 0, 0, 0, 0]).total, 0);
  assert.equal(scoreResult([100, 100, 100, 100, 100, 100]).total, 100);
  for (const values of [[1], [101, 1, 1, 1, 1, 1], [-1, 1, 1, 1, 1, 1], ['', 1, 1, 1, 1, 1], [NaN, 1, 1, 1, 1, 1]]) assert.throws(() => scoreResult(values));
});
test('D02: batas keputusan menggunakan nilai pembulatan yang sama', () => {
  for (const [score, expected] of [[85, 'Lulus tanpa revisi'], [84.9, 'Lulus dengan revisi minor'], [75, 'Lulus dengan revisi minor'], [74.9, 'Revisi mayor'], [60, 'Revisi mayor'], [59.9, 'Sempro ulang'], [84.96, 'Lulus tanpa revisi']]) assert.equal(scoreResult(Array(6).fill(score)).decision, expected);
});
test('B08: progres target ACC, bukan jumlah dokumen; nol target', () => {
  assert.deepEqual(progress([]), { approved: 0, count: 0, percent: 0 });
  assert.equal(progress(Array(13).fill({ status: 'disetujui' })).percent, 100);
  assert.equal(progress([{ status: 'disetujui' }, ...Array(12).fill({ status: 'menunggu_review' })]).percent, 8);
});
test('C01/C02: batas WIB, hari 10/11, sebelum mulai, tenggat akhir hari', () => {
  assert.equal(programDay('2026-01-01', '2026-01-09T17:00:00Z').day, 10);
  assert.equal(programDay('2026-01-01', '2026-01-10T17:00:00Z').label, 'Program selesai');
  assert.equal(programDay('2026-01-01', '2025-12-31T16:59:59Z').day, 0);
  assert.equal(deadline('2026-01-01', 10), '2026-01-10T23:59:59+07:00');
  assert.equal(overdue({ status: 'menunggu_review', due_at: '2026-01-01T23:59:59+07:00' }, '2026-01-01T17:00:00Z'), true);
  assert.equal(overdue({ status: 'disetujui', due_at: '2026-01-01T23:59:59+07:00' }, '2026-01-01T17:00:00Z'), false);
});
test('B03/C06: hanya URL HTTPS tanpa kredensial', () => {
  for (const url of ['https://docs.google.com/document/d/test', 'https://example.org/']) assert.equal(httpsUrl(url), true);
  for (const url of ['', 'javascript:alert(1)', 'http://example.org', 'https://user:pass@example.org', '<script>']) assert.equal(httpsUrl(url), false);
});
test('D02 regresi: pembulatan desimal 84.95 harus sama dengan PostgreSQL numeric', () => {
  assert.equal(scoreResult(Array(6).fill(84.95)).total, 85);
  assert.equal(scoreResult(Array(6).fill(84.949)).total, 84.9);
  assert.equal(scoreResult(Array(6).fill(74.95)).total, 75);
  assert.equal(scoreResult(Array(6).fill(59.95)).total, 60);
});
