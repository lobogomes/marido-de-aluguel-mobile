import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonItem,
  IonInput, IonButton, IonSpinner, IonText, IonSelect,
  IonSelectOption, IonBackButton, IonButtons
} from '@ionic/angular/standalone';
import { AuthService } from '../services/auth.service';
import { UserType } from '../../../shared/models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule, FormsModule, IonHeader, IonToolbar, IonTitle,
    IonContent, IonItem, IonInput, IonButton, IonSpinner, IonText,
    IonSelect, IonSelectOption, IonBackButton, IonButtons,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/auth/login"></ion-back-button>
        </ion-buttons>
        <ion-title>Criar Conta</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <form (ngSubmit)="onRegister()">
        <ion-item>
          <ion-input label="Nome completo" labelPlacement="floating" [(ngModel)]="name" name="name" required></ion-input>
        </ion-item>
        <ion-item>
          <ion-input label="Email" labelPlacement="floating" type="email" [(ngModel)]="email" name="email" required></ion-input>
        </ion-item>
        <ion-item>
          <ion-input label="Telefone" labelPlacement="floating" type="tel" [(ngModel)]="phone" name="phone" required></ion-input>
        </ion-item>
        <ion-item>
          <ion-input label="Senha" labelPlacement="floating" type="password" [(ngModel)]="password" name="password" required></ion-input>
        </ion-item>
        <ion-item>
          <ion-select label="Tipo de conta" [(ngModel)]="userType" name="type">
            <ion-select-option value="cliente">Cliente</ion-select-option>
            <ion-select-option value="prestador">Prestador</ion-select-option>
          </ion-select>
        </ion-item>

        @if (error()) {
          <ion-text color="danger"><p class="error">{{ error() }}</p></ion-text>
        }

        <ion-button expand="block" type="submit" [disabled]="authStore.isLoading()" class="register-btn">
          @if (authStore.isLoading()) {
            <ion-spinner name="crescent"></ion-spinner>
          } @else {
            Criar conta
          }
        </ion-button>
      </form>
    </ion-content>
  `,
  styles: [`
    ion-item { margin-bottom: 12px; }
    .register-btn { margin-top: 24px; }
    .error { font-size: 13px; text-align: center; margin-top: 8px; }
  `],
})
export class RegisterPage {
  authStore = inject(AuthService);
  router = inject(Router);

  name = '';
  email = '';
  phone = '';
  password = '';
  userType: UserType = 'cliente';
  error = signal('');

  async onRegister() {
    this.error.set('');
    try {
      await this.authStore.register({
        name: this.name,
        email: this.email,
        phone: this.phone,
        password: this.password,
        type: this.userType,
      });
      this.router.navigate(['/home']);
    } catch (e: any) {
      this.error.set(e.message ?? 'Erro ao criar conta');
    }
  }
}
