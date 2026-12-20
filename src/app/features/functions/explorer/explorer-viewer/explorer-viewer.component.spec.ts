import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BackendService } from '../../backend/backend.service';
import { ExplorerClipboardService } from '../explorer-clipboard.service';
import { ExplorerTabStore } from '../explorer-tab.store';
import { DirectoryItem } from '../explorer.model';
import { ExplorerService } from '../explorer.service';
import { ExplorerViewerComponent } from './explorer-viewer.component';

describe('ExplorerViewerComponent', () => {
  let fixture: ComponentFixture<ExplorerViewerComponent>;
  let store: ExplorerTabStore;
  const listChildren = vi.fn<ExplorerService['listChildren']>();
  const uploadSmallFile = vi.fn<ExplorerService['uploadSmallFile']>();
  const item: DirectoryItem = {
    Path: 'reports/report.pdf',
    Name: 'report.pdf',
    IsDir: false,
    MimeType: 'application/pdf',
    Size: 100,
    ModTime: new Date(0),
  };

  beforeEach(async () => {
    listChildren.mockReset().mockResolvedValue([item]);
    uploadSmallFile.mockReset();
    TestBed.configureTestingModule({
      imports: [ExplorerViewerComponent],
      providers: [
        provideZonelessChangeDetection(),
        ExplorerTabStore,
        {
          provide: ExplorerClipboardService,
          useValue: { clipboard: signal(null), count: signal(0) },
        },
        {
          provide: ExplorerService,
          useValue: { listChildren, uploadSmallFile },
        },
        {
          provide: BackendService,
          useValue: { getBackendInfo: async () => ({ Features: {} }) },
        },
      ],
    });
    store = TestBed.inject(ExplorerTabStore);
    store.navigate({ backend: 'remote', path: 'reports' });
    fixture = TestBed.createComponent(ExplorerViewerComponent);
    fixture.componentRef.setInput('store', store);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders the directory and connects row selection to the tab store', () => {
    expect(
      fixture.nativeElement.querySelector(
        'button[aria-label="Item actions for report.pdf"]',
      ),
    ).toBeTruthy();
    const checkbox = fixture.nativeElement.querySelector(
      'input[aria-label="Select report.pdf"]',
    ) as HTMLInputElement;
    expect(checkbox).toBeTruthy();

    checkbox.click();
    fixture.detectChanges();

    expect(store.selectedItems()).toEqual([item]);
    expect(fixture.nativeElement.textContent).toContain('1 selected');
  });

  it.each([1, 2])(
    'ignores a second pointer click on a replacement folder even with click count %i',
    async (detail) => {
      const folder = { ...item, IsDir: true, Path: 'reports/a', Name: 'a' };
      listChildren
        .mockResolvedValueOnce([folder])
        .mockResolvedValueOnce([{ ...folder, Path: 'reports/a/b', Name: 'b' }]);
      store.refresh();
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const open = (count: number) =>
        el
          .querySelector<HTMLButtonElement>('.folder .item-name')!
          .dispatchEvent(
            new MouseEvent('click', {
              bubbles: true,
              detail: count,
              clientX: 100,
              clientY: 150,
            }),
          );
      open(1);
      await fixture.whenStable();
      expect(store.path()).toBe('reports/a');
      open(detail);
      expect(store.path()).toBe('reports/a');
      // Keyboard-generated clicks have detail zero and should remain immediate.
      open(0);
      expect(store.path()).toBe('reports/a/b');
    },
  );

  it('keeps selection when switching to grid view', () => {
    store.toggleSelection(item);
    const button = fixture.nativeElement.querySelector(
      'button[aria-label="Grid view"]',
    ) as HTMLButtonElement;
    button.click();
    fixture.detectChanges();

    expect(store.viewMode()).toBe('grid');
    const checkbox = fixture.nativeElement.querySelector(
      'input[aria-label="Select report.pdf"]',
    ) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
  });

  it('does not insert an upload into the directory opened while it was running', async () => {
    const el: HTMLElement = fixture.nativeElement;
    const file = new File(['test'], 'result.txt');
    let complete!: () => void;
    const pending = new Promise<Record<string, never>>((resolve) => {
      complete = () => resolve({});
    });
    uploadSmallFile.mockReturnValueOnce(pending);
    const input = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    el.querySelector<HTMLButtonElement>(
      'button[aria-label="Upload File"]',
    )!.click();
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    expect(uploadSmallFile).toHaveBeenCalledExactlyOnceWith(
      'remote',
      'reports',
      file,
    );
    listChildren.mockResolvedValueOnce([]);
    store.navigate({ backend: 'other', path: 'reports' });
    await fixture.whenStable();
    complete();
    await pending;
    await fixture.whenStable();
    expect(store.directory.value()).toEqual([]);
    expect(listChildren).toHaveBeenCalledTimes(2);
  });
});
