import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { By } from '@angular/platform-browser';
import { BackendService } from '../../backend/backend.service';
import { ExplorerTabStore } from '../explorer-tab.store';
import { ExplorerViewerComponent } from '../explorer-viewer/explorer-viewer.component';
import { ExplorerWorkspaceStore } from '../explorer-workspace.store';
import { ExplorerService } from '../explorer.service';
import { ExplorerPanelComponent } from './explorer-panel.component';

@Component({ selector: 'app-explorer-viewer', template: '' })
class ViewerStubComponent {
  readonly store = input.required<ExplorerTabStore>();
}

describe('ExplorerPanelComponent', () => {
  let fixture: ComponentFixture<ExplorerPanelComponent>;
  let workspace: ExplorerWorkspaceStore;
  let panelId: string;
  let host: HTMLElement;
  const listChildren = vi.fn(async () => []);

  beforeEach(() => {
    listChildren.mockClear();
    TestBed.configureTestingModule({
      imports: [ExplorerPanelComponent],
      providers: [
        ExplorerWorkspaceStore,
        { provide: ExplorerService, useValue: { listChildren } },
        {
          provide: BackendService,
          useValue: {
            getBackendInfo: async (Name: string) => ({
              Name,
              Hashes: [],
              Features: {},
            }),
          },
        },
      ],
    }).overrideComponent(ExplorerPanelComponent, {
      remove: { imports: [ExplorerViewerComponent] },
      add: { imports: [ViewerStubComponent] },
    });

    workspace = TestBed.inject(ExplorerWorkspaceStore);
    panelId = workspace.panels()[0].id;
    fixture = TestBed.createComponent(ExplorerPanelComponent);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('backends', ['remote']);
    fixture.componentRef.setInput('localFsList', ['']);
  });

  function renderPanel() {
    fixture.componentRef.setInput('panel', workspace.panels()[0]);
    fixture.detectChanges();
  }

  function tabButtons() {
    return host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  }

  function headerButton(label: string) {
    return host.querySelector<HTMLButtonElement>(
      `button[aria-label="${label}"]`,
    );
  }

  function pressKey(button: HTMLButtonElement, key: string) {
    button.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    renderPanel();
  }

  function activeViewer(): ViewerStubComponent {
    const viewers = fixture.debugElement.queryAll(
      By.directive(ViewerStubComponent),
    );
    expect(viewers).toHaveLength(1);
    return viewers[0].componentInstance;
  }

  it('switches the mounted viewer with the keyboard while keeping each tab store loaded', async () => {
    const firstId = workspace.openTab(panelId, {
      backend: 'remote',
      path: 'Archive',
    });
    const secondId = workspace.openTab(panelId, {
      backend: '',
      path: 'Documents',
    });
    const firstStore = workspace.getTab(firstId);
    firstStore.scrollTop.set(280);
    renderPanel();
    await fixture.whenStable();

    const [first, second] = tabButtons();
    expect(activeViewer().store()).toBe(workspace.getTab(secondId));
    expect(first.tabIndex).toBe(-1);
    expect(second.tabIndex).toBe(0);

    pressKey(second, 'ArrowRight');
    expect(document.activeElement).toBe(first);
    const viewer = activeViewer();
    expect(viewer.store()).toBe(firstStore);
    expect(viewer.store().scrollTop()).toBe(280);
    expect(first.getAttribute('aria-selected')).toBe('true');
    expect(
      host
        .querySelector(`#${first.getAttribute('aria-controls')}`)
        ?.hasAttribute('hidden'),
    ).toBe(false);

    pressKey(first, 'End');
    expect(document.activeElement).toBe(second);
    pressKey(second, 'Home');
    expect(activeViewer()).not.toBe(viewer);
    expect(activeViewer().store()).toBe(firstStore);
    await fixture.whenStable();
    expect(listChildren).toHaveBeenCalledTimes(2);
  });

  it('restores focus after closing the active tab or the last tab', () => {
    const firstId = workspace.openTab(panelId, { backend: 'remote', path: '' });
    workspace.openTab(panelId, { backend: '', path: '' });
    renderPanel();

    const [first, second] = tabButtons();
    pressKey(second, 'Delete');
    expect(workspace.panels()[0].activeTabId).toBe(firstId);
    expect(document.activeElement).toBe(first);
    expect(tabButtons()).toHaveLength(1);

    headerButton('Close remote')!.click();
    renderPanel();
    expect(tabButtons()).toHaveLength(0);
    expect(document.activeElement).toBe(headerButton('New Tab'));
    expect(host.textContent).toContain('No tabs open');
  });

  it('opens an active tab for a remote or a single Windows drive', async () => {
    fixture.componentRef.setInput('localFsList', ['C']);
    renderPanel();
    const menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      MatMenuHarness.with({ selector: '.add-tab' }),
    );

    await menu.clickItem({ text: 'remote' });
    renderPanel();
    expect(activeViewer().store().location()).toEqual({
      backend: 'remote',
      path: '',
    });

    await menu.clickItem({ text: 'Local Filesystem', hasSubmenu: false });
    renderPanel();
    expect(activeViewer().store().location()).toEqual({
      backend: 'C',
      path: '',
    });
  });

  it('lets the user choose a drive from the local filesystem submenu', async () => {
    fixture.componentRef.setInput('localFsList', ['C', 'D']);
    renderPanel();
    const menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      MatMenuHarness.with({ selector: '.add-tab' }),
    );

    await menu.clickItem({ text: 'Local Filesystem' }, { text: 'D:' });
    renderPanel();
    expect(activeViewer().store().backend()).toBe('D');
  });

  it('splits the workspace and only offers panel close with multiple panels', async () => {
    renderPanel();
    expect(headerButton('More actions')).toBeNull();
    headerButton('Split panel')!.click();
    renderPanel();
    const secondPanelId = workspace.panels()[1].id;

    const menu = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      MatMenuHarness.with({ selector: '.more-actions' }),
    );
    await menu.clickItem({ text: 'Close panel' });
    expect(workspace.panels().map(({ id }) => id)).toEqual([secondPanelId]);
  });
});
