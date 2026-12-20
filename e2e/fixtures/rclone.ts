import { test as base } from '@playwright/test';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

type Server = {
  url: string;
  credentials: { username: string; password: string };
  source: string;
  destination: string;
};

export const test = base.extend<{ server: Server }>({
  server: async ({ browserName }, use) => {
    const app = process.env['E2E_APP'];
    if (!app) throw new Error('Missing Playwright Angular build');
    const root = await mkdtemp(
      join(tmpdir(), 'rclone-explorer-' + browserName + '-'),
    );
    const source = join(root, 'backend-a');
    const destination = join(root, 'backend-b');
    const config = join(root, 'rclone.conf');
    const credentials = { username: 'playwright', password: randomUUID() };
    try {
      await mkdir(source);
      await mkdir(destination);
      await writeFile(
        config,
        [
          '[pseudo-backend-a]',
          'type = alias',
          'remote = ' + source,
          '',
          '[pseudo-backend-b]',
          'type = alias',
          'remote = ' + destination,
          '',
        ].join('\n'),
      );

      // Environment-defined remotes and RC options would otherwise bypass --config.
      const env = Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !/^RCLONE_/i.test(key)),
      );
      const child = spawn(
        process.platform === 'win32' ? 'rclone.exe' : 'rclone',
        [
          'rcd',
          '--config',
          config,
          '--rc-addr',
          '127.0.0.1:0',
          '--rc-files',
          app,
          '--rc-serve',
        ],
        {
          cwd: root,
          env: {
            ...env,
            RCLONE_RC_USER: credentials.username,
            RCLONE_RC_PASS: credentials.password,
          },
          stdio: ['ignore', 'ignore', 'pipe'],
          windowsHide: true,
        },
      );
      const closed = new Promise<void>((resolve) =>
        child.once('close', () => resolve()),
      );
      try {
        const url = await new Promise<string>((resolve, reject) => {
          let log = '';
          const timer = setTimeout(() => {
            reject(new Error('rclone startup timed out: ' + log));
          }, 10000);
          child.once('error', reject);
          child.once('close', () => {
            clearTimeout(timer);
            reject(new Error('rclone exited during startup: ' + log));
          });
          createInterface({ input: child.stderr }).on('line', (line) => {
            log += line + '\n';
            const address = line.match(/http:\/\/127\.0\.0\.1:\d+/);
            if (address) {
              clearTimeout(timer);
              resolve(address[0]);
            }
          });
        });
        await use({ url, credentials, source, destination });
      } finally {
        child.kill();
        await closed;
      }
    } finally {
      await rm(root, { recursive: true, force: true, maxRetries: 3 });
    }
  },
  baseURL: async ({ server }, use) => use(server.url),
  httpCredentials: async ({ server }, use) =>
    use({ ...server.credentials, origin: server.url }),
});
