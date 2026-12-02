import type { OrderStatus } from '../types';

const moneyFmt = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 2,
});

export const formatMoney = (value: number) => moneyFmt.format(value);

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Ожидает оплаты',
  paid: 'Оплачен',
  shipped: 'Отправлен',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
};

export const STATUS_ORDER: OrderStatus[] = ['new', 'paid', 'shipped', 'delivered', 'cancelled'];

// Заглушка, если у товара нет картинки или она не загрузилась
export const PLACEHOLDER_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450"><rect width="100%" height="100%" fill="#e9ecf5"/><text x="50%" y="50%" fill="#9aa3b8" font-family="sans-serif" font-size="28" text-anchor="middle" dominant-baseline="middle">Нет фото</text></svg>'
  );
