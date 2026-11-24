import { Component, input, output } from '@angular/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonButtons],
  templateUrl: './confirm-dialog.component.html',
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
