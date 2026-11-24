import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  flash, water, colorPalette, construct, snow, sparkles,
  laptop, leaf, business, shieldCheckmark, aperture, cube
} from 'ionicons/icons';
import { ServiceCategory } from '../../models';

@Component({
  selector: 'app-category-card',
  standalone: true,
  imports: [CommonModule, IonIcon],
  template: `
    <button class="category-card" (click)="cardClick.emit(category())" [style.--cat-color]="category().color">
      <div class="icon-wrapper">
        <ion-icon [name]="category().icon" [style.color]="category().color"></ion-icon>
      </div>
      <span class="label">{{ category().name }}</span>
    </button>
  `,
  styles: [`
    .category-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 12px 8px;
      border: none;
      background: var(--ion-color-light);
      border-radius: 12px;
      cursor: pointer;
      width: 80px;
    }
    .icon-wrapper {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: color-mix(in srgb, var(--cat-color) 15%, transparent);
    }
    .icon-wrapper ion-icon { font-size: 24px; }
    .label { font-size: 11px; font-weight: 500; color: var(--ion-text-color); text-align: center; }
  `],
})
export class CategoryCardComponent {
  category = input.required<ServiceCategory>();
  cardClick = output<ServiceCategory>();

  constructor() {
    addIcons({ flash, water, colorPalette, construct, snow, sparkles, laptop, leaf, business, shieldCheckmark, aperture, cube });
  }
}
