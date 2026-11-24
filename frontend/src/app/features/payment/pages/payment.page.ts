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
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/bookings"></ion-back-button>
        </ion-buttons>
        <ion-title>Pagamento</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      @if (booking(); as b) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>Resumo</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div class="summary-row"><span>Servico</span><strong>{{ b.service }}</strong></div>
            <div class="summary-row"><span>Profissional</span><strong>{{ b.provider.name }}</strong></div>
            <div class="summary-row"><span>Data</span><strong>{{ b.scheduledDate }} {{ b.scheduledTime }}</strong></div>
            <div class="summary-row total"><span>Total</span><strong>{{ b.estimatedPrice | currency:'BRL':'symbol':'1.0-0' }}</strong></div>
          </ion-card-content>
        </ion-card>

        @if (qrCode()) {
          <ion-card>
            <ion-card-header>
              <ion-card-title>QR Code PIX</ion-card-title>
            </ion-card-header>
            <ion-card-content class="qr-container">
              <img [src]="qrCode()" alt="QR Code PIX" class="qr-image" />
              <p>Escaneie o QR Code para pagar via PIX</p>
            </ion-card-content>
          </ion-card>
        }

        <h3>Forma de pagamento</h3>
        <ion-radio-group [(ngModel)]="selectedMethod" (ngModelChange)="selectedMethod = $event">
          @for (m of paymentMethods; track m.id) {
            <ion-item>
              <ion-icon [name]="m.icon" slot="start"></ion-icon>
              <ion-label>{{ m.label }}</ion-label>
              <ion-radio [value]="m.id" slot="end"></ion-radio>
            </ion-item>
          }
        </ion-radio-group>

        @if (isPaid()) {
          <div class="success">
            <ion-icon name="checkmark-circle" color="success" style="font-size: 48px;"></ion-icon>
            <h2>Pagamento confirmado!</h2>
            <ion-button expand="block" (click)="router.navigate(['/bookings'])">Ver agendamentos</ion-button>
          </div>
        } @else {
          <ion-button expand="block" [disabled]="paymentService.isProcessing()" (click)="onPay()" class="pay-btn">
            @if (paymentService.isProcessing()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              Pagar {{ b.estimatedPrice | currency:'BRL':'symbol':'1.0-0' }}
            }
          </ion-button>
        }
      }
    </ion-content>
  `,
  styles: [`
    .summary-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--app-border-color); }
    .summary-row.total { border-bottom: none; font-size: 18px; color: var(--ion-color-primary); }
    h3 { margin: 20px 0 12px; font-size: 16px; }
    .pay-btn { margin-top: 24px; }
    .success { text-align: center; padding: 32px 0; }
    .success h2 { color: var(--ion-color-success); }
    .qr-container { text-align: center; }
    .qr-image { max-width: 200px; margin: 0 auto; }
    .qr-container p { font-size: 13px; color: var(--app-text-secondary); margin-top: 8px; }
  `],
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
      if (existingPayment.status === 'APPROVED') {
        this.isPaid.set(true);
      }
      if (existingPayment.mpQrCode) {
        this.qrCode.set(existingPayment.mpQrCode);
      }
    }
  }

  async onPay() {
    const b = this.booking();
    if (!b) return;

    try {
      const payment = await this.paymentService.createPayment(b.id, this.selectedMethod, b.estimatedPrice);
      if (payment.mpQrCode) {
        this.qrCode.set(payment.mpQrCode);
      }
      if (payment.status === 'APPROVED') {
        this.isPaid.set(true);
      }
    } catch {
      // Payment error handled by error interceptor
    }
  }
}
