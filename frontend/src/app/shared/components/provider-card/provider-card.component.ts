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
  template: `
    <ion-card (click)="cardClick.emit(provider())" button>
      <ion-card-content>
        <div class="provider-row">
          <img [src]="provider().avatar" [alt]="provider().name" class="avatar" />
          <div class="info">
            <div class="name-row">
              <strong>{{ provider().name }}</strong>
              @if (provider().verified) {
                <ion-icon name="checkmark-circle" color="primary"></ion-icon>
              }
            </div>
            <app-star-rating [rating]="provider().rating" [count]="provider().reviewCount" [showCount]="true" />
            <div class="meta">
              @if (provider().distance != null) {
                <span><ion-icon name="location"></ion-icon> {{ provider().distance }} km</span>
              }
              <span><ion-icon name="time"></ion-icon> {{ provider().responseTime }}</span>
            </div>
            <div class="price">
              A partir de {{ provider().priceRange.min | currency:'BRL':'symbol':'1.0-0' }}
            </div>
          </div>
        </div>
        <div class="services">
          @for (s of provider().services.slice(0, 3); track s) {
            <ion-chip outline="true">{{ s }}</ion-chip>
          }
        </div>
      </ion-card-content>
    </ion-card>
  `,
  styles: [`
    ion-card { margin: 8px 0; }
    .provider-row { display: flex; gap: 12px; }
    .avatar { width: 60px; height: 60px; border-radius: 50%; object-fit: cover; }
    .info { flex: 1; }
    .name-row { display: flex; align-items: center; gap: 4px; }
    .meta { display: flex; gap: 12px; font-size: 12px; color: var(--app-text-secondary); margin-top: 4px; }
    .meta ion-icon { font-size: 14px; vertical-align: middle; }
    .price { font-size: 13px; color: var(--ion-color-primary); font-weight: 600; margin-top: 4px; }
    .services { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
    ion-chip { font-size: 11px; height: 24px; }
  `],
})
export class ProviderCardComponent {
  provider = input.required<Provider>();
  cardClick = output<Provider>();

  constructor() {
    addIcons({ checkmarkCircle, location, time });
  }
}
