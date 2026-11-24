import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { StringUtils } from './string.utils';

export class FormUtils {
  static cpfValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      const digits = StringUtils.onlyDigits(value);
      if (digits.length !== 11) return { cpf: true };
      if (/^(\d)\1{10}$/.test(digits)) return { cpf: true };

      let sum = 0;
      for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
      let remainder = (sum * 10) % 11;
      if (remainder === 10) remainder = 0;
      if (remainder !== parseInt(digits[9])) return { cpf: true };

      sum = 0;
      for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
      remainder = (sum * 10) % 11;
      if (remainder === 10) remainder = 0;
      if (remainder !== parseInt(digits[10])) return { cpf: true };

      return null;
    };
  }

  static phoneValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      const digits = StringUtils.onlyDigits(value);
      if (digits.length < 10 || digits.length > 11) return { phone: true };
      return null;
    };
  }

  static cepValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;
      const digits = StringUtils.onlyDigits(value);
      if (digits.length !== 8) return { cep: true };
      return null;
    };
  }

  static matchFields(field1: string, field2: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const val1 = control.get(field1)?.value;
      const val2 = control.get(field2)?.value;
      if (val1 && val2 && val1 !== val2) {
        control.get(field2)?.setErrors({ mismatch: true });
        return { mismatch: true };
      }
      return null;
    };
  }

  static getErrorMessage(fieldName: string, errors: ValidationErrors | null): string {
    if (!errors) return '';
    if (errors['required']) return `${fieldName} e obrigatorio`;
    if (errors['email']) return 'Email invalido';
    if (errors['minlength']) return `Minimo de ${errors['minlength'].requiredLength} caracteres`;
    if (errors['maxlength']) return `Maximo de ${errors['maxlength'].requiredLength} caracteres`;
    if (errors['cpf']) return 'CPF invalido';
    if (errors['phone']) return 'Telefone invalido';
    if (errors['cep']) return 'CEP invalido';
    if (errors['mismatch']) return 'Os campos nao conferem';
    return 'Campo invalido';
  }
}
