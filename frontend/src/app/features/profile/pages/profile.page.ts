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
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Perfil</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      @if (authService.user(); as user) {
        <div class="profile-header">
          <ion-avatar>
            <img [src]="user.avatar ?? 'https://i.pravatar.cc/150?img=1'" [alt]="user.name" />
          </ion-avatar>
          <h2>{{ user.name }}</h2>
          <p>{{ user.email }}</p>
          <p>{{ user.phone }}</p>
          @if (user.type === 'prestador') {
            <ion-badge color="primary">Prestador</ion-badge>
          }
        </div>

        <ion-list>
          <ion-item button detail (click)="router.navigate(['/profile/edit'])">
            <ion-icon name="person" slot="start"></ion-icon>
            <ion-label>Editar Perfil</ion-label>
          </ion-item>
          <ion-item button detail (click)="router.navigate(['/profile/notifications'])">
            <ion-icon name="notifications" slot="start"></ion-icon>
            <ion-label>Notificacoes</ion-label>
          </ion-item>
          <ion-item button detail (click)="router.navigate(['/profile/settings'])">
            <ion-icon name="settings" slot="start"></ion-icon>
            <ion-label>Configuracoes</ion-label>
          </ion-item>
          <ion-item button detail (click)="router.navigate(['/profile/help'])">
            <ion-icon name="help-circle" slot="start"></ion-icon>
            <ion-label>Ajuda e Suporte</ion-label>
          </ion-item>
        </ion-list>

        <ion-button expand="block" fill="outline" color="danger" (click)="onLogout()" class="logout-btn">
          <ion-icon name="log-out" slot="start"></ion-icon>
          Sair
        </ion-button>
      } @else {
        <div class="guest">
          <p>Voce nao esta logado</p>
          <ion-button expand="block" (click)="router.navigate(['/auth/login'])">Entrar</ion-button>
        </div>
      }
    </ion-content>
  `,
  styles: [`
    .profile-header { text-align: center; margin-bottom: 24px; padding-top: 16px; }
    .profile-header ion-avatar { width: 80px; height: 80px; margin: 0 auto 12px; }
    .profile-header h2 { margin: 0; }
    .profile-header p { color: var(--app-text-secondary); margin: 2px 0; font-size: 14px; }
    .logout-btn { margin-top: 24px; }
    .guest { text-align: center; padding-top: 60px; }
  `],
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
