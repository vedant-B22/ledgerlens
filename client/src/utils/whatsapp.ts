export function buildWhatsAppUrl(text: string, phone?: string): string {
  const cleanPhone = phone ? phone.replace(/\D/g, '') : '';
  const encoded = encodeURIComponent(text);
  if (cleanPhone.length === 10) {
    return `https://wa.me/91${cleanPhone}?text=${encoded}`;
  }
  if (cleanPhone.length > 10) {
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
