import { expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { choose, test } from './fixtures';

test('copies files and folders between aliases and consumes the clipboard once', async ({
  explorer,
  server,
}) => {
  const right = await explorer.split();
  await explorer.select('file.txt').check();
  await explorer.select('folder-1').check();
  await explorer.button('Copy').click();
  await expect(right.root.getByRole('status')).toContainText(
    'pseudo-backend-a',
  );
  await right.button('Paste Here').click();
  await expect(right.button('Paste Here')).toHaveCount(0);

  // RC submits separate asynchronous jobs. Wait for real data before refreshing.
  for (const name of [
    'file.txt',
    'folder-1/file-1.txt',
    'folder-1/file-2.jpg',
  ]) {
    const original = await readFile(join(server.source, name), 'utf8');
    await expect
      .poll(() =>
        readFile(join(server.destination, name), 'utf8').catch(() => null),
      )
      .toBe(original);
  }
  await right.button('Refresh').click();
  await expect(right.button('folder-1')).toBeVisible();
  await expect(right.button('file.txt')).toBeVisible();
  await expect(explorer.select('file.txt')).toBeChecked();
});

test('moves a file into a subfolder of another alias', async ({
  explorer,
  server,
}) => {
  const right = await explorer.split();
  await right.button('New folder').click();
  const dialog = right.root.page().getByRole('dialog');
  await dialog.getByRole('textbox').fill('archive');
  await dialog.getByRole('button', { name: 'Ok' }).click();
  await right.button('archive').click();
  await expect(right.root.getByText('Empty', { exact: true })).toBeVisible();
  await explorer.itemAction('file.txt', 'Move');
  await expect(right.root.getByRole('status')).toContainText('Move');
  await right.button('Paste Here').click();
  await expect
    .poll(() => existsSync(join(server.source, 'file.txt')))
    .toBe(false);
  expect(
    await readFile(join(server.destination, 'archive', 'file.txt'), 'utf8'),
  ).toBe('Explorer test file\n');
  await explorer.button('Refresh').click();
  await expect(explorer.button('file.txt')).toHaveCount(0);
  await right.button('Refresh').click();
  await expect(right.button('file.txt')).toBeVisible();
});

test('discarding a pending transfer leaves both aliases unchanged', async ({
  explorer,
  server,
  page,
}) => {
  const right = await explorer.split();
  await explorer.itemAction('file.txt', 'Move');
  await right.button('Clipboard actions').click();
  await choose(page, 'Discard');
  await expect(page.getByRole('button', { name: 'Paste Here' })).toHaveCount(0);
  expect(existsSync(join(server.source, 'file.txt'))).toBe(true);
  expect(existsSync(join(server.destination, 'file.txt'))).toBe(false);
});
