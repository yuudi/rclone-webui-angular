import { inject, Injectable } from '@angular/core';
import { JobID, JobService } from '../job/job.service';
import {
  AppClipboard,
  EmptyObj,
  explorerFs,
  ExplorerLocation,
  joinExplorerPath,
} from './explorer.model';

@Injectable()
export class ExplorerTransferService {
  private readonly jobs = inject(JobService);

  async submit(
    source: AppClipboard,
    destination: ExplorerLocation,
  ): Promise<JobID<EmptyObj>[]> {
    const { type, backend, items } = source;
    const action = type === 'copy' ? $localize`copy` : $localize`move`;
    const srcFs = explorerFs(backend);
    const dstFs = explorerFs(destination.backend);
    const results = await Promise.allSettled(
      items.map((item) => {
        const dstRemote = joinExplorerPath(destination.path, item.Name);
        const summary = $localize`${action} "${item.Path}" to "${destination.backend}\:"`;
        return item.IsDir
          ? this.jobs.callAsync<EmptyObj>(
              'sync/' + type,
              {
                srcFs: srcFs + item.Path,
                dstFs: dstFs + dstRemote,
              },
              summary,
            )
          : this.jobs.callAsync<EmptyObj>(
              'operations/' + type + 'file',
              {
                srcFs,
                srcRemote: item.Path,
                dstFs,
                dstRemote,
              },
              summary,
            );
      }),
    );
    const ids: JobID<EmptyObj>[] = [];
    const errors: unknown[] = [];
    for (const result of results) {
      if (result.status === 'fulfilled') ids.push(result.value);
      else errors.push(result.reason);
    }
    if (errors.length) {
      throw new AggregateError(
        errors,
        errors
          .map((error) =>
            error instanceof Error ? error.message : String(error),
          )
          .join('\n'),
      );
    }
    return ids;
  }
}
