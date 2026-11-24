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
  templateUrl: './register.page.html',
})
export class RegisterPage {
  authService = inject(AuthService);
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
      await this.authService.register({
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
