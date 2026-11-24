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
  templateUrl: './home.page.html',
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
