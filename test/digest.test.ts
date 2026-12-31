import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readNight } from '../src/digest/read.js';

describe('run log reader', () => {
  it('reads 2026-10-28: 5 jobs, 1 bad line', () => {
    const night = readNight('runs', '2026-10-28')!;
    expect(night.rows.map((r) => r.job)).toEqual([
      'digest/render',
      'fixtures/refresh',
      'lane/sync',
      'notes/backup',
      'rig/rotate-logs',
    ]);
    expect(night.badLines).toBe(1);
  });

  it('shows a null owner as —', () => {
    const row = readNight('runs', '2026-10-28')!.rows.find((r) => r.job === 'digest/render')!;
    expect(row.owner).toBe('—');
  });

  it('last status wins, retries counted on their own', () => {
    const row = readNight('runs', '2026-10-28')!.rows.find((r) => r.job === 'fixtures/refresh')!;
    expect(row.last).toBe('ok');
    expect(row.retries).toBe(3);
  });

  it('a night with no file is null', () => {
    expect(readNight('runs', '1999-01-01')).toBeNull();
  });

  it('keeps a job whose owner is already written as —', () => {
    const runsDir = mkdtempSync(join(tmpdir(), 'rig-runs-'));
    writeFileSync(join(runsDir, '2026-01-04.jsonl'), '{"at":"2026-01-04T01:00:00+01:00","job":"a/job","status":"ok","owner":"—"}\n');
    expect(readNight(runsDir, '2026-01-04')!.rows.map((r) => [r.job, r.owner])).toEqual([['a/job', '—']]);
  });
});
