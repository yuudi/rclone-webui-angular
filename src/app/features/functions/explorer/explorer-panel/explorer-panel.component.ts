import { Directionality } from '@angular/cdk/bidi';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  viewChild,
  viewChildren,
} from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { ExplorerViewerComponent } from '../explorer-viewer/explorer-viewer.component';
import { ExplorerWorkspaceStore } from '../explorer-workspace.store';
import { ExplorerPanel, formatExplorerLocation } from '../explorer.model';

@Component({
  selector: 'app-explorer-panel',
  templateUrl: './explorer-panel.component.html',
  styleUrl: './explorer-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ExplorerViewerComponent,
    MatButton,
    MatIcon,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MatTooltip,
  ],
})
export class ExplorerPanelComponent {
  readonly panel = input.required<ExplorerPanel>();
  readonly backends = input.required<readonly string[]>();
  readonly localFsList = input.required<readonly string[]>();

  protected readonly workspace = inject(ExplorerWorkspaceStore);
  protected readonly localFilesystemLabel =
    $localize` Local Filesystem `.trim();
  protected readonly tabs = computed(() =>
    this.panel().tabIds.map((id) => {
      const store = this.workspace.getTab(id);
      const location = store.location();
      const { backend } = location;
      const local = !backend || this.localFsList().includes(backend);
      const label = backend
        ? local
          ? `${backend}:`
          : backend
        : $localize`Local`;
      return {
        id,
        store,
        label,
        icon: local ? 'desktop_windows' : 'cloud_queue',
        location: formatExplorerLocation(location),
        closeLabel: $localize`Close ${label}:tabName:`,
      };
    }),
  );

  private readonly directionality = inject(Directionality);
  private readonly addTabButton = viewChild.required('addTabButton', {
    read: ElementRef<HTMLButtonElement>,
  });
  private readonly tabList = viewChild<ElementRef<HTMLDivElement>>('tabList');
  private readonly tabButtons =
    viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  constructor() {
    afterRenderEffect({
      earlyRead: () => {
        const strip = this.tabList()?.nativeElement;
        const tab = this.getTabButton(this.panel().activeTabId)?.parentElement;
        if (!strip || !tab) {
          return;
        }

        const bounds = strip.getBoundingClientRect();
        const tabBounds = tab.getBoundingClientRect();
        return {
          strip,
          offset:
            Math.min(0, tabBounds.left - bounds.left) ||
            Math.max(0, tabBounds.right - bounds.right),
        };
      },
      write: (measurement) => {
        const position = measurement();
        if (position?.offset) {
          position.strip.scrollLeft += position.offset;
        }
      },
    });
  }

  protected openTab(backend: string): void {
    this.workspace.openTab(this.panel().id, { backend, path: '' });
  }

  protected activateTab(tabId: string): void {
    this.workspace.activateTab(this.panel().id, tabId);
  }

  protected closeTab(tabId: string): void {
    this.workspace.closeTab(tabId);
    const panel = this.workspace
      .panels()
      .find(({ id }) => id === this.panel().id);
    const button = this.getTabButton(panel?.activeTabId ?? null);
    (button ?? this.addTabButton().nativeElement).focus();
  }

  protected handleTabKey(
    event: KeyboardEvent,
    index: number,
    tabId: string,
  ): void {
    const ids = this.panel().tabIds;
    const right = this.directionality.value === 'rtl' ? -1 : 1;
    let nextIndex: number;

    switch (event.key) {
      case 'ArrowLeft':
        nextIndex = (index - right + ids.length) % ids.length;
        break;
      case 'ArrowRight':
        nextIndex = (index + right + ids.length) % ids.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = ids.length - 1;
        break;
      case 'Delete':
        event.preventDefault();
        this.closeTab(tabId);
        return;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = ids[nextIndex];
    this.activateTab(nextTab);
    this.getTabButton(nextTab)?.focus();
  }

  private getTabButton(tabId: string | null): HTMLButtonElement | undefined {
    return this.tabButtons().find(
      ({ nativeElement }) => nativeElement.id === `explorer-tab-${tabId}`,
    )?.nativeElement;
  }
}
