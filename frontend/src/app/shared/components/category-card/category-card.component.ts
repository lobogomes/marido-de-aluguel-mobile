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
  templateUrl: './category-card.component.html',
})
export class CategoryCardComponent {
  category = input.required<ServiceCategory>();
  cardClick = output<ServiceCategory>();

  constructor() {
    addIcons({ flash, water, colorPalette, construct, snow, sparkles, laptop, leaf, business, shieldCheckmark, aperture, cube });
  }
}
