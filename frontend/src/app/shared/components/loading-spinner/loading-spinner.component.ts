import { Component, input } from '@angular/core';
import { IonSpinner } from '@ionic/angular/standalone';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [IonSpinner],
  template: `
    <div class="loading-container">
      <ion-spinner [name]="spinnerType()"></ion-spinner>
      @if (message()) {
        <p>{{ message() }}</p>
      }
    </div>
  `,
  styles: [`
    .loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 24px; }
    p { font-size: 14px; color: var(--app-text-secondary); margin: 12px 0 0; }
  `],
})
export class LoadingSpinnerComponent {
  message = input('');
  spinnerType = input<'crescent' | 'dots' | 'circular'>('crescent');
}
