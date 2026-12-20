import {
  ApplicationRef,
  createEnvironmentInjector,
  EnvironmentInjector,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { FsInfo } from '../backend/backend.model';
import { BackendService } from '../backend/backend.service';
import { ExplorerTabStore } from './explorer-tab.store';
import { DirectoryItem } from './explorer.model';
import { ExplorerService } from './explorer.service';

function file(path: string): DirectoryItem {
  return {
    IsDir: false,
    Path: path,
    Name: path.split('/').at(-1) ?? path,
    Size: 0,
    MimeType: 'text/plain',
    ModTime: new Date(0),
  };
}

function info(name: string): FsInfo {
  return {
    Features: { CanHaveEmptyDirectories: true } as FsInfo['Features'],
    Hashes: [],
    Name: name,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('ExplorerTabStore', () => {
  const listChildren = vi.fn<ExplorerService['listChildren']>();
  const getBackendInfo = vi.fn<BackendService['getBackendInfo']>();
  const tabInjectors: EnvironmentInjector[] = [];

  function createTab() {
    const injector = createEnvironmentInjector(
      [ExplorerTabStore],
      TestBed.inject(EnvironmentInjector),
    );
    tabInjectors.push(injector);
    return { injector, store: injector.get(ExplorerTabStore) };
  }

  function whenStable() {
    return TestBed.inject(ApplicationRef).whenStable();
  }

  beforeEach(() => {
    listChildren.mockReset().mockResolvedValue([]);
    getBackendInfo.mockReset().mockImplementation(async (name) => info(name));
    TestBed.configureTestingModule({
      providers: [
        { provide: ExplorerService, useValue: { listChildren } },
        { provide: BackendService, useValue: { getBackendInfo } },
      ],
    });
  });

  afterEach(() => {
    for (const injector of tabInjectors.splice(0)) {
      if (!injector.destroyed) {
        injector.destroy();
      }
    }
  });

  it('loads the local root only once initialized and reuses backend info across paths', async () => {
    const { store } = createTab();
    store.refresh();
    TestBed.tick();
    expect(store.location()).toEqual({ backend: '', path: '' });
    expect(store.directory.status()).toBe('idle');
    expect(store.info.status()).toBe('idle');
    expect(listChildren).not.toHaveBeenCalled();
    expect(getBackendInfo).not.toHaveBeenCalled();

    store.navigate({ backend: '', path: '' });
    await whenStable();
    expect(listChildren).toHaveBeenLastCalledWith('', '');
    expect(getBackendInfo).toHaveBeenCalledExactlyOnceWith('');
    expect(store.info.value()).toEqual(info(''));
    expect(store.canGoUp()).toBe(false);

    store.navigate({ backend: '', path: 'folder/nested/' });
    await whenStable();
    expect(store.canGoUp()).toBe(true);
    expect(listChildren).toHaveBeenLastCalledWith('', 'folder/nested/');

    store.goUp();
    await whenStable();
    expect(store.path()).toBe('folder');
    expect(listChildren).toHaveBeenLastCalledWith('', 'folder');
    expect(getBackendInfo).toHaveBeenCalledTimes(1);

    store.navigate({ backend: '', path: 'folder' });
    await whenStable();
    expect(listChildren).toHaveBeenCalledTimes(3);
  });

  it('ignores data and errors from the previous location', async () => {
    const oldListing = deferred<DirectoryItem[]>();
    const oldInfo = deferred<FsInfo>();
    const currentItems = [file('new/fresh.txt')];
    listChildren
      .mockReturnValueOnce(oldListing.promise)
      .mockResolvedValueOnce(currentItems);
    getBackendInfo.mockReturnValueOnce(oldInfo.promise);
    const { store } = createTab();

    store.navigate({ backend: 'old', path: 'old' });
    TestBed.tick();
    store.navigate({ backend: 'new', path: 'new' });
    await whenStable();

    oldListing.resolve([file('old/stale.txt')]);
    oldInfo.reject(new Error('Old backend failed'));
    await oldListing.promise;
    await expect(oldInfo.promise).rejects.toThrow('Old backend failed');
    expect(store.directory.value()).toEqual(currentItems);
    expect(store.info.value()).toEqual(info('new'));
    expect(store.info.error()).toBeUndefined();
  });

  it('refreshes an in-flight listing and keeps the newest result', async () => {
    const initial = deferred<DirectoryItem[]>();
    const refresh = deferred<DirectoryItem[]>();
    const currentItems = [file('current.txt')];
    listChildren
      .mockReturnValueOnce(initial.promise)
      .mockReturnValueOnce(refresh.promise)
      .mockResolvedValueOnce(currentItems);
    const { store } = createTab();
    store.navigate({ backend: 'remote', path: '' });
    TestBed.tick();

    store.refresh();
    TestBed.tick();
    store.refresh();
    await whenStable();

    initial.resolve([file('initial.txt')]);
    refresh.reject(new Error('Earlier refresh failed'));
    await initial.promise;
    await expect(refresh.promise).rejects.toThrow('Earlier refresh failed');
    expect(listChildren).toHaveBeenCalledTimes(3);
    expect(getBackendInfo).toHaveBeenCalledExactlyOnceWith('remote');
    expect(store.directory.value()).toEqual(currentItems);
    expect(store.directory.error()).toBeUndefined();
  });

  it('keeps selection and scroll per tab and resets them when navigating', async () => {
    const items = [file('folder/first.txt'), file('folder/second.txt')];
    listChildren.mockResolvedValue(items);
    const { store } = createTab();
    const otherTab = createTab().store;
    const location = { backend: 'remote', path: 'folder' };
    store.navigate(location);
    otherTab.navigate(location);
    await whenStable();

    store.toggleSelection(items[0]);
    store.scrollTop.set(120);
    expect(store.selectedItems()).toEqual([items[0]]);
    expect(otherTab.selectedItems()).toEqual([]);
    expect(otherTab.scrollTop()).toBe(0);

    store.toggleAll();
    expect(store.selectedItems()).toEqual(items);
    store.toggleAll();
    expect(store.selectedItems()).toEqual([]);
    store.toggleSelection(items[0]);
    store.toggleSelection({ ...items[0] });
    expect(store.selectedItems()).toEqual([]);

    store.toggleAll();
    const updatedItem = { ...items[0], Size: 100 };
    listChildren.mockResolvedValueOnce([updatedItem]);
    store.refresh();
    await whenStable();
    expect(store.selectedItems()).toEqual([updatedItem]);
    expect(store.scrollTop()).toBe(120);

    store.navigate({ backend: 'other', path: 'folder' });
    expect(store.selectedItems()).toEqual([]);
    expect(store.scrollTop()).toBe(0);
    await whenStable();
  });

  it('disposes pending resources with the tab injector', async () => {
    const pendingListing = deferred<DirectoryItem[]>();
    listChildren.mockReturnValueOnce(pendingListing.promise);
    const { injector, store } = createTab();
    store.navigate({ backend: 'first', path: '' });
    TestBed.tick();
    expect(store.directory.status()).toBe('loading');

    injector.destroy();
    const otherTab = createTab().store;
    otherTab.navigate({ backend: 'second', path: '' });
    await whenStable();
    pendingListing.resolve([file('closed.txt')]);
    await pendingListing.promise;
    expect(store.directory.status()).toBe('idle');
    expect(store.directory.value()).toBeUndefined();
    expect(otherTab.directory.value()).toEqual([]);
  });
});
