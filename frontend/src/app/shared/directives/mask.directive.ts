import { Directive, ElementRef, HostListener, input } from '@angular/core';
import { StringUtils } from '../utils/string.utils';

export type MaskType = 'phone' | 'cpf' | 'cep';

@Directive({
  selector: '[appMask]',
  standalone: true,
})
export class MaskDirective {
  appMask = input.required<MaskType>();

  constructor(private el: ElementRef<HTMLInputElement>) {}

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = StringUtils.onlyDigits(input.value);

    switch (this.appMask()) {
      case 'phone':
        input.value = this.applyPhoneMask(digits);
        break;
      case 'cpf':
        input.value = this.applyCpfMask(digits);
        break;
      case 'cep':
        input.value = this.applyCepMask(digits);
        break;
    }
  }

  private applyPhoneMask(digits: string): string {
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  }

  private applyCpfMask(digits: string): string {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
  }

  private applyCepMask(digits: string): string {
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
  }
}
