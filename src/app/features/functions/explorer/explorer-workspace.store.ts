import {
  createEnvironmentInjector,
  EnvironmentInjector,
  inject,
  Injectable,
  OnDestroy,
  signal,
} from '@angular/core';
import { ExplorerTabStore } from './explorer-tab.store';
import { ExplorerLocation, ExplorerPanel } from './explorer.model';

@Injectable()
export class ExplorerWorkspaceStore implements OnDestroy {
  private readonly parent = inject(EnvironmentInjector);
  private readonly tabs = new Map<string, EnvironmentInjector>();
  private sequence = 0;
  private readonly layout = signal<readonly ExplorerPanel[]>([
    this.emptyPanel(),
  ]);
  readonly panels = this.layout.asReadonly();

  private emptyPanel(): ExplorerPanel {
    return { id: 'panel-' + this.sequence++, tabIds: [], activeTabId: null };
  }

  splitPanel() {
    const panel = this.emptyPanel();
    this.layout.update((panels) => [...panels, panel]);
    return panel.id;
  }

  closePanel(panelId: string) {
    const panels = this.panels();
    const panel = panels.find((p) => p.id === panelId);
    if (!panel || panels.length === 1) return;
    this.layout.set(panels.filter((p) => p !== panel));
    for (const id of panel.tabIds) this.disposeTab(id);
  }

  openTab(panelId: string, location: ExplorerLocation) {
    const panel = this.panels().find((p) => p.id === panelId);
    if (!panel) throw new Error('Unknown Explorer panel');
    const id = 'tab-' + this.sequence++;
    // The logical tab owns its resources across viewer unmounts and panel moves.
    const injector = createEnvironmentInjector([ExplorerTabStore], this.parent);
    this.tabs.set(id, injector);
    this.getTab(id).navigate(location);
    this.layout.update((panels) =>
      panels.map((p) =>
        p === panel ? { ...p, tabIds: [...p.tabIds, id], activeTabId: id } : p,
      ),
    );
    return id;
  }

  getTab(id: string): ExplorerTabStore {
    const injector = this.tabs.get(id);
    if (!injector) throw new Error('Unknown Explorer tab');
    return injector.get(ExplorerTabStore);
  }

  activateTab(panelId: string, tabId: string) {
    this.layout.update((panels) =>
      panels.map((p) =>
        p.id === panelId && p.tabIds.includes(tabId)
          ? { ...p, activeTabId: tabId }
          : p,
      ),
    );
  }

  private withoutTab(panel: ExplorerPanel, tabId: string): ExplorerPanel {
    const index = panel.tabIds.indexOf(tabId);
    if (index < 0) return panel;
    const tabIds = panel.tabIds.filter((id) => id !== tabId);
    const activeTabId =
      panel.activeTabId === tabId
        ? (tabIds[Math.max(0, index - 1)] ?? null)
        : panel.activeTabId;
    return { ...panel, tabIds, activeTabId };
  }

  // Only layout changes. Never recreate or dispose a tab during a move.
  moveTab(tabId: string, targetPanelId: string, targetIndex: number) {
    if (
      !this.tabs.has(tabId) ||
      !this.panels().some((p) => p.id === targetPanelId)
    )
      return;
    this.layout.update((panels) =>
      panels.map((panel) => {
        const p = this.withoutTab(panel, tabId);
        if (p.id !== targetPanelId) return p;
        const tabIds = [...p.tabIds];
        tabIds.splice(Math.max(0, targetIndex), 0, tabId);
        return { ...p, tabIds, activeTabId: tabId };
      }),
    );
  }

  closeTab(tabId: string) {
    this.layout.update((panels) =>
      panels.map((p) => this.withoutTab(p, tabId)),
    );
    this.disposeTab(tabId);
  }

  private disposeTab(id: string) {
    this.tabs.get(id)?.destroy();
    this.tabs.delete(id);
  }

  ngOnDestroy() {
    for (const id of this.tabs.keys()) this.disposeTab(id);
  }
}
