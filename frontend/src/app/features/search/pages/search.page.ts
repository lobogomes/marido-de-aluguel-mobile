import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
  IonSegment, IonSegmentButton, IonLabel, IonIcon, IonButton,
  IonChip, IonBackButton, IonButtons
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { options, close } from 'ionicons/icons';
import { ProviderCardComponent } from '../../../shared/components/provider-card/provider-card.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { CategoryService } from '../../home/services/category.service';
import { ProviderService } from '../../provider/services/provider.service';
import { Provider } from '../../../shared/models';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [
    CommonModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonSearchbar, IonSegment, IonSegmentButton, IonLabel, IonIcon,
    IonButton, IonChip, IonBackButton, IonButtons,
    ProviderCardComponent, LoadingSpinnerComponent, EmptyStateComponent,
  ],
  templateUrl: './search.page.html',
})
export class SearchPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  categoryService = inject(CategoryService);
  providerService = inject(ProviderService);

  searchTerm = signal('');
  selectedCategory = signal<string | null>(null);
  sortBy = signal<'avaliacao' | 'distancia' | 'preco'>('avaliacao');

  sortedProviders = computed(() => {
    const providers = [...this.providerService.providers()];
    switch (this.sortBy()) {
      case 'avaliacao': providers.sort((a, b) => b.rating - a.rating); break;
      case 'distancia': providers.sort((a, b) => (a.distance ?? 99) - (b.distance ?? 99)); break;
      case 'preco': providers.sort((a, b) => a.priceRange.min - b.priceRange.min); break;
    }
    return providers;
  });

  constructor() {
    addIcons({ options, close });
  }

  async ngOnInit() {
    await this.categoryService.loadCategories();
    this.route.queryParams.subscribe(params => {
      if (params['category']) {
        this.selectedCategory.set(params['category']);
      }
      this.doSearch();
    });
  }

  onSearch(event: CustomEvent) {
    this.searchTerm.set(event.detail.value ?? '');
    this.doSearch();
  }

  toggleCategory(catId: string) {
    this.selectedCategory.update(curr => curr === catId ? null : catId);
    this.doSearch();
  }

  onSortChange(event: CustomEvent) {
    this.sortBy.set(event.detail.value);
  }

  onProviderClick(provider: Provider) {
    this.router.navigate(['/provider', provider.id]);
  }

  private async doSearch() {
    await this.providerService.searchProviders({
      query: this.searchTerm() || undefined,
      categoryId: this.selectedCategory() ?? undefined,
    });
  }
}
