import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface PaymentResponse {
  id: string;
  bookingId: string;
  method: string;
  status: string;
  amount: number;
  mpPaymentId?: string;
  mpQrCode?: string;
  createdAt: string;
}

type PaymentMethodApi = 'PIX' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'BOLETO';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);

  private readonly _isProcessing = signal(false);
  private readonly _currentPayment = signal<PaymentResponse | null>(null);

  readonly isProcessing = this._isProcessing.asReadonly();
  readonly currentPayment = this._currentPayment.asReadonly();

  async createPayment(bookingId: string, method: string, amount: number): Promise<PaymentResponse> {
    this._isProcessing.set(true);
    try {
      const methodMap: Record<string, PaymentMethodApi> = {
        pix: 'PIX',
        credit: 'CREDIT_CARD',
        credito: 'CREDIT_CARD',
        debit: 'DEBIT_CARD',
        debito: 'DEBIT_CARD',
        boleto: 'BOLETO',
      };

      const res = await firstValueFrom(
        this.http.post<PaymentResponse>(`${environment.apiUrl}/payments`, {
          bookingId,
          method: methodMap[method] ?? 'PIX',
          amount,
        })
      );
      this._currentPayment.set(res);
      return res;
    } finally {
      this._isProcessing.set(false);
    }
  }

  async getPaymentByBooking(bookingId: string): Promise<PaymentResponse | null> {
    try {
      const res = await firstValueFrom(
        this.http.get<PaymentResponse>(`${environment.apiUrl}/payments/booking/${bookingId}`)
      );
      this._currentPayment.set(res);
      return res;
    } catch {
      return null;
    }
  }

  isPaymentApproved(): boolean {
    return this._currentPayment()?.status === 'APPROVED';
  }
}
