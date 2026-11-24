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
  templateUrl: './booking-list.page.html',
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
