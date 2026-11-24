import { Component, input, output } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import {
  IonCard, IonCardContent, IonBadge, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { calendar, time } from 'ionicons/icons';
import { Booking, BookingStatus } from '../../models';
import { Colors } from '../../constants/colors';

@Component({
  selector: 'app-booking-card',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, IonCard, IonCardContent, IonBadge, IonIcon],
  template: `
    <ion-card (click)="cardClick.emit(booking())" button>
      <ion-card-content>
        <div class="header">
          <strong>{{ booking().service }}</strong>
          <ion-badge [style.--background]="statusColor(booking().status)">
            {{ statusLabel(booking().status) }}
          </ion-badge>
        </div>
        <div class="provider">{{ booking().provider.name }}</div>
        <div class="meta">
          <span><ion-icon name="calendar"></ion-icon> {{ booking().scheduledDate }}</span>
          <span><ion-icon name="time"></ion-icon> {{ booking().scheduledTime }}</span>
        </div>
        <div class="price">
          {{ (booking().finalPrice ?? booking().estimatedPrice) | currency:'BRL':'symbol':'1.0-0' }}
        </div>
      </ion-card-content>
    </ion-card>
  `,
  styles: [`
    ion-card { margin: 8px 0; }
    .header { display: flex; justify-content: space-between; align-items: center; }
    .provider { font-size: 13px; color: var(--app-text-secondary); margin-top: 4px; }
    .meta { display: flex; gap: 12px; font-size: 12px; color: var(--app-text-secondary); margin-top: 8px; }
    .meta ion-icon { font-size: 14px; vertical-align: middle; }
    .price { font-size: 15px; font-weight: 600; color: var(--ion-color-primary); margin-top: 8px; }
  `],
})
export class BookingCardComponent {
  booking = input.required<Booking>();
  cardClick = output<Booking>();

  constructor() {
    addIcons({ calendar, time });
  }

  statusColor(status: BookingStatus): string {
    return Colors.status[status];
  }

  statusLabel(status: BookingStatus): string {
    const labels: Record<BookingStatus, string> = {
      pendente: 'Pendente',
      confirmado: 'Confirmado',
      em_andamento: 'Em andamento',
      concluido: 'Concluido',
      cancelado: 'Cancelado',
    };
    return labels[status];
  }
}
