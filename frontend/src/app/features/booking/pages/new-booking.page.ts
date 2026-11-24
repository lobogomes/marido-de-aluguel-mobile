import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonBackButton,
  IonButtons, IonButton, IonItem, IonInput, IonTextarea,
  IonSelect, IonSelectOption, IonSpinner, IonCard, IonCardContent,
  IonIcon, IonDatetime, IonModal, IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { calendar, time, warning } from 'ionicons/icons';
import { BookingService, NewBookingData } from '../services/booking.service';
import { ProviderService } from '../../provider/services/provider.service';
import { URGENCY_OPTIONS } from '../../../shared/constants/categories';
import { Provider, UrgencyLevel } from '../../../shared/models';

@Component({
  selector: 'app-new-booking',
  standalone: true,
  imports: [
    CommonModule, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonBackButton, IonButtons, IonButton, IonItem, IonInput, IonTextarea,
    IonSelect, IonSelectOption, IonSpinner, IonCard, IonCardContent,
    IonIcon, IonDatetime, IonModal, IonLabel,
  ],
  templateUrl: './new-booking.page.html',
})
export class NewBookingPage implements OnInit {
  private router = inject(Router);
  private bookingService = inject(BookingService);
  private providerService = inject(ProviderService);

  urgencyOptions = URGENCY_OPTIONS;
  service = '';
  urgency: UrgencyLevel = 'normal';
  scheduledDate = '';
  scheduledTime = '';
  address = '';
  description = '';
  isSubmitting = signal(false);
  provider = signal<Provider | null>(null);
  providerServices = signal<string[]>([]);

  constructor() {
    addIcons({ calendar, time, warning });
  }

  async ngOnInit() {
    const pendingBooking = this.bookingService.pendingBooking();
    if (pendingBooking?.providerId) {
      try {
        const p = await this.providerService.getProviderById(pendingBooking.providerId);
        this.provider.set(p);
        this.providerServices.set(p.services);
      } catch {
        // Provider load failed
      }
    }
  }

  async onSubmit() {
    const p = this.provider();
    if (!p) return;
    this.isSubmitting.set(true);
    try {
      const data: NewBookingData = {
        providerId: p.id,
        service: this.service,
        urgency: this.urgency,
        scheduledDate: this.scheduledDate,
        scheduledTime: this.scheduledTime,
        address: this.address,
        description: this.description,
        estimatedPrice: p.priceRange.min,
      };
      const booking = await this.bookingService.createBooking(data);
      this.router.navigate(['/payment', booking.id]);
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
