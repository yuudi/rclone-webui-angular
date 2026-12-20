import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { environment } from 'src/environments/environment';
import { ConnectionService, NotSaved } from './connection.service';
import { RemoteControlService } from './remote-control.service';

export const connectionGuard: CanActivateFn = async () => {
  const connectionService = inject(ConnectionService);
  if (connectionService.getActiveConnection()) {
    return true;
  }

  if (environment.connectSelf) {
    connectionService.activateLocalConnection();
    return true;
  }

  const router = inject(Router);
  const isDevelopment = environment.environment === 'development';
  const remoteControl = isDevelopment ? inject(RemoteControlService) : null;
  const connections = await connectionService.getConnectionsValue();
  const [first] = connections;
  const savedConnection =
    connections.length === 1 && first?.authentication !== NotSaved
      ? first
      : undefined;

  if (savedConnection && (!remoteControl || !savedConnection.isSameOrigin)) {
    await connectionService.activateConnection(savedConnection.id);
    return true;
  }

  if (remoteControl) {
    const localAvailable = await remoteControl.hasLocalRclone(
      savedConnection?.authentication ?? undefined,
    );
    if (connectionService.getActiveConnection()) {
      return true;
    }
    if (localAvailable) {
      if (savedConnection) {
        await connectionService.activateConnection(savedConnection.id);
      } else {
        connectionService.activateLocalConnection();
      }
      return true;
    }
  }

  return router.createUrlTree(['/connection']);
};
