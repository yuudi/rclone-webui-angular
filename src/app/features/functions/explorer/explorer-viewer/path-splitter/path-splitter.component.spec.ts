import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PathSplitterComponent } from './path-splitter.component';

describe('PathSplitterComponent', () => {
  let component: PathSplitterComponent;
  let fixture: ComponentFixture<PathSplitterComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PathSplitterComponent],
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
    el.querySelector<HTMLButtonElement>('[aria-label="Edit path"]')!.click();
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
});
