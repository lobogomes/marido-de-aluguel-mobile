import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonItem, IonInput, IonButton, IonSpinner, IonText, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { logIn } from 'ionicons/icons';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonContent, IonItem, IonInput, IonButton, IonSpinner, IonText, IonIcon,
  ],
  templateUrl: './login.page.html',
})
export class LoginPage {
  authService = inject(AuthService);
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
      await this.authService.login(this.email, this.password);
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
