import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonBackButton,
  IonButtons, IonButton, IonIcon, IonBadge, IonChip, IonCard,
  IonCardContent, IonCardHeader, IonCardTitle
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { call, chatbubbles, checkmarkCircle, location, time, briefcase, star } from 'ionicons/icons';
import { Provider } from '../../../shared/models';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { ProviderService } from '../services/provider.service';
import { BookingService } from '../../booking/services/booking.service';

@Component({
  selector: 'app-provider-detail',
  standalone: true,
  imports: [
    CommonModule, CurrencyPipe, IonHeader, IonToolbar, IonTitle, IonContent,
    IonBackButton, IonButtons, IonButton, IonIcon, IonBadge, IonChip,
    IonCard, IonCardContent, IonCardHeader, IonCardTitle,
    StarRatingComponent, LoadingSpinnerComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/search"></ion-back-button>
        </ion-buttons>
        <ion-title>Perfil do Profissional</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      @if (isLoading()) {
        <app-loading-spinner message="Carregando perfil..." />
      } @else if (provider(); as p) {
        <div class="profile-header">
          <img [src]="p.avatar" [alt]="p.name" class="avatar" />
          <h2>
            {{ p.name }}
            @if (p.verified) {
              <ion-icon name="checkmark-circle" color="primary"></ion-icon>
            }
          </h2>
          <app-star-rating [rating]="p.rating" [count]="p.reviewCount" [showCount]="true" [size]="20" />
          <div class="stats">
            <div class="stat">
              <ion-icon name="briefcase"></ion-icon>
              <span>{{ p.completedJobs }} servicos</span>
            </div>
            <div class="stat">
              <ion-icon name="time"></ion-icon>
              <span>{{ p.responseTime }}</span>
            </div>
            <div class="stat">
              <ion-icon name="location"></ion-icon>
              <span>{{ p.distance }} km</span>
            </div>
          </div>
        </div>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Sobre</ion-card-title>
          </ion-card-header>
          <ion-card-content>{{ p.bio }}</ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Servicos</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <div class="services">
              @for (s of p.services; track s) {
                <ion-chip>{{ s }}</ion-chip>
              }
            </div>
            <div class="price-range">
              {{ p.priceRange.min | currency:'BRL':'symbol':'1.0-0' }} - {{ p.priceRange.max | currency:'BRL':'symbol':'1.0-0' }}
            </div>
          </ion-card-content>
        </ion-card>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Avaliacoes ({{ p.reviewCount }})</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            @for (r of p.reviews; track r.id) {
              <div class="review">
                <div class="review-header">
                  <strong>{{ r.clientName }}</strong>
                  <app-star-rating [rating]="r.rating" [size]="14" />
                </div>
                <p>{{ r.comment }}</p>
                <span class="review-meta">{{ r.service }} - {{ r.date }}</span>
              </div>
            }
          </ion-card-content>
        </ion-card>

        <div class="actions">
          <ion-button expand="block" (click)="onHire(p)">
            Contratar
          </ion-button>
          <div class="contact-buttons">
            <ion-button expand="block" fill="outline" (click)="onCall(p)">
              <ion-icon name="call" slot="start"></ion-icon>
              Ligar
            </ion-button>
            <ion-button expand="block" fill="outline" (click)="onChat(p)">
              <ion-icon name="chatbubbles" slot="start"></ion-icon>
              Chat
            </ion-button>
          </div>
        </div>
      }
    </ion-content>
  `,
  styles: [`
    .profile-header { text-align: center; margin-bottom: 16px; }
    .avatar { width: 100px; height: 100px; border-radius: 50%; object-fit: cover; margin-bottom: 8px; }
    .profile-header h2 { margin: 8px 0 4px; display: flex; align-items: center; justify-content: center; gap: 4px; }
    .stats { display: flex; justify-content: center; gap: 20px; margin-top: 12px; }
    .stat { display: flex; align-items: center; gap: 4px; font-size: 13px; color: var(--app-text-secondary); }
    .stat ion-icon { font-size: 16px; }
    .services { display: flex; flex-wrap: wrap; gap: 4px; }
    .price-range { margin-top: 12px; font-size: 15px; font-weight: 600; color: var(--ion-color-primary); }
    .review { padding: 12px 0; border-bottom: 1px solid var(--app-border-color); }
    .review:last-child { border-bottom: none; }
    .review-header { display: flex; justify-content: space-between; align-items: center; }
    .review p { font-size: 14px; margin: 4px 0; }
    .review-meta { font-size: 12px; color: var(--app-text-light); }
    .actions { margin-top: 16px; padding-bottom: 32px; }
    .contact-buttons { display: flex; gap: 8px; margin-top: 8px; }
    .contact-buttons ion-button { flex: 1; }
  `],
})
export class ProviderDetailPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private providerService = inject(ProviderService);
  private bookingService = inject(BookingService);

  provider = signal<Provider | null>(null);
  isLoading = signal(true);

  constructor() {
    addIcons({ call, chatbubbles, checkmarkCircle, location, time, briefcase, star });
  }

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    try {
      const provider = await this.providerService.getProviderById(id);
      this.provider.set(provider);
    } finally {
      this.isLoading.set(false);
    }
  }

  onHire(provider: Provider) {
    this.bookingService.setPendingBooking({ providerId: provider.id });
    this.router.navigate(['/booking/new']);
  }

  onCall(provider: Provider) {
    window.open(`tel:${provider.phone}`);
  }

  onChat(provider: Provider) {
    window.open(`https://wa.me/55${provider.phone.replace(/\D/g, '')}`);
  }
}
