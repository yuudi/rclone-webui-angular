import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuTrigger } from '@angular/material/menu';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatTooltip } from '@angular/material/tooltip';
import { BytesPipeStandalone } from '../../../../../shared/bytes.pipe';
import { ExplorerTabStore } from '../../explorer-tab.store';
import { DirectoryItem } from '../../explorer.model';
import { FileIconPipe } from '../file-icon.pipe';

@Component({
  selector: 'app-explorer-file-list',
  templateUrl: './file-list.component.html',
  styleUrl: './file-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    NgTemplateOutlet,
    MatCheckbox,
    MatIcon,
    MatMenuTrigger,
    MatProgressSpinner,
    MatTooltip,
    BytesPipeStandalone,
    FileIconPipe,
  ],
})
export class ExplorerFileListComponent {
  readonly store = input.required<ExplorerTabStore>();
  readonly itemMenu = input.required<MatMenu>();
  readonly itemOpen = output<DirectoryItem>();

  private readonly collator = new Intl.Collator(inject(LOCALE_ID), {
    numeric: true,
    sensitivity: 'base',
  });
  private readonly scrollArea =
    viewChild.required<ElementRef<HTMLDivElement>>('scrollArea');
  private lastFolderClick?: { time: number; x: number; y: number };

  protected readonly sortAscending = $localize`Sort by name, ascending`;
  protected readonly sortDescending = $localize`Sort by name, descending`;

  protected selectLabel(item: DirectoryItem) {
    return $localize`Select ${item.Name}:INTERPOLATION:`;
  }

  protected actionsLabel(item: DirectoryItem) {
    return $localize`Item actions for ${item.Name}:INTERPOLATION:`;
  }

  protected readonly items = computed(() => {
    const { directory, sortDirection } = this.store();
    if (!directory.hasValue()) {
      return [];
    }
    const direction = sortDirection() === 'asc' ? 1 : -1;
    return [...directory.value()].sort((a, b) => {
      if (a.IsDir !== b.IsDir) {
        return a.IsDir ? -1 : 1;
      }
      return direction * this.collator.compare(a.Name, b.Name);
    });
  });
  protected readonly selectedPaths = computed(
    () =>
      new Set(
        this.store()
          .selectedItems()
          .map((item) => item.Path),
      ),
  );
  protected readonly allSelected = computed(
    () =>
      this.items().length > 0 &&
      this.items().length === this.selectedPaths().size,
  );
  protected readonly errorMessage = computed(() => {
    const error = this.store().directory.error();
    return error instanceof Error ? error.message : String(error ?? '');
  });

  constructor() {
    afterRenderEffect(() => {
      const store = this.store();
      store.location();
      store.viewMode();
      if (store.directory.hasValue()) {
        this.items();
        const area = this.scrollArea().nativeElement;
        area.scrollTop = untracked(store.scrollTop);
      }
    });
  }

  protected saveScroll(event: Event): void {
    const store = this.store();
    if (store.directory.hasValue()) {
      store.scrollTop.set((event.target as HTMLElement).scrollTop);
    }
  }

  protected toggleSort(): void {
    this.store().sortDirection.update((value) =>
      value === 'asc' ? 'desc' : 'asc',
    );
  }

  protected openItem(item: DirectoryItem, event: MouseEvent): void {
    // The next listing can replace the button between clicks, resetting detail.
    const previous = this.lastFolderClick;
    const { detail, timeStamp: time, clientX: x, clientY: y } = event;
    if (
      detail > 0 &&
      previous &&
      (detail > 1 ||
        (time - previous.time < 500 &&
          Math.abs(x - previous.x) <= 4 &&
          Math.abs(y - previous.y) <= 4))
    ) {
      return;
    }
    this.lastFolderClick =
      item.IsDir && detail > 0 ? { time, x, y } : undefined;
    this.itemOpen.emit(item);
  }

  protected openContextMenu(event: MouseEvent, trigger: MatMenuTrigger): void {
    event.preventDefault();
    trigger.openMenu();
  }
}
