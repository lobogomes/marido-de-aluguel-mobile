import { Component, input, output } from '@angular/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ title() }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="cancelled.emit()">Fechar</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <p class="message">{{ message() }}</p>
      <div class="actions">
        <ion-button expand="block" fill="outline" (click)="cancelled.emit()">
          {{ cancelText() }}
        </ion-button>
        <ion-button expand="block" [color]="confirmColor()" (click)="confirmed.emit()">
          {{ confirmText() }}
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .message { font-size: 15px; color: var(--app-text-secondary); text-align: center; margin: 16px 0 24px; }
    .actions { display: flex; gap: 12px; }
    .actions ion-button { flex: 1; }
  `],
})
export class ConfirmDialogComponent {
  title = input('Confirmar');
  message = input('Tem certeza?');
  confirmText = input('Confirmar');
  cancelText = input('Cancelar');
  confirmColor = input('primary');

  confirmed = output<void>();
  cancelled = output<void>();
}
