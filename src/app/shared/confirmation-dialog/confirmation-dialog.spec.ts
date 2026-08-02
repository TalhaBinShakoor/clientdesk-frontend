import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmationDialog } from './confirmation-dialog';

describe('ConfirmationDialog', () => {
  let fixture: ComponentFixture<ConfirmationDialog>;

  beforeAll(() => {
    if (!HTMLDialogElement.prototype.showModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
        configurable: true,
        value(this: HTMLDialogElement): void {
          this.setAttribute('open', '');
        },
      });
    }

    if (!HTMLDialogElement.prototype.close) {
      Object.defineProperty(HTMLDialogElement.prototype, 'close', {
        configurable: true,
        value(this: HTMLDialogElement): void {
          this.removeAttribute('open');
        },
      });
    }
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ConfirmationDialog] }).compileComponents();

    fixture = TestBed.createComponent(ConfirmationDialog);
    fixture.componentRef.setInput('title', 'Delete request?');
    fixture.componentRef.setInput('message', 'This action cannot be undone.');
    fixture.detectChanges();
  });

  it('opens as a modal and renders the supplied content', () => {
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;

    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Delete request?');
    expect(dialog.textContent).toContain('This action cannot be undone.');
  });

  it('emits confirmation from the destructive action', () => {
    const confirmed = vi.fn();
    fixture.componentInstance.confirmed.subscribe(confirmed);

    const confirmButton = fixture.nativeElement.querySelector('.confirm-action') as HTMLButtonElement;
    confirmButton.click();

    expect(confirmed).toHaveBeenCalledOnce();
  });

  it('emits cancellation from both Cancel and Escape', () => {
    const cancelled = vi.fn();
    fixture.componentInstance.cancelled.subscribe(cancelled);

    const cancelButton = fixture.nativeElement.querySelector('.cancel-action') as HTMLButtonElement;
    cancelButton.click();

    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));

    expect(cancelled).toHaveBeenCalledTimes(2);
  });
});
