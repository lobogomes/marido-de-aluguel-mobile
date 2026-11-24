import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { star, starHalf, starOutline } from 'ionicons/icons';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule, IonIcon],
  template: `
    <span class="star-rating">
      @for (s of stars; track s.index) {
        <ion-icon [name]="s.icon" [style.color]="'#F39C12'" [style.font-size]="size() + 'px'"></ion-icon>
      }
      @if (showCount()) {
        <span class="rating-count">({{ count() }})</span>
      }
    </span>
  `,
  styles: [`
    .star-rating {
      display: inline-flex;
      align-items: center;
      gap: 1px;
    }
    .rating-count {
      margin-left: 4px;
      font-size: 12px;
      color: var(--app-text-secondary);
    }
  `],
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
