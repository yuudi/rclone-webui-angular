import {
  computed,
  inject,
  Injectable,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';

import { BackendService } from '../backend/backend.service';
import { DirectoryItem, ExplorerLocation } from './explorer.model';
import { ExplorerService } from './explorer.service';

const ROOT_LOCATION: ExplorerLocation = { backend: '', path: '' };

@Injectable()
export class ExplorerTabStore {
  private readonly explorerService = inject(ExplorerService);
  private readonly backendService = inject(BackendService);
  private readonly currentLocation = signal<ExplorerLocation | undefined>(
    undefined,
  );
  private readonly directoryRevision = signal(0);

  readonly location = computed(() => this.currentLocation() ?? ROOT_LOCATION);
  readonly backend = computed(() => this.location().backend);
  readonly path = computed(() => this.location().path);

  readonly directory = resource({
    params: () => {
      const location = this.currentLocation();
      return location && { location, revision: this.directoryRevision() };
    },
    loader: ({ params: { location } }) =>
      this.explorerService.listChildren(location.backend, location.path),
  });

  readonly info = resource({
    params: () => this.currentLocation()?.backend,
    loader: ({ params: backend }) =>
      this.backendService.getBackendInfo(backend),
  });

  private readonly parentPath = computed(() => {
    const path = this.path().replace(/\/+$/, '');
    return path ? path.slice(0, Math.max(0, path.lastIndexOf('/'))) : undefined;
  });

  readonly canGoUp = computed(() => this.parentPath() !== undefined);
  readonly scrollTop = signal(0);
  readonly viewMode = signal<'list' | 'grid'>('list');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  private readonly selection = linkedSignal({
    source: () => ({
      location: this.location(),
      items: this.directory.hasValue() ? this.directory.value() : undefined,
    }),
    computation: ({ location, items }, previous): DirectoryItem[] => {
      if (previous?.source.location !== location) {
        return [];
      }
      if (!items) {
        return previous.value;
      }
      const selectedPaths = new Set(previous.value.map((item) => item.Path));
      return items.filter((item) => selectedPaths.has(item.Path));
    },
  });

  readonly selectedItems = this.selection.asReadonly();

  navigate(location: ExplorerLocation): void {
    const current = this.currentLocation();
    if (
      current?.backend === location.backend &&
      current?.path === location.path
    ) {
      return;
    }
    this.currentLocation.set({
      backend: location.backend,
      path: location.path,
    });
    this.scrollTop.set(0);
  }

  goUp(): void {
    const path = this.parentPath();
    if (path !== undefined) {
      this.navigate({ backend: this.backend(), path });
    }
  }

  refresh(): void {
    if (this.currentLocation() && !this.directory.reload()) {
      // A resource cannot reload while its previous request is still pending.
      this.directoryRevision.update((revision) => revision + 1);
    }
  }

  toggleSelection(item: DirectoryItem): void {
    this.selection.update((selection) =>
      selection.some((selected) => selected.Path === item.Path)
        ? selection.filter((selected) => selected.Path !== item.Path)
        : [...selection, item],
    );
  }

  toggleAll(): void {
    if (this.directory.hasValue()) {
      const items = this.directory.value();
      this.selection.set(this.selection().length === items.length ? [] : items);
    }
  }

  clearSelection(): void {
    this.selection.set([]);
  }
}
