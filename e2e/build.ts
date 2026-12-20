import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Let rcd serve the embedded build and the real API from the same origin.
export default function build() {
  mkdirSync('tmp', { recursive: true });
  const output = mkdtempSync(join('tmp', 'playwright-'));
  const cleanup = () =>
    rmSync(output, { recursive: true, force: true, maxRetries: 3 });
  try {
    execFileSync(
      process.execPath,
      [
        'node_modules/@angular/cli/bin/ng.js',
        'build',
        '--configuration=development,no-localize,embed',
        '--output-path',
        output,
        '--no-progress',
      ],
      { stdio: 'inherit' },
    );
    process.env['E2E_APP'] = resolve(output, 'browser');
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
