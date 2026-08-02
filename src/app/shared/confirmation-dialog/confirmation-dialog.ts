import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-confirmation-dialog',
  template: `
    <dialog
      #dialog
      (cancel)="cancel($event)"
      [attr.aria-label]="title()"
      aria-describedby="confirmation-dialog-message"
    >
      <div class="dialog-panel">
        <header>
          <span class="warning-mark" aria-hidden="true">!</span>
          <div>
            <p class="eyebrow">Confirm deletion</p>
            <h2>{{ title() }}</h2>
          </div>
        </header>

        <p id="confirmation-dialog-message" class="message">{{ message() }}</p>

        <div class="actions">
          <button type="button" class="cancel-action" autofocus (click)="cancel()">Cancel</button>
          <button type="button" class="confirm-action" (click)="confirm()">
            {{ confirmLabel() }}
          </button>
        </div>
      </div>
    </dialog>
  `,
  styles: `
    :host {
      display: contents;
    }

    dialog {
      width: min(480px, calc(100vw - 32px));
      max-width: none;
      border: 0;
      border-radius: 12px;
      background: #ffffff;
      color: #17202a;
      box-shadow: 0 24px 70px rgb(23 32 42 / 28%);
      padding: 0;
    }

    dialog::backdrop {
      background: rgb(23 32 42 / 58%);
      backdrop-filter: blur(2px);
    }

    .dialog-panel {
      padding: 24px;
    }

    header {
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }

    .warning-mark {
      width: 40px;
      height: 40px;
      flex: 0 0 40px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: #ffe8e8;
      color: #b42323;
      font-size: 20px;
      font-weight: 900;
    }

    .eyebrow,
    h2,
    .message {
      margin: 0;
    }

    .eyebrow {
      color: #b42323;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    h2 {
      margin-top: 4px;
      font-size: 22px;
      line-height: 1.2;
    }

    .message {
      margin-top: 20px;
      color: #526173;
      line-height: 1.6;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 24px;
    }

    button {
      min-height: 42px;
      border: 0;
      border-radius: 8px;
      font: inherit;
      font-weight: 800;
      padding: 10px 16px;
      cursor: pointer;
    }

    button:focus-visible {
      outline: 3px solid rgb(36 107 254 / 32%);
      outline-offset: 2px;
    }

    .cancel-action {
      background: #e8edf5;
      color: #17202a;
    }

    .confirm-action {
      background: #c92a2a;
      color: #ffffff;
      box-shadow: 0 10px 20px rgb(180 35 35 / 20%);
    }

    .cancel-action:hover {
      background: #dce3ed;
    }

    .confirm-action:hover {
      background: #ad2020;
    }

    @media (max-width: 480px) {
      .dialog-panel {
        padding: 20px;
      }

      .actions {
        display: grid;
        grid-template-columns: 1fr;
      }

      button {
        width: 100%;
      }
    }
  `,
})
export class ConfirmationDialog {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Delete');
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly dialogElement = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialogElement().nativeElement;

      if (this.open() && !dialog.open) {
        dialog.showModal();
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
  }

  protected cancel(event?: Event): void {
    event?.preventDefault();
    this.cancelled.emit();
  }

  protected confirm(): void {
    this.confirmed.emit();
  }
}
