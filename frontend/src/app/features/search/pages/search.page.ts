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
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/home"></ion-back-button>
        </ion-buttons>
        <ion-title>Buscar</ion-title>
        <ion-button slot="end" fill="clear">
          <ion-icon name="options" slot="icon-only"></ion-icon>
        </ion-button>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar
          [value]="searchTerm()"
          (ionInput)="onSearch($event)"
          placeholder="Buscar servico ou profissional"
          [debounce]="400"
        ></ion-searchbar>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="filters">
        @for (cat of categoryService.categories(); track cat.id) {
          <ion-chip
            [outline]="selectedCategory() !== cat.id"
            [color]="selectedCategory() === cat.id ? 'primary' : 'medium'"
            (click)="toggleCategory(cat.id)"
          >
            {{ cat.name }}
            @if (selectedCategory() === cat.id) {
              <ion-icon name="close"></ion-icon>
            }
          </ion-chip>
        }
      </div>

      <ion-segment [value]="sortBy()" (ionChange)="onSortChange($event)">
        <ion-segment-button value="avaliacao"><ion-label>Avaliacao</ion-label></ion-segment-button>
        <ion-segment-button value="distancia"><ion-label>Distancia</ion-label></ion-segment-button>
        <ion-segment-button value="preco"><ion-label>Preco</ion-label></ion-segment-button>
      </ion-segment>

      @if (providerService.isLoading()) {
        <app-loading-spinner message="Buscando profissionais..." />
      } @else {
        <div class="results-count">{{ sortedProviders().length }} profissionais encontrados</div>

        @for (p of sortedProviders(); track p.id) {
          <app-provider-card [provider]="p" (cardClick)="onProviderClick($event)" />
        } @empty {
          <app-empty-state
            icon="search-outline"
            title="Nenhum profissional encontrado"
            message="Tente alterar os filtros ou buscar por outro termo"
          />
        }
      }
    </ion-content>
  `,
  styles: [`
    .filters { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 12px; }
    .results-count { font-size: 13px; color: var(--app-text-secondary); margin: 12px 0; }
  `],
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
