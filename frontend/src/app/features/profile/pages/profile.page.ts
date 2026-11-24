import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonList,
  IonItem, IonLabel, IonIcon, IonButton, IonAvatar, IonBadge
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  person, settings, notifications, helpCircle, logOut,
  chevronForward, star
} from 'ionicons/icons';
import { AuthService } from '../../auth/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule, IonHeader, IonToolbar, IonTitle, IonContent,
    IonList, IonItem, IonLabel, IonIcon, IonButton, IonAvatar, IonBadge,
  ],
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  authService = inject(AuthService);
  router = inject(Router);

  constructor() {
    addIcons({ person, settings, notifications, helpCircle, logOut, chevronForward, star });
  }

  onLogout() {
    this.authService.logout();
    this.router.navigate(['/auth/login']);
  }
}
