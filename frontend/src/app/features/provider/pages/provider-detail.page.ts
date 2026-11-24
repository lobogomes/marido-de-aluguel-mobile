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
  templateUrl: './provider-detail.page.html',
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
