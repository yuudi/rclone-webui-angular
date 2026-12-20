import {
  ChangeDetectionStrategy,
  Component,
  inject,
  resource,
} from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';
import { BackendService } from '../backend/backend.service';
import { ExplorerClipboardService } from './explorer-clipboard.service';
import { ExplorerPanelComponent } from './explorer-panel/explorer-panel.component';
import { ExplorerTransferService } from './explorer-transfer.service';
import { ExplorerWorkspaceStore } from './explorer-workspace.store';
import { parseExplorerLocation } from './explorer.model';
import { ExplorerService } from './explorer.service';

@Component({
  selector: 'app-explorer',
  templateUrl: './explorer.component.html',
  styleUrl: './explorer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    ExplorerWorkspaceStore,
    ExplorerClipboardService,
    ExplorerTransferService,
  ],
  imports: [ExplorerPanelComponent, MatIcon, MatButton],
})
export class ExplorerComponent {
  protected readonly workspace = inject(ExplorerWorkspaceStore);
  protected readonly clipboard = inject(ExplorerClipboardService);
  private readonly explorer = inject(ExplorerService);
  private readonly backend = inject(BackendService);

  protected readonly backends = resource({
    loader: async () => (await this.backend.listBackends()) ?? [],
  });

  protected readonly localFilesystems = resource({
    loader: async ({ abortSignal }) => {
      if ((await this.explorer.getOsType()) !== 'windows') return [''];
      // RC has no drive enumeration endpoint. Preserve the existing C..Z probe.
      const drives: string[] = [];
      for (const drive of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
        if (
          abortSignal.aborted ||
          !(await this.backend.checkWindowsDriveExist(drive))
        )
          break;
        drives.push(drive);
      }
      return drives;
    },
  });

  constructor() {
    const params = inject(ActivatedRoute).snapshot.queryParamMap;
    const path = params.get('path');
    const drive = params.get('drive');
    if (path || drive) {
      this.workspace.openTab(
        this.workspace.panels()[0].id,
        path ? parseExplorerLocation(path) : { backend: drive ?? '', path: '' },
      );
    }
  }
}
