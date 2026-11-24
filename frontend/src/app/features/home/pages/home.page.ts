import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
  IonIcon, IonButton
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { notifications } from 'ionicons/icons';
import { AuthService } from '../../auth/services/auth.service';
import { CategoryService } from '../services/category.service';
import { ProviderService } from '../../provider/services/provider.service';
import { CategoryCardComponent } from '../../../shared/components/category-card/category-card.component';
import { ProviderCardComponent } from '../../../shared/components/provider-card/provider-card.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { ServiceCategory, Provider } from '../../../shared/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonSearchbar, IonIcon, IonButton,
    CategoryCardComponent, ProviderCardComponent, LoadingSpinnerComponent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <span class="greeting">Ola, {{ authService.user()?.name?.split(' ')[0] ?? 'Visitante' }}</span>
        </ion-title>
        <ion-button slot="end" fill="clear" (click)="router.navigate(['/notifications'])">
          <ion-icon name="notifications" slot="icon-only"></ion-icon>
        </ion-button>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-searchbar
        placeholder="O que voce precisa?"
        (ionFocus)="router.navigate(['/search'])"
        [debounce]="300"
      ></ion-searchbar>

      <section class="section">
        <h3>Categorias</h3>
        @if (isLoading()) {
          <app-loading-spinner message="Carregando categorias..." />
        } @else {
          <div class="categories-grid">
            @for (cat of categories(); track cat.id) {
              <app-category-card [category]="cat" (cardClick)="onCategoryClick($event)" />
            }
          </div>
        }
      </section>

      <section class="section">
        <div class="section-header">
          <h3>Destaques perto de voce</h3>
          <ion-button fill="clear" size="small" (click)="router.navigate(['/search'])">Ver todos</ion-button>
        </div>
        @for (p of featuredProviders(); track p.id) {
          <app-provider-card [provider]="p" (cardClick)="onProviderClick($event)" />
        }
      </section>
    </ion-content>
  `,
  styles: [`
    .greeting { font-size: 18px; font-weight: 600; }
    .section { margin-top: 20px; }
    .section h3 { font-size: 16px; font-weight: 600; margin-bottom: 12px; }
    .section-header { display: flex; justify-content: space-between; align-items: center; }
    .categories-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
    }
  `],
})
export class HomePage implements OnInit {
  authService = inject(AuthService);
  private categoryService = inject(CategoryService);
  private providerService = inject(ProviderService);
  router = inject(Router);

  categories = this.categoryService.categories;
  featuredProviders = signal<Provider[]>([]);
  isLoading = signal(true);

  constructor() {
    addIcons({ notifications });
  }

  async ngOnInit() {
    try {
      await this.categoryService.loadCategories();
      const providers = await this.providerService.searchProviders({ size: 4 });
      this.featuredProviders.set(providers.filter(p => p.available).slice(0, 4));
    } finally {
      this.isLoading.set(false);
    }
  }

  onCategoryClick(cat: ServiceCategory) {
    this.router.navigate(['/search'], { queryParams: { category: cat.id } });
  }

  onProviderClick(provider: Provider) {
    this.router.navigate(['/provider', provider.id]);
  }
}
