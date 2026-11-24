import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [IonIcon],
  templateUrl: './empty-state.component.html',
})
export class EmptyStateComponent {
  icon = input('albums-outline');
  title = input('Nada por aqui');
  message = input('');
}
