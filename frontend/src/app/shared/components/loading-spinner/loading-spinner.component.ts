import { Component, input } from '@angular/core';
import { IonSpinner } from '@ionic/angular/standalone';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [IonSpinner],
  templateUrl: './loading-spinner.component.html',
})
export class LoadingSpinnerComponent {
  message = input('');
  spinnerType = input<'crescent' | 'dots' | 'circular'>('crescent');
}
