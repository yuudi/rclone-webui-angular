import { expect, type Locator, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as realRclone } from '../fixtures/rclone';

export class Panel {
  constructor(readonly root: Locator) {}

  button(name: string) {
    return this.root.getByRole('button', { name, exact: true });
  }

  select(name: string) {
    return this.root.getByRole('checkbox', {
      name: 'Select ' + name,
      exact: true,
    });
  }

  get path() {
    return this.root.getByRole('textbox', { name: 'Path' });
  }

  get current() {
    return this.root.locator('[aria-current="location"]');
  }

  async navigate(location: string) {
    await this.current.click();
    await this.path.fill(location);
    await this.path.press('Enter');
  }

  async itemAction(name: string, action: string) {
    await this.button('Item actions for ' + name).click();
    await choose(this.root.page(), action);
  }

  async addTab(backend: string) {
    await this.root
      .locator('.panel-header')
      .getByRole('button', { name: 'New Tab' })
      .click();
    await choose(this.root.page(), backend);
    await expect(this.current).toHaveText(backend + ':');
  }

  async split() {
    await this.button('Split panel').click();
    const right = new Panel(
      this.root.page().locator('app-explorer-panel').nth(1),
    );
    await right.addTab('pseudo-backend-b');
    return right;
  }
}

export async function choose(page: Page, name: string) {
  await page.getByRole('menuitem', { name, exact: true }).click();
}

export const test = realRclone.extend<{ explorer: Panel }>({
  explorer: async ({ page, server }, use) => {
    const a = server.source;
    await mkdir(join(a, 'folder-1', 'nested'), { recursive: true });
    await mkdir(join(a, 'folder-2'));
    await writeFile(join(a, 'file.txt'), 'Explorer test file\n');
    await writeFile(join(a, 'folder-1', 'file-1.txt'), 'Nested test file\n');
    await writeFile(join(a, 'folder-1', 'file-2.jpg'), 'image fixture');
    await page.goto('/#/rclone/explore?drive=pseudo-backend-a');
    const left = new Panel(page.locator('app-explorer-panel').first());
    await expect(left.button('file.txt')).toBeVisible();
    await use(left);
  },
});
