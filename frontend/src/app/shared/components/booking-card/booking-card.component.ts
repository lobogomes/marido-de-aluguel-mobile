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
  templateUrl: './booking-card.component.html',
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
