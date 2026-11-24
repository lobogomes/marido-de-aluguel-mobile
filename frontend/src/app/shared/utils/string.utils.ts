export class StringUtils {
  static capitalize(value: string): string {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  }

  static truncate(value: string, maxLength: number, suffix = '...'): string {
    if (!value || value.length <= maxLength) return value;
    return value.substring(0, maxLength - suffix.length) + suffix;
  }

  static toSlug(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  static formatPhone(value: string): string {
    const digits = value.replace(/\D/g, '');
    if (digits.length === 11) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    }
    if (digits.length === 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return value;
  }

  static formatCPF(value: string): string {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 11) return value;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }

  static formatCEP(value: string): string {
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 8) return value;
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }

  static onlyDigits(value: string): string {
    return value.replace(/\D/g, '');
  }
}
