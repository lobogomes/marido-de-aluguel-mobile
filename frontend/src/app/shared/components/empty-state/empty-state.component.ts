import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [IonIcon],
  template: `
    <div class="empty-state">
      <ion-icon [name]="icon()" class="empty-icon"></ion-icon>
      <h3>{{ title() }}</h3>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    .empty-state { text-align: center; padding: 48px 24px; }
    .empty-icon { font-size: 56px; color: var(--app-text-light); margin-bottom: 16px; }
    h3 { font-size: 16px; font-weight: 600; color: var(--app-text-primary); margin: 0 0 8px; }
    p { font-size: 14px; color: var(--app-text-secondary); margin: 0; }
  `],
})
export class EmptyStateComponent {
  icon = input('albums-outline');
  title = input('Nada por aqui');
  message = input('');
}
