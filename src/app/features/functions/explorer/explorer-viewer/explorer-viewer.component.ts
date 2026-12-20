import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import {
  MatMenu,
  MatMenuContent,
  MatMenuItem,
  MatMenuTrigger,
} from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltip } from '@angular/material/tooltip';
import { lastValueFrom } from 'rxjs';

import { RemoteControlService } from 'src/app/cores/remote-control/remote-control.service';
import { environment } from 'src/environments/environment';
import { BytesPipeStandalone } from '../../../../shared/bytes.pipe';
import { ExplorerClipboardService } from '../explorer-clipboard.service';
import { ExplorerTabStore } from '../explorer-tab.store';
import {
  AppClipboard,
  DirectoryItem,
  ExplorerLocation,
  joinExplorerPath,
} from '../explorer.model';
import { ExplorerService } from '../explorer.service';
import { CopyDialogComponent } from './copy-dialog/copy-dialog.component';
import { DeleteConfirmDialogComponent } from './delete-confirm-dialog/delete-confirm-dialog.component';
import { ExplorerFileListComponent } from './file-list/file-list.component';
import { PathSplitterComponent } from './path-splitter/path-splitter.component';
import { RenameDialogComponent } from './rename-dialog/rename-dialog.component';

@Component({
  selector: 'app-explorer-viewer',
  templateUrl: './explorer-viewer.component.html',
  styleUrl: './explorer-viewer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PathSplitterComponent,
    ExplorerFileListComponent,
    MatButton,
    MatIconButton,
    MatIcon,
    MatMenu,
    MatMenuContent,
    MatMenuItem,
    MatMenuTrigger,
    MatTooltip,
    BytesPipeStandalone,
  ],
})
export class ExplorerViewerComponent {
  readonly store = input.required<ExplorerTabStore>();

  protected readonly clipboard = inject(ExplorerClipboardService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly rc = inject(RemoteControlService);
  private readonly explorerService = inject(ExplorerService);

  protected readonly localLabel = $localize`Local`;
  protected readonly canDownload = environment.explorerCanDownload;
  protected readonly directoryReady = computed(() =>
    this.store().directory.hasValue(),
  );
  protected readonly features = computed(() => {
    const info = this.store().info;
    return info.hasValue() ? info.value().Features : undefined;
  });
  protected readonly itemCount = computed(() => {
    const directory = this.store().directory;
    return directory.hasValue() ? directory.value().length : 0;
  });
  protected readonly selectedCount = computed(
    () => this.store().selectedItems().length,
  );
  protected readonly selectedSize = computed(() =>
    this.store()
      .selectedItems()
      .reduce(
        (total, item) => total + (item.IsDir ? 0 : Math.max(0, item.Size)),
        0,
      ),
  );

  protected itemOpened(item: DirectoryItem): void {
    const store = this.store();
    if (item.IsDir) {
      store.navigate({ backend: store.backend(), path: item.Path });
    } else {
      this.snackBar.open(
        $localize`Opening File is not implemented yet.`,
        $localize`OK`,
      );
    }
  }

  protected copyOrMove(
    type: AppClipboard['type'],
    items: DirectoryItem[],
    location = this.store().location(),
  ): void {
    if (!items.length) {
      return;
    }
    this.clipboard.set({ type, backend: location.backend, items });
    this.snackBar.open(
      $localize`Item Added to Clipboard, now go to destination and paste`,
      $localize`OK`,
      { duration: 3500 },
    );
  }

  protected async paste(): Promise<void> {
    if (!this.clipboard.count()) {
      return;
    }
    try {
      await this.clipboard.paste(this.store().location());
      this.snackBar.open(
        $localize`Task Created Successfully`,
        $localize`Dismiss`,
      );
    } catch (error) {
      this.showError(error);
    }
  }

  protected async createFolder(): Promise<void> {
    const store = this.store();
    const location = store.location();
    const name = await this.promptForName(store, $localize`Create Folder`, '');
    if (name) {
      await this.mutate(
        store,
        location,
        () =>
          this.explorerService.createEmptyFolder(
            location.backend,
            joinExplorerPath(location.path, name),
          ),
        $localize`Folder Created Successfully`,
      );
    }
  }

  protected chooseFile(input: HTMLInputElement): void {
    const store = this.store();
    const location = store.location();
    input.value = '';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        this.snackBar.open(
          $localize`File size too large (max 4MB)`,
          $localize`Dismiss`,
        );
        return;
      }
      void this.mutate(
        store,
        location,
        () =>
          this.explorerService.uploadSmallFile(
            location.backend,
            location.path,
            file,
          ),
        $localize`File Uploaded Successfully`,
      );
    };
    input.click();
  }

  protected async rename(
    item: DirectoryItem,
    location = this.store().location(),
  ): Promise<void> {
    const store = this.store();
    const name = await this.promptForName(store, $localize`Rename`, item.Name);
    if (name) {
      await this.mutate(
        store,
        location,
        () => this.explorerService.renameItem(location.backend, item, name),
        $localize`Renamed`,
      );
    }
  }

  protected async deleteItems(
    items: DirectoryItem[],
    location = this.store().location(),
  ): Promise<void> {
    const store = this.store();
    if (!items.length) {
      return;
    }
    const confirmed = await lastValueFrom(
      this.dialog
        .open(DeleteConfirmDialogComponent, { data: items })
        .afterClosed(),
    );
    if (confirmed !== true) {
      return;
    }
    const results = await Promise.allSettled(
      items.map((item) =>
        this.explorerService.deleteItem(location.backend, item),
      ),
    );
    if (results.some((result) => result.status === 'fulfilled')) {
      this.refreshAt(store, location);
    }
    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length > 0) {
      this.showError(
        failures.map((result) => this.errorText(result.reason)).join('\n'),
      );
    } else {
      this.snackBar.open($localize`Deleted`);
    }
  }

  protected async generateLink(
    item: DirectoryItem,
    location: ExplorerLocation,
  ): Promise<void> {
    try {
      const content = await this.explorerService.generateLink(
        location.backend,
        item.Path,
      );
      this.dialog.open(CopyDialogComponent, { data: { content } });
    } catch (error) {
      this.showError(error);
    }
  }

  protected download(item: DirectoryItem, location: ExplorerLocation): void {
    try {
      this.rc.downloadFile(location.backend, item.Path);
    } catch (error) {
      this.showError(error);
    }
  }

  private promptForName(store: ExplorerTabStore, title: string, name: string) {
    const directory = store.directory;
    const existNames = directory.hasValue()
      ? directory.value().map((item) => item.Name)
      : [];
    return lastValueFrom(
      this.dialog
        .open<
          RenameDialogComponent,
          RenameDialogComponent['data'],
          string
        >(RenameDialogComponent, { data: { title, name, existNames } })
        .afterClosed(),
    );
  }

  private async mutate(
    store: ExplorerTabStore,
    location: ExplorerLocation,
    operation: () => Promise<unknown>,
    message: string,
  ): Promise<void> {
    try {
      await operation();
      this.refreshAt(store, location);
      this.snackBar.open(message, $localize`Dismiss`);
    } catch (error) {
      this.showError(error);
    }
  }

  private refreshAt(store: ExplorerTabStore, location: ExplorerLocation): void {
    const current = store.location();
    if (
      current.backend === location.backend &&
      current.path === location.path
    ) {
      store.refresh();
    }
  }

  private errorText(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  private showError(error: unknown): void {
    this.snackBar.open(this.errorText(error), $localize`Dismiss`);
  }
}
