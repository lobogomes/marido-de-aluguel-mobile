import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { star, starHalf, starOutline } from 'ionicons/icons';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule, IonIcon],
  templateUrl: './star-rating.component.html',
})
export class StarRatingComponent {
  rating = input.required<number>();
  size = input(16);
  count = input(0);
  showCount = input(false);

  constructor() {
    addIcons({ star, starHalf, starOutline });
  }

  get stars() {
    const r = this.rating();
    const result = [];
    for (let i = 0; i < 5; i++) {
      if (r >= i + 1) {
        result.push({ index: i, icon: 'star' });
      } else if (r >= i + 0.5) {
        result.push({ index: i, icon: 'star-half' });
      } else {
        result.push({ index: i, icon: 'star-outline' });
      }
    }
    return result;
  }
}
