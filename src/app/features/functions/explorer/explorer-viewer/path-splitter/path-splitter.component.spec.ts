import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PathSplitterComponent } from './path-splitter.component';

describe('PathSplitterComponent', () => {
  let component: PathSplitterComponent;
  let fixture: ComponentFixture<PathSplitterComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PathSplitterComponent],
      providers: [provideZonelessChangeDetection()],
    });
    fixture = TestBed.createComponent(PathSplitterComponent);
    fixture.componentRef.setInput('location', { backend: '', path: '' });
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it.each([
    ['other:docs', 'other', 'docs'],
    ['/docs', '', 'docs'],
    ['docs/report:final', 'remote', 'docs/report:final'],
    ['C:', 'C', ''],
  ])('emits one complete location for %s', (text, backend, path) => {
    fixture.componentRef.setInput('location', {
      backend: 'remote',
      path: 'old',
    });
    fixture.detectChanges();
    const navigate = vi.fn();
    component.locationChange.subscribe(navigate);
    const el: HTMLElement = fixture.nativeElement;
    el.querySelector('nav')!.click();
    fixture.detectChanges();
    const input = el.querySelector('input')!;
    expect(input.value).toBe('remote:old');
    input.value = text;
    input.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    expect(navigate).toHaveBeenCalledExactlyOnceWith({ backend, path });
  });

  it('focuses the input immediately and discards the draft when focus leaves the bar', async () => {
    const el: HTMLElement = fixture.nativeElement;
    const navigate = vi.fn();
    component.locationChange.subscribe(navigate);
    el.querySelector('nav')!.click();
    await fixture.whenStable();
    const input = el.querySelector('input')!;
    expect(document.activeElement).toBe(input);
    input.value = 'remote:draft';
    input.dispatchEvent(new Event('input'));
    input.blur();
    await fixture.whenStable();
    expect(el.querySelector('input')).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
    el.querySelector<HTMLButtonElement>('[aria-current]')!.click();
    await fixture.whenStable();
    expect(el.querySelector('input')!.value).toBe('/');
  });

  it('keeps ancestor navigation and copy separate from editing the current folder', () => {
    fixture.componentRef.setInput('location', {
      backend: 'remote',
      path: 'parent/child',
    });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const navigate = vi.fn();
    component.locationChange.subscribe(navigate);
    const crumbs = el.querySelectorAll<HTMLButtonElement>('nav button');
    crumbs[1].click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith({
      backend: 'remote',
      path: 'parent',
    });
    el.querySelector<HTMLButtonElement>('.copy-path')!.click();
    fixture.detectChanges();
    expect(el.querySelector('input')).toBeNull();
    crumbs[2].click();
    fixture.detectChanges();
    expect(el.querySelector('input')!.value).toBe('remote:parent/child');
  });

  it('allows keyboard focus to move to Save without discarding the draft', async () => {
    const el: HTMLElement = fixture.nativeElement;
    const navigate = vi.fn();
    component.locationChange.subscribe(navigate);
    el.querySelector('nav')!.click();
    await fixture.whenStable();
    const input = el.querySelector('input')!;
    input.value = 'remote:docs';
    input.dispatchEvent(new Event('input'));
    const save = el.querySelector<HTMLButtonElement>('[type="submit"]')!;
    save.focus();
    await fixture.whenStable();
    save.click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith({
      backend: 'remote',
      path: 'docs',
    });
  });
});
