import { computed, inject, Injectable, signal } from '@angular/core';
import { ExplorerTransferService } from './explorer-transfer.service';
import { AppClipboard, ExplorerLocation } from './explorer.model';

@Injectable()
export class ExplorerClipboardService {
  private readonly transfers = inject(ExplorerTransferService);
  private readonly value = signal<AppClipboard | null>(null);
  readonly clipboard = this.value.asReadonly();
  readonly count = computed(() => this.clipboard()?.items.length ?? 0);

  set(value: AppClipboard) {
    this.value.set({
      ...value,
      items: value.items.map((item) => ({ ...item })),
    });
  }

  clear() {
    this.value.set(null);
  }

  async paste({ backend, path }: ExplorerLocation): Promise<void> {
    const source = this.clipboard();
    if (!source?.items.length) return;
    // Consume once before submitting. A batch may have partially succeeded on error.
    this.clear();
    await this.transfers.submit(source, { backend, path });
  }
}
