import type {PaymentContactConfig} from '../types/admin.ts';

export const DEFAULT_PAYMENT_CONTACT_CONFIG: PaymentContactConfig = {
  ownerName: 'Rakib',
  ownerGmail: 'rmr290141@gmail.com',
  bkashPersonalNumber: '01627230429',
  nagadPersonalNumber: '01627230429',
  whatsappNumber: '01605980679',
};

export function buildWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return 'https://wa.me/8801605980679';
  const normalized =
    digits.length === 11 && digits.startsWith('01') ? `88${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

export function buildMailtoUrl(email: string): string {
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'mailto:rmr290141@gmail.com';
  }
  return `mailto:${trimmed}`;
}
