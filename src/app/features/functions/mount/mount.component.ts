import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Observable, lastValueFrom } from 'rxjs';

import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AsyncPipe } from '@angular/common';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import {
  MatDivider,
  MatList,
  MatListItem,
  MatListItemLine,
} from '@angular/material/list';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { environment } from 'src/environments/environment';
import { BackendService } from '../backend/backend.service';
import { ExplorerService } from '../explorer/explorer.service';
import { MountService, MountSetting } from './mount.service';
import { NewMountDialogComponent } from './new-mount-dialog/new-mount-dialog.component';

@Component({
  selector: 'app-mount',
  templateUrl: './mount.component.html',
  styleUrls: ['./mount.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatButton,
    MatIcon,
    MatCard,
    MatList,
    MatListItem,
    MatListItemLine,
    MatSlideToggle,
    MatIconButton,
    MatMenuTrigger,
    MatMenu,
    MatMenuItem,
    MatDivider,
    AsyncPipe,
  ],
})
export class MountComponent implements OnInit {
  settings$?: Observable<MountSetting[]>;
  os = this.mountService.getOsType();
  hasCron = environment.electron;

  constructor(
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private mountService: MountService,
    private backendService: BackendService,
    private explorerService: ExplorerService,
  ) {}

  ngOnInit() {
    this.settings$ = this.mountService.getMountSettings();
  }

  async newMountClicked() {
    const remoteList = await this.backendService.listBackends();
    const os = await this.os;
    const dialog: MatDialogRef<
      NewMountDialogComponent,
      {
        Fs: string;
        AutoMountPoint: boolean;
        MountPoint: string;
        enabled: boolean;
        autoMount: boolean;
        readonly?: boolean;
        windowsNetworkMode?: boolean;
        filePerms?: string;
        dirPerms?: string;
        noModTime?: boolean;
        vfsCacheMode?: string;
        vfsCacheMaxAge?: string;
        customMountOpt?: string;
        customVfsOpt?: string;
      }
    > = this.dialog.open(NewMountDialogComponent, {
      data: {
        osType: os,
        fsOptions: remoteList,
      },
    });
    const dialogResult = await lastValueFrom(dialog.afterClosed());
    if (!dialogResult) {
      // user canceled
      return;
    }
    let mountPoint = dialogResult.MountPoint;
    if (dialogResult.AutoMountPoint) {
      const fsString = dialogResult.Fs.replace(/:$/, '');
      mountPoint =
        os === 'windows'
          ? '\\\\rclone\\' + fsString
          : '/mnt/rclone/' + fsString;
    }
    if (os !== 'windows') {
      try {
        await this.explorerService.createEmptyFolder('', mountPoint);
      } catch {
        this.snackBar.open(
          $localize`Rclone does not have access to this path, please check the permission of this path`,
          $localize`Dismiss`,
        );
        return;
      }
    }
    let mountOpt: { [key: string]: string | boolean | number } = {};
    let vfsOpt: { [key: string]: string | boolean | number } = {};
    if (dialogResult.readonly !== undefined) {
      mountOpt['readonly'] = dialogResult.readonly;
    }
    if (dialogResult.windowsNetworkMode !== undefined) {
      mountOpt['windowsNetworkMode'] = dialogResult.windowsNetworkMode;
    }
    if (dialogResult.filePerms !== undefined) {
      vfsOpt['filePerms'] = parseInt(dialogResult.filePerms, 8);
    }
    if (dialogResult.dirPerms !== undefined) {
      vfsOpt['dirPerms'] = parseInt(dialogResult.dirPerms, 8);
    }
    if (dialogResult.noModTime !== undefined) {
      mountOpt['noModTime'] = dialogResult.noModTime;
    }
    if (dialogResult.vfsCacheMode !== undefined) {
      vfsOpt['vfsCacheMode'] = dialogResult.vfsCacheMode;
    }
    if (dialogResult.vfsCacheMaxAge !== undefined) {
      vfsOpt['vfsCacheMaxAge'] = dialogResult.vfsCacheMaxAge;
    }
    if (dialogResult.customMountOpt !== undefined) {
      mountOpt = { ...mountOpt, ...JSON.parse(dialogResult.customMountOpt) };
    }
    if (dialogResult.customVfsOpt !== undefined) {
      vfsOpt = { ...vfsOpt, ...JSON.parse(dialogResult.customVfsOpt) };
    }

    const id = await this.mountService.createSetting({
      Fs: dialogResult.Fs,
      MountPoint: mountPoint,
      MountedOn: new Date(),
      mountOpt,
      vfsOpt,
    });
    if (dialogResult.enabled) {
      try {
        await this.mountService.mount(id);
        this.snackBar.open($localize`Mount created and mounted`, undefined, {
          duration: 3000,
        });
      } catch (error) {
        this.snackBar.open(String(error), $localize`Dismiss`);
      }
    } else {
      this.snackBar.open($localize`Mount created`, undefined, {
        duration: 3000,
      });
    }
    if (dialogResult.autoMount) {
      this.mountService.enableAutoMount(id);
    }
  }

  async slideChanged(id: string, checked: boolean) {
    if (checked) {
      try {
        await this.mountService.mount(id);
        if (this.hasCron) {
          await this.mountService.enableAutoMount(id);
        }
        this.snackBar.open($localize`Mounted`, undefined, {
          duration: 3000,
        });
      } catch (err) {
        this.snackBar.open((err as Error).message, $localize`Dismiss`);
      }
    } else {
      try {
        await this.mountService.unmount(id);
        if (this.hasCron) {
          await this.mountService.disableAutoMount(id);
        }
        this.snackBar.open($localize`Unmounted`, undefined, {
          duration: 3000,
        });
      } catch (err) {
        this.snackBar.open((err as Error).message, $localize`Dismiss`);
      }
    }
  }

  async unmountAllClicked() {
    try {
      await this.mountService.unmountAll();
      this.snackBar.open($localize`Unmounted`, undefined, {
        duration: 3000,
      });
    } catch (err) {
      this.snackBar.open((err as Error).message, $localize`Dismiss`);
    }
  }

  editClicked(setting: MountSetting) {
    //TODO
    console.log(setting);
    this.snackBar.open('Not implemented yet', $localize`Dismiss`);
  }

  async deleteClicked(id: string) {
    if (this.hasCron) {
      await this.mountService.disableAutoMount(id);
    }
    this.mountService.deleteSetting(id);
    this.snackBar.open($localize`Deleted`, undefined, {
      duration: 3000,
    });
  }
}
