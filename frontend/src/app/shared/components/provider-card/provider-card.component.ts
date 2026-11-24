import { Component, input, output } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import {
  IonCard, IonCardContent, IonBadge, IonIcon, IonChip
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle, location, time } from 'ionicons/icons';
import { Provider } from '../../models';
import { StarRatingComponent } from '../star-rating/star-rating.component';

@Component({
  selector: 'app-provider-card',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, IonCard, IonCardContent, IonBadge, IonIcon, IonChip, StarRatingComponent],
  templateUrl: './provider-card.component.html',
})
export class ProviderCardComponent {
  provider = input.required<Provider>();
  cardClick = output<Provider>();

  constructor() {
    addIcons({ checkmarkCircle, location, time });
  }
}
