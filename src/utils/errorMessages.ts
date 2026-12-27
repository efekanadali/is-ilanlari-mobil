import type { ApiError } from '../api/client';

/** Çevrimdışı durumu ile sunucu hatasını kullanıcıya ayırt ettiren kısa başlık. */
export function getErrorTitle(error: ApiError): string {
  switch (error.kind) {
    case 'network':
      return 'Bağlantı kurulamadı';
    case 'not_found':
      return 'İlan bulunamadı';
    default:
      return 'Sunucu hatası';
  }
}
