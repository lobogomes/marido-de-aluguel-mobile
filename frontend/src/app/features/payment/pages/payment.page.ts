import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonBackButton,
  IonButtons, IonButton, IonCard, IonCardContent, IonCardHeader,
  IonCardTitle, IonIcon, IonSpinner, IonRadioGroup, IonRadio,
  IonItem, IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { card, logoUsd, barcode, checkmarkCircle } from 'ionicons/icons';
import { BookingService } from '../../booking/services/booking.service';
import { PaymentService } from '../services/payment.service';
import { Booking, PaymentMethod } from '../../../shared/models';

const PAYMENT_METHODS: PaymentMethod[] = [
  { id: 'pix', type: 'pix', label: 'PIX', icon: 'logo-usd' },
  { id: 'credit', type: 'credito', label: 'Cartao de Credito', icon: 'card' },
  { id: 'debit', type: 'debito', label: 'Cartao de Debito', icon: 'card' },
];

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [
    CommonModule, CurrencyPipe, FormsModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonBackButton, IonButtons, IonButton, IonCard, IonCardContent,
    IonCardHeader, IonCardTitle, IonIcon, IonSpinner, IonRadioGroup,
    IonRadio, IonItem, IonLabel,
  ],
  templateUrl: './payment.page.html',
})
export class PaymentPage implements OnInit {
  private route = inject(ActivatedRoute);
  private bookingService = inject(BookingService);
  paymentService = inject(PaymentService);
  router = inject(Router);

  paymentMethods = PAYMENT_METHODS;
  selectedMethod = 'pix';
  booking = signal<Booking | null>(null);
  isPaid = signal(false);
  qrCode = signal<string | null>(null);

  constructor() {
    addIcons({ card, logoUsd, barcode, checkmarkCircle });
  }

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('bookingId');
    if (!id) return;
    const found = this.bookingService.bookings().find(b => b.id === id) ?? null;
    this.booking.set(found);
    const existingPayment = await this.paymentService.getPaymentByBooking(id);
    if (existingPayment) {
      if (existingPayment.status === 'APPROVED') this.isPaid.set(true);
      if (existingPayment.mpQrCode) this.qrCode.set(existingPayment.mpQrCode);
    }
  }

  async onPay() {
    const b = this.booking();
    if (!b) return;
    try {
      const payment = await this.paymentService.createPayment(b.id, this.selectedMethod, b.estimatedPrice);
      if (payment.mpQrCode) this.qrCode.set(payment.mpQrCode);
      if (payment.status === 'APPROVED') this.isPaid.set(true);
    } catch {
      // Payment error handled by error interceptor
    }
  }
}
