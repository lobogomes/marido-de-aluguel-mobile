import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonSegment, IonSegmentButton, IonLabel, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { calendarOutline } from 'ionicons/icons';
import { BookingService } from '../services/booking.service';
import { BookingCardComponent } from '../../../shared/components/booking-card/booking-card.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { Booking } from '../../../shared/models';

@Component({
  selector: 'app-booking-list',
  standalone: true,
  imports: [
    CommonModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonSegment, IonSegmentButton, IonLabel, IonIcon,
    BookingCardComponent, LoadingSpinnerComponent, EmptyStateComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Agendamentos</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-segment [value]="tab()" (ionChange)="tab.set($any($event).detail.value)">
        <ion-segment-button value="active"><ion-label>Ativos</ion-label></ion-segment-button>
        <ion-segment-button value="completed"><ion-label>Concluidos</ion-label></ion-segment-button>
      </ion-segment>

      @if (bookingService.isLoading()) {
        <app-loading-spinner message="Carregando agendamentos..." />
      } @else if (tab() === 'active') {
        @for (b of bookingService.activeBookings(); track b.id) {
          <app-booking-card [booking]="b" (cardClick)="onBookingClick($event)" />
        } @empty {
          <app-empty-state
            icon="calendar-outline"
            title="Nenhum agendamento ativo"
            message="Seus agendamentos ativos aparecerão aqui"
          />
        }
      } @else {
        @for (b of bookingService.completedBookings(); track b.id) {
          <app-booking-card [booking]="b" (cardClick)="onBookingClick($event)" />
        } @empty {
          <app-empty-state
            icon="calendar-outline"
            title="Nenhum agendamento concluido"
            message="Seus agendamentos concluidos aparecerão aqui"
          />
        }
      }
    </ion-content>
  `,
  styles: [`
    ion-segment { margin-bottom: 16px; }
  `],
})
export class BookingListPage implements OnInit {
  bookingService = inject(BookingService);
  private router = inject(Router);
  tab = signal<'active' | 'completed'>('active');

  constructor() {
    addIcons({ calendarOutline });
  }

  ngOnInit() {
    this.bookingService.loadBookings();
  }

  onBookingClick(booking: Booking) {
    if (!booking.paid) {
      this.router.navigate(['/payment', booking.id]);
    }
  }
}
