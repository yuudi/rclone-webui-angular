import { expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from './fixtures';

test('opens a folder from the date column and goes up one level', async ({
  explorer,
}) => {
  const row = explorer.root.getByRole('row').filter({ hasText: 'folder-1' });
  // The folder button's pseudo-element receives pointer events over this cell.
  const date = await row.locator('.date-cell').boundingBox();
  if (!date) throw new Error('Expected a visible date cell');
  await explorer.root
    .page()
    .mouse.click(date.x + date.width / 2, date.y + date.height / 2);
  await expect(explorer.button('file-1.txt')).toBeVisible();
  await explorer.button('Go Up').click();
  await expect(explorer.button('folder-1')).toBeVisible();
  await expect(explorer.button('Go Up')).toBeDisabled();
});

test('double-clicking a folder never opens the next row underneath it', async ({
  explorer,
}) => {
  await explorer.button('folder-1').dblclick();
  await expect(explorer.button('nested')).toBeVisible();
  await expect(explorer.current).toHaveText('folder-1');
});

test('clicking the path focuses the editor and blur or Escape discards edits', async ({
  explorer,
}) => {
  await explorer.current.click();
  await expect(explorer.path).toBeFocused();
  await expect(explorer.path).toHaveValue('pseudo-backend-a:');
  await explorer.path.fill('pseudo-backend-a:folder-2');
  await explorer.path.press('Escape');
  await expect(explorer.current).toHaveText('pseudo-backend-a:');
  await explorer.root.getByRole('navigation', { name: 'Path' }).click();
  await expect(explorer.path).toBeFocused();
  await explorer.path.fill('pseudo-backend-a:folder-1');
  await explorer.root.getByRole('columnheader', { name: 'Size' }).click();
  await expect(explorer.path).toBeHidden();
  await expect(explorer.button('file.txt')).toBeVisible();
});

test('Enter navigates to a nested path and ancestor breadcrumbs navigate directly', async ({
  explorer,
}) => {
  await explorer.navigate('pseudo-backend-a:folder-1/nested');
  await expect(explorer.root.getByText('Empty', { exact: true })).toBeVisible();
  await explorer.button('folder-1').click();
  await expect(explorer.button('file-2.jpg')).toBeVisible();
  await explorer.button('pseudo-backend-a:').click();
  await expect(explorer.button('file.txt')).toBeVisible();
});

test('a missing directory shows an error and can recover by navigating up', async ({
  explorer,
}) => {
  await explorer.navigate('pseudo-backend-a:missing');
  await expect(explorer.root.getByRole('alert')).toContainText(
    'Could not load this folder',
  );
  await explorer.button('Go Up').click();
  await expect(explorer.button('file.txt')).toBeVisible();
  await expect(explorer.root.getByRole('alert')).toHaveCount(0);
});

test('refresh discovers a new file without clearing the selection', async ({
  explorer,
  server,
}) => {
  await explorer.select('file.txt').check();
  await writeFile(join(server.source, 'new.txt'), 'external change');
  await explorer.button('Refresh').click();
  await expect(explorer.button('new.txt')).toBeVisible();
  await expect(explorer.select('file.txt')).toBeChecked();
});
