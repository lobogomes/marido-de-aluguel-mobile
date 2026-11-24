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
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/search"></ion-back-button>
        </ion-buttons>
        <ion-title>Novo Agendamento</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      @if (provider(); as p) {
        <ion-card>
          <ion-card-content>
            <div class="provider-info">
              <img [src]="p.avatar" [alt]="p.name" class="avatar" />
              <div>
                <strong>{{ p.name }}</strong>
                <p>{{ p.address }}</p>
              </div>
            </div>
          </ion-card-content>
        </ion-card>
      }

      <form (ngSubmit)="onSubmit()">
        <ion-item>
          <ion-select label="Servico" [(ngModel)]="service" name="service" placeholder="Selecione o servico">
            @for (s of providerServices(); track s) {
              <ion-select-option [value]="s">{{ s }}</ion-select-option>
            }
          </ion-select>
        </ion-item>

        <ion-item>
          <ion-select label="Urgencia" [(ngModel)]="urgency" name="urgency">
            @for (opt of urgencyOptions; track opt.id) {
              <ion-select-option [value]="opt.id">{{ opt.label }} - {{ opt.description }}</ion-select-option>
            }
          </ion-select>
        </ion-item>

        <ion-item>
          <ion-input label="Data" labelPlacement="floating" type="date" [(ngModel)]="scheduledDate" name="date" required></ion-input>
        </ion-item>

        <ion-item>
          <ion-input label="Horario" labelPlacement="floating" type="time" [(ngModel)]="scheduledTime" name="time" required></ion-input>
        </ion-item>

        <ion-item>
          <ion-input label="Endereco" labelPlacement="floating" [(ngModel)]="address" name="address" required></ion-input>
        </ion-item>

        <ion-item>
          <ion-textarea label="Descricao do problema" labelPlacement="floating" [(ngModel)]="description" name="description" rows="4"></ion-textarea>
        </ion-item>

        <ion-button expand="block" type="submit" [disabled]="isSubmitting()" class="submit-btn">
          @if (isSubmitting()) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            Confirmar Agendamento
          }
        </ion-button>
      </form>
    </ion-content>
  `,
  styles: [`
    .provider-info { display: flex; gap: 12px; align-items: center; }
    .avatar { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; }
    .provider-info p { font-size: 13px; color: var(--app-text-secondary); margin: 2px 0 0; }
    ion-item { margin-bottom: 12px; }
    .submit-btn { margin-top: 24px; }
  `],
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
        // Provider load failed — form still usable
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
