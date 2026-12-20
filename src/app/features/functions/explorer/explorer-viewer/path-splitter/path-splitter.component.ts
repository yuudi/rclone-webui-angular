import { CdkCopyToClipboard } from '@angular/cdk/clipboard';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltip } from '@angular/material/tooltip';
import {
  ExplorerLocation,
  formatExplorerLocation,
  parseExplorerLocation,
} from '../../explorer.model';

@Component({
  selector: 'app-path-splitter',
  templateUrl: './path-splitter.component.html',
  styleUrl: './path-splitter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkCopyToClipboard, MatIcon, MatTooltip],
})
export class PathSplitterComponent {
  readonly location = input.required<ExplorerLocation>();
  readonly locationChange = output<ExplorerLocation>();

  protected readonly editingPath = signal<string | null>(null);
  protected readonly fullPath = computed(() =>
    formatExplorerLocation(this.location()),
  );
  protected readonly rootName = computed(() => {
    const { backend } = this.location();
    return backend ? backend + ':' : '/';
  });
  protected readonly pathParts = computed(() => {
    const parts: { name: string; fullPath: string }[] = [];
    let fullPath = '';
    for (const name of this.location().path.split('/')) {
      if (name) {
        fullPath = fullPath ? fullPath + '/' + name : name;
        parts.push({ name, fullPath });
      }
    }
    return parts;
  });

  private readonly pathInput =
    viewChild<ElementRef<HTMLInputElement>>('pathInput');
  private readonly breadcrumbs =
    viewChild<ElementRef<HTMLElement>>('breadcrumbs');
  private readonly snackBar = inject(MatSnackBar);

  constructor() {
    afterRenderEffect(() => {
      this.pathInput()?.nativeElement.focus();
    });
    afterRenderEffect(() => {
      this.pathParts();
      const breadcrumbs = this.breadcrumbs()?.nativeElement;
      breadcrumbs?.lastElementChild?.scrollIntoView?.({
        block: 'nearest',
        inline: 'end',
      });
    });
  }

  protected navigateToPath(path: string): void {
    this.locationChange.emit({ backend: this.location().backend, path });
  }

  protected pathCopied(copied: boolean): void {
    this.snackBar.open(
      copied
        ? $localize`Path copied to clipboard`
        : $localize`Could not copy path`,
      undefined,
      { duration: 3000 },
    );
  }

  protected startEdit(): void {
    this.editingPath.set(this.fullPath());
  }

  protected cancelEdit(): void {
    this.editingPath.set(null);
  }

  protected saveEdit(event: Event): void {
    event.preventDefault();
    const value = this.editingPath();
    if (value !== null) {
      this.locationChange.emit(
        parseExplorerLocation(value.trim(), this.location().backend),
      );
      this.cancelEdit();
    }
  }
}
