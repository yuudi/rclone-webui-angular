import { Injectable } from '@angular/core';

import { RemoteControlService } from 'src/app/cores/remote-control/remote-control.service';
import { DirectoryItem, EmptyObj, explorerFs } from './explorer.model';

@Injectable({
  providedIn: 'root',
})
export class ExplorerService {
  constructor(private rc: RemoteControlService) {}

  async getOsType(): Promise<string> {
    return (await this.rc.call<{ os: string }>('core/version')).os;
  }

  async listChildren(backend: string, path: string): Promise<DirectoryItem[]> {
    const result = await this.rc.call<{ list: DirectoryItem[] }>(
      'operations/list',
      {
        fs: explorerFs(backend),
        remote: path,
      },
    );
    return result.list;
  }

  async createEmptyFolder(backend: string, path: string): Promise<void> {
    await this.rc.call<EmptyObj>('operations/mkdir', {
      fs: explorerFs(backend),
      remote: path,
    });
  }

  uploadSmallFile(
    backend: string,
    path: string,
    file: File,
  ): Promise<EmptyObj> {
    const fs = encodeURIComponent(explorerFs(backend));
    const remote = encodeURIComponent(path);
    const form = new FormData();
    form.append('file', file);
    // backend behavior does not match documentations
    return this.rc.call<EmptyObj>(
      `operations/uploadfile?fs=${fs}&remote=${remote}`,
      form,
    );
  }

  async deleteFile(backend: string, path: string): Promise<void> {
    await this.rc.call<EmptyObj>('operations/deletefile', {
      fs: explorerFs(backend),
      remote: path,
    });
  }

  async deleteFolder(backend: string, path: string): Promise<void> {
    await this.rc.call<EmptyObj>('operations/purge', {
      fs: explorerFs(backend),
      remote: path,
    });
  }

  deleteItem(backend: string, item: DirectoryItem): Promise<void> {
    if (item.IsDir) {
      return this.deleteFolder(backend, item.Path);
    } else {
      return this.deleteFile(backend, item.Path);
    }
  }

  renameItem(
    backend: string,
    item: DirectoryItem,
    newName: string,
  ): Promise<void> {
    const pathList = item.Path.split('/');
    pathList[pathList.length - 1] = newName;
    const newPath = pathList.join('/');

    if (item.IsDir) {
      return this.rcSync('move', backend, item.Path, backend, newPath);
    } else {
      return this.rcOperate('move', backend, item.Path, backend, newPath);
    }
  }

  async generateLink(backend: string, path: string): Promise<string> {
    const result = await this.rc.call<{ url: string }>(
      'operations/publiclink',
      {
        fs: explorerFs(backend),
        remote: path,
      },
    );
    return result.url;
  }

  /**
   * @param action copy or move
   * @param srcFs fs name, without colon
   * @param srcRemote path of file, must be a file, not a directory.
   * @param dstFs fs name, without colon
   * @param dstRemote path of file, must be a file, not a directory.
   */
  private async rcOperate(
    action: 'copy' | 'move',
    srcFs: string,
    srcRemote: string,
    dstFs: string,
    dstRemote: string,
  ): Promise<void> {
    await this.rc.call<EmptyObj>(`operations/${action}file`, {
      srcFs: explorerFs(srcFs),
      srcRemote,
      dstFs: explorerFs(dstFs),
      dstRemote,
    });
  }

  /**
   * @param action one of [copy, move, sync, bisync]
   * @param srcFs fs name, without colon
   * @param srcRemote  path of file, must be a directory, not a file.
   * @param dstFs fs name, without colon
   * @param dstRemote path of file, must be a directory, not a file.
   */
  private async rcSync(
    action: 'copy' | 'move' | 'sync' | 'bisync',
    srcFs: string,
    srcRemote: string,
    dstFs: string,
    dstRemote: string,
  ): Promise<void> {
    await this.rc.call<EmptyObj>('sync/' + action, {
      srcFs: explorerFs(srcFs) + srcRemote,
      dstFs: explorerFs(dstFs) + dstRemote,
    });
  }
}
