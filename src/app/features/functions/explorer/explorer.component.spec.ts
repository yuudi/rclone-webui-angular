import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { ActivatedRoute, convertToParamMap, Params } from '@angular/router';
import { BackendService } from '../backend/backend.service';
import { JobService } from '../job/job.service';
import { ExplorerClipboardService } from './explorer-clipboard.service';
import { ExplorerWorkspaceStore } from './explorer-workspace.store';
import { ExplorerComponent } from './explorer.component';
import { ExplorerService } from './explorer.service';

describe('Explorer workspace', () => {
  const item = {
    Path: 'docs/test.pdf',
    Name: 'test.pdf',
    Size: 10,
    IsDir: false,
    MimeType: 'application/pdf',
    ModTime: new Date(),
  };
  async function setup(query: Params = {}) {
    const listChildren = vi.fn(async () => [item]);
    const callAsync = vi.fn(async () => 123);
    TestBed.configureTestingModule({
      imports: [ExplorerComponent],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
        {
          provide: BackendService,
          useValue: {
            listBackends: async () => ['remote'],
            getBackendInfo: async () => ({ Features: {} }),
          },
        },
        {
          provide: ExplorerService,
          useValue: { getOsType: async () => 'linux', listChildren },
        },
        { provide: JobService, useValue: { callAsync } },
      ],
    });
    const fixture = TestBed.createComponent(ExplorerComponent);
    const workspace = fixture.debugElement.injector.get(ExplorerWorkspaceStore);
    const clipboard = fixture.debugElement.injector.get(
      ExplorerClipboardService,
    );
    const el: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();
    return { fixture, workspace, clipboard, el, listChildren, callAsync };
  }

  it('opens a local path and keeps the last empty panel usable', async () => {
    const { fixture, workspace, el, listChildren } = await setup({
      path: '/docs',
      drive: 'remote',
    });
    expect(listChildren).toHaveBeenCalledExactlyOnceWith('', 'docs');
    const panel = workspace.panels()[0];
    workspace.closePanel(panel.id);
    workspace.closeTab(panel.activeTabId!);
    await fixture.whenStable();
    expect(workspace.panels()).toEqual([
      { id: panel.id, tabIds: [], activeTabId: null },
    ]);
    expect(el.querySelector('app-explorer-viewer')).toBeNull();
    expect(el.querySelector('[aria-label="New Tab"]')).toBeTruthy();
  });

  it('keeps a logical tab alive across component remounts and cross-panel moves', async () => {
    const { fixture, workspace, el, listChildren } = await setup({
      path: 'remote:docs',
    });
    const first = workspace.panels()[0];
    const tabId = first.activeTabId!;
    const tab = workspace.getTab(tabId);
    tab.toggleSelection(item);
    tab.scrollTop.set(143);
    tab.viewMode.set('grid');
    const next = workspace.openTab(first.id, {
      backend: 'local',
      path: 'docs',
    });
    const second = workspace.splitPanel();
    await fixture.whenStable();
    workspace.moveTab(tabId, second, 0);
    await fixture.whenStable();
    expect(el.querySelectorAll('app-explorer-viewer')).toHaveLength(2);
    expect(workspace.panels().map((p) => p.activeTabId)).toEqual([next, tabId]);
    expect(workspace.getTab(tabId)).toBe(tab);
    expect(tab.location()).toEqual({ backend: 'remote', path: 'docs' });
    expect(tab.directory.value()).toEqual([item]);
    expect(tab.selectedItems()).toEqual([item]);
    expect(tab.scrollTop()).toBe(143);
    expect(tab.viewMode()).toBe('grid');
    expect(listChildren).toHaveBeenCalledTimes(2);
    workspace.closePanel(second);
    await fixture.whenStable();
    expect(tab.directory.status()).toBe('idle');
    expect(workspace.getTab(next).directory.value()).toEqual([item]);
    const remaining = workspace.getTab(next);
    fixture.destroy();
    expect(remaining.directory.status()).toBe('idle');
  });

  it('reorders without duplicating tabs and lets the last tab move out', async () => {
    const { workspace, fixture } = await setup({ drive: 'remote' });
    const first = workspace.panels()[0];
    const a = first.activeTabId!;
    expect(workspace.getTab(a).location()).toEqual({
      backend: 'remote',
      path: '',
    });
    const b = workspace.openTab(first.id, { backend: 'other', path: '' });
    workspace.moveTab(b, first.id, 0);
    expect(workspace.panels()[0].tabIds).toEqual([b, a]);
    workspace.closeTab(b);
    const second = workspace.splitPanel();
    workspace.moveTab(a, second, 0);
    await fixture.whenStable();
    expect(workspace.panels()[0].activeTabId).toBeNull();
    expect(workspace.panels()[1].tabIds).toEqual([a]);
  });

  it('shows the pending transfer in the destination and lets the source discard it', async () => {
    const { workspace, clipboard, fixture, el } = await setup({
      path: '/docs',
    });
    workspace.openTab(workspace.splitPanel(), { backend: 'target', path: '' });
    await fixture.whenStable();
    const [source, target] = el.querySelectorAll('app-explorer-viewer');
    source.querySelector<HTMLInputElement>('tbody input')!.click();
    await fixture.whenStable();
    source.querySelector<HTMLButtonElement>('[aria-label="Move"]')!.click();
    await fixture.whenStable();
    expect(source.querySelector('.paste')).toBeNull();
    expect(target.querySelector('.clipboard')?.textContent).toMatch(
      /Move\s*\(1\) · Local/,
    );
    const selectionMenu = await TestbedHarnessEnvironment.loader(
      fixture,
    ).getHarness(
      MatMenuHarness.with({
        selector: '.has-selection [aria-label="More actions"]',
      }),
    );
    await selectionMenu.clickItem({ text: 'Discard' });
    expect(clipboard.count()).toBe(0);
    expect(target.querySelector('.paste')).toBeNull();
    expect(source.querySelector('.has-selection')).toBeTruthy();
  });

  it('shares one clipboard across panels and submits each file or folder once', async () => {
    const { workspace, clipboard, callAsync, fixture, el } = await setup({
      drive: 'source',
    });
    const destId = workspace.openTab(workspace.splitPanel(), {
      backend: 'target',
      path: '',
    });
    clipboard.set({
      type: 'copy',
      backend: 'source',
      items: [
        item,
        { ...item, Name: 'subdir', Path: 'docs/subdir', IsDir: true },
      ],
    });
    await fixture.whenStable();
    expect(el.querySelector('[role="status"]')?.textContent).toContain(
      'source',
    );
    const location = workspace.getTab(destId).location();
    await Promise.all([clipboard.paste(location), clipboard.paste(location)]);
    expect(callAsync).toHaveBeenCalledTimes(2);
    expect(callAsync).toHaveBeenCalledWith(
      'operations/copyfile',
      {
        srcFs: 'source:',
        srcRemote: 'docs/test.pdf',
        dstFs: 'target:',
        dstRemote: 'test.pdf',
      },
      expect.any(String),
    );
    expect(callAsync).toHaveBeenCalledWith(
      'sync/copy',
      { srcFs: 'source:docs/subdir', dstFs: 'target:subdir' },
      expect.any(String),
    );
    expect(clipboard.count()).toBe(0);
  });
});
