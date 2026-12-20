import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { connectionGuard } from './connection.guard';
import { ConnectionService, NoAuthentication } from './connection.service';

describe('connectionGuard', () => {
  const storageKey = 'rwa-connections';
  let savedStorage: string | null;
  let http: HttpTestingController;
  let connections: ConnectionService;

  const executeGuard = () =>
    TestBed.runInInjectionContext(() =>
      connectionGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  const captureLocalProbe = async () => {
    // The guard first reads the saved connections asynchronously.
    await new Promise((resolve) => setTimeout(resolve, 0));
    return http.expectOne({ method: 'POST', url: '/core/version' });
  };

  beforeEach(() => {
    savedStorage = localStorage.getItem(storageKey);
    localStorage.removeItem(storageKey);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    connections = TestBed.inject(ConnectionService);
  });

  afterEach(() => {
    http.verify();
    if (savedStorage === null) {
      localStorage.removeItem(storageKey);
    } else {
      localStorage.setItem(storageKey, savedStorage);
    }
  });

  it('activates a reachable local rclone without saving a connection', async () => {
    const activation = executeGuard();
    const probe = await captureLocalProbe();
    probe.flush({ version: 'v1.75.0' });

    expect(await activation).toBe(true);
    expect(connections.getActiveConnection()?.remoteAddress).toBe(
      window.location.origin,
    );
    expect(await connections.getConnectionsValue()).toEqual([]);
  });

  it('opens Connections when the local daemon is unavailable', async () => {
    const activation = executeGuard();
    const probe = await captureLocalProbe();
    probe.flush(null, { status: 502, statusText: 'Bad Gateway' });

    expect(((await activation) as UrlTree).toString()).toBe('/connection');
    expect(connections.getActiveConnection()).toBeNull();
  });

  it('continues using a sole saved remote with remembered authentication', async () => {
    const saved = await connections.saveConnection(
      { displayName: 'Remote', remoteAddress: 'https://example.test' },
      NoAuthentication,
    );

    expect(await executeGuard()).toBe(true);
    expect(connections.getActiveConnection()?.id).toBe(saved.id);
    http.expectNone('/core/version');
  });
});
