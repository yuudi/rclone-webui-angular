import { expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from './fixtures';

test('creates a directory and opens it', async ({ explorer, page, server }) => {
  await explorer.button('New folder').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('Project 资料');
  await dialog.getByRole('button', { name: 'Ok' }).click();
  await explorer.button('Project 资料').click();
  await expect(explorer.root.getByText('Empty', { exact: true })).toBeVisible();
  expect((await stat(join(server.source, 'Project 资料'))).isDirectory()).toBe(
    true,
  );
});

test('duplicate names block creation and cancel leaves the directory unchanged', async ({
  explorer,
  page,
}) => {
  await explorer.button('New folder').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('folder-1');
  await expect(dialog.getByText('Name already exists')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Ok' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(explorer.root.locator('tbody tr')).toHaveCount(3);
});

test('renames a file without changing its contents', async ({
  explorer,
  page,
  server,
}) => {
  await explorer.itemAction('file.txt', 'Rename');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('textbox')).toHaveValue('file.txt');
  await dialog.getByRole('textbox').fill('renamed.txt');
  await dialog.getByRole('button', { name: 'Ok' }).click();
  await expect(explorer.button('renamed.txt')).toBeVisible();
  expect(existsSync(join(server.source, 'file.txt'))).toBe(false);
  expect(await readFile(join(server.source, 'renamed.txt'), 'utf8')).toBe(
    'Explorer test file\n',
  );
});

test('canceling a delete keeps the file on disk and in the list', async ({
  explorer,
  page,
  server,
}) => {
  await explorer.itemAction('file.txt', 'Delete');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('file.txt');
  await dialog.getByRole('button', { name: 'No' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(explorer.button('file.txt')).toBeVisible();
  expect(existsSync(join(server.source, 'file.txt'))).toBe(true);
});

test('confirms a mixed selection and deletes the file and folder recursively', async ({
  explorer,
  page,
  server,
}) => {
  await explorer.select('file.txt').check();
  await explorer.select('folder-1').check();
  await explorer.button('Delete').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('2 items');
  await dialog.getByRole('button', { name: 'Ok' }).click();
  await expect(explorer.root.locator('tbody .item-name')).toHaveText([
    'folder-2',
  ]);
  expect(existsSync(join(server.source, 'file.txt'))).toBe(false);
  expect(existsSync(join(server.source, 'folder-1'))).toBe(false);
  expect(existsSync(join(server.source, 'folder-2'))).toBe(true);
});

test('uploads into the current folder and refreshes its listing', async ({
  explorer,
  page,
  server,
}) => {
  await explorer.button('folder-2').click();
  await expect(explorer.root.getByText('Empty', { exact: true })).toBeVisible();
  const chooser = page.waitForEvent('filechooser');
  await explorer.button('Upload File').click();
  await (
    await chooser
  ).setFiles({
    name: 'report.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('report'),
  });
  await expect(explorer.button('report.txt')).toBeVisible();
  expect(
    await readFile(join(server.source, 'folder-2', 'report.txt'), 'utf8'),
  ).toBe('report');
});

test('rejects uploads over 4 MiB before writing a file', async ({
  explorer,
  page,
  server,
}) => {
  const chooser = page.waitForEvent('filechooser');
  await explorer.button('Upload File').click();
  await (
    await chooser
  ).setFiles({
    name: 'large.bin',
    mimeType: 'application/octet-stream',
    buffer: Buffer.alloc(4 * 1024 * 1024 + 1),
  });
  await expect(page.getByText('File size too large (max 4MB)')).toBeVisible();
  expect(existsSync(join(server.source, 'large.bin'))).toBe(false);
});

test('downloads the selected file with the original name and bytes', async ({
  explorer,
  page,
}) => {
  const pending = page.waitForEvent('download');
  await explorer.itemAction('file.txt', 'Download');
  const download = await pending;
  expect(download.suggestedFilename()).toBe('file.txt');
  expect(await readFile(await download.path(), 'utf8')).toBe(
    'Explorer test file\n',
  );
});
