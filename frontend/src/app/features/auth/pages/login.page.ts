import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonItem,
  IonInput, IonButton, IonSpinner, IonText, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { logIn } from 'ionicons/icons';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, FormsModule, IonHeader, IonToolbar, IonTitle,
    IonContent, IonItem, IonInput, IonButton, IonSpinner, IonText, IonIcon,
  ],
  template: `
    <ion-content class="ion-padding">
      <div class="login-container">
        <div class="logo">
          <ion-icon name="log-in" color="primary" style="font-size: 64px;"></ion-icon>
          <h1>Marido de Aluguel</h1>
          <p>Encontre o profissional ideal</p>
        </div>

        <form (ngSubmit)="onLogin()">
          <ion-item>
            <ion-input
              label="Email"
              labelPlacement="floating"
              type="email"
              [(ngModel)]="email"
              name="email"
              required
            ></ion-input>
          </ion-item>

          <ion-item>
            <ion-input
              label="Senha"
              labelPlacement="floating"
              type="password"
              [(ngModel)]="password"
              name="password"
              required
            ></ion-input>
          </ion-item>

          @if (error()) {
            <ion-text color="danger">
              <p class="error">{{ error() }}</p>
            </ion-text>
          }

          <ion-button expand="block" type="submit" [disabled]="authStore.isLoading()" class="login-btn">
            @if (authStore.isLoading()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              Entrar
            }
          </ion-button>
        </form>

        <ion-button expand="block" fill="outline" (click)="router.navigate(['/auth/register'])">
          Criar conta
        </ion-button>

        <ion-button expand="block" fill="clear" size="small" (click)="quickLogin()">
          Entrar como visitante (demo)
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .login-container { max-width: 400px; margin: 0 auto; padding-top: 60px; }
    .logo { text-align: center; margin-bottom: 32px; }
    .logo h1 { font-size: 24px; font-weight: 700; color: var(--ion-color-primary); margin: 12px 0 4px; }
    .logo p { color: var(--app-text-secondary); }
    ion-item { margin-bottom: 12px; }
    .login-btn { margin-top: 20px; margin-bottom: 12px; }
    .error { font-size: 13px; text-align: center; margin-top: 8px; }
  `],
})
export class LoginPage {
  authStore = inject(AuthService);
  router = inject(Router);

  email = '';
  password = '';
  error = signal('');

  constructor() {
    addIcons({ logIn });
  }

  async onLogin() {
    this.error.set('');
    try {
      await this.authStore.login(this.email, this.password);
      this.router.navigate(['/home']);
    } catch (e: any) {
      this.error.set(e.message ?? 'Erro ao fazer login');
    }
  }

  async quickLogin() {
    this.email = 'amanda@email.com';
    this.password = 'demo';
    await this.onLogin();
  }
}
