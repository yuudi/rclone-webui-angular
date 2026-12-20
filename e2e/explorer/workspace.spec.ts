import { expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { choose, test } from './fixtures';

test('selecting a folder with its checkbox or context menu does not open it', async ({
  explorer,
  page,
}) => {
  await explorer.select('folder-1').check();
  await expect(explorer.button('1 selected')).toBeVisible();
  await explorer.button('folder-1').click({ button: 'right' });
  await choose(page, 'Deselect');
  await expect(explorer.select('folder-1')).not.toBeChecked();
  await expect(explorer.current).toHaveText('pseudo-backend-a:');
});

test('select all, partial selection and clear selection update the toolbar', async ({
  explorer,
}) => {
  const all = explorer.select('all items');
  await all.check();
  await expect(explorer.button('3 selected')).toBeVisible();
  await explorer.select('file.txt').uncheck();
  await expect(all).toHaveJSProperty('indeterminate', true);
  await explorer.button('2 selected').click();
  await expect(explorer.button('Upload File')).toBeVisible();
  await expect(
    explorer.root.getByRole('checkbox', { checked: true }),
  ).toHaveCount(0);
});

test('grid and list share selection, navigating clears it', async ({
  explorer,
}) => {
  await explorer.select('file.txt').check();
  await explorer.button('Grid view').click();
  await expect(explorer.root.getByRole('listitem')).toHaveCount(3);
  await expect(explorer.select('file.txt')).toBeChecked();
  await explorer.button('folder-1').click();
  await expect(explorer.button('file-1.txt')).toBeVisible();
  await expect(explorer.button('Upload File')).toBeVisible();
  await explorer.button('List view').click();
  await expect(explorer.root.getByRole('table')).toBeVisible();
});

test('name sort reverses folder order while keeping folders before files', async ({
  explorer,
}) => {
  const items = explorer.root.locator('tbody .item-name');
  await expect(items).toHaveText(['folder-1', 'folder-2', 'file.txt']);
  await explorer.button('Name').click();
  await expect(items).toHaveText(['folder-2', 'folder-1', 'file.txt']);
  await explorer.button('Name').click();
  await expect(items.first()).toHaveText('folder-1');
});

test('tabs retain path, view, selection and sort independently', async ({
  explorer,
}) => {
  await explorer.button('folder-1').click();
  await explorer.select('file-1.txt').check();
  await explorer.button('Name').click();
  await explorer.button('Grid view').click();
  await explorer.addTab('pseudo-backend-b');
  await expect(explorer.root.getByRole('table')).toBeVisible();
  await expect(explorer.root.getByText('Empty', { exact: true })).toBeVisible();
  await explorer.root.getByRole('tab', { name: 'pseudo-backend-a' }).click();
  await expect(explorer.current).toHaveText('folder-1');
  await expect(explorer.button('Grid view')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(explorer.select('file-1.txt')).toBeChecked();
  await expect(explorer.root.locator('li .item-name')).toHaveText([
    'nested',
    'file-2.jpg',
    'file-1.txt',
  ]);
});

test('returning to a long listing restores scroll position', async ({
  explorer,
  server,
}) => {
  await Promise.all(
    Array.from({ length: 40 }, (_, i) =>
      writeFile(join(server.source, 'scroll-' + i), ''),
    ),
  );
  await explorer.button('Refresh').click();
  await expect(explorer.button('scroll-39')).toBeAttached();
  const list = explorer.root.locator('.scroll-area');
  await list.evaluate((el) => (el.scrollTop = 525));
  await expect(list).toHaveJSProperty('scrollTop', 525);
  await explorer.addTab('pseudo-backend-b');
  await expect(list).toHaveJSProperty('scrollTop', 0);
  await explorer.root.getByRole('tab', { name: 'pseudo-backend-a' }).click();
  await expect(list).toHaveJSProperty('scrollTop', 525);
});

test('keyboard tab navigation and closing the last tab restore focus', async ({
  explorer,
}) => {
  await explorer.addTab('pseudo-backend-b');
  const tabs = explorer.root.getByRole('tab');
  await tabs.last().press('ArrowLeft');
  await expect(tabs.first()).toBeFocused();
  await tabs.first().press('Delete');
  await expect(tabs).toHaveCount(1);
  await expect(tabs.first()).toBeFocused();
  await explorer.button('Close pseudo-backend-b').click();
  await expect(explorer.root.getByText('No tabs open')).toBeVisible();
  await expect(
    explorer.root
      .locator('.panel-header')
      .getByRole('button', { name: 'New Tab' }),
  ).toBeFocused();
  await explorer.addTab('pseudo-backend-a');
  await expect(explorer.button('file.txt')).toBeVisible();
});

test('splitting and closing a panel leaves the original tab untouched', async ({
  explorer,
  page,
}) => {
  await explorer.select('file.txt').check();
  const right = await explorer.split();
  await expect(right.root.getByText('Empty', { exact: true })).toBeVisible();
  await right.button('More actions').click();
  await choose(page, 'Close panel');
  await expect(page.locator('app-explorer-panel')).toHaveCount(1);
  await expect(explorer.select('file.txt')).toBeChecked();
});

test('narrow panels keep navigation and selection accessible', async ({
  page,
  explorer,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(
    explorer.root.getByRole('columnheader', { name: 'Size' }),
  ).toBeHidden();
  await explorer.button('folder-1').click();
  await explorer.select('file-2.jpg').check();
  await expect(explorer.button('Copy')).toBeInViewport();
  await explorer.button('Go Up').click();
  await expect(explorer.button('folder-1')).toBeVisible();
});
