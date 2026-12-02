import type { ReactNode } from 'react';
import { formatDateTime, formatMoney, STATUS_LABELS } from '../utils/format';
import type { Order } from '../types';
import styles from './OrderCard.module.css';

interface Props {
  order: Order;
  showUser?: boolean; // в админке показываем, чей это заказ
  actions?: ReactNode;
}

export default function OrderCard({ order, showUser = false, actions }: Props) {
  return (
    <div className={`card ${styles.card}`}>
      <div className={styles.head}>
        <div>
          <strong>Заказ №{order.id}</strong>
          <div className="muted">
            {formatDateTime(order.createdAt)}
            {showUser && ` · ${order.userEmail}`}
          </div>
        </div>
        <span className={`${styles.badge} ${styles[order.status]}`}>{STATUS_LABELS[order.status]}</span>
      </div>

      <ul className={styles.items}>
        {order.items.map((i) => (
          <li key={i.productId}>
            <span>
              {i.title} × {i.quantity}
            </span>
            <span>{formatMoney(i.price * i.quantity)}</span>
          </li>
        ))}
      </ul>

      <div className={styles.address}>
        <span className="muted">Адрес:</span> {order.address}
      </div>

      <div className={styles.foot}>
        <strong className={styles.total}>{formatMoney(order.total)}</strong>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}
