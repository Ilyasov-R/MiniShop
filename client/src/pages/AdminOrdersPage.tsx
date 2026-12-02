import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { fetchAllOrders, setOrderStatus } from '../store/ordersSlice';
import OrderCard from '../components/OrderCard';
import { STATUS_LABELS, STATUS_ORDER } from '../utils/format';
import type { OrderStatus } from '../types';
import styles from './AdminOrdersPage.module.css';

export default function AdminOrdersPage() {
  const dispatch = useAppDispatch();
  const { all, loading, error } = useAppSelector((s) => s.orders);
  const [status, setStatus] = useState<OrderStatus | ''>('');

  useEffect(() => {
    dispatch(fetchAllOrders(status));
  }, [dispatch, status]);

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Все заказы</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | '')}>
          <option value="">Все статусы</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      {!loading && all.length === 0 && !error && <p className="muted">Заказов не найдено</p>}

      <div className={styles.list}>
        {all.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            showUser
            actions={
              order.status !== 'cancelled' && (
                <select
                  value={order.status}
                  onChange={(e) => dispatch(setOrderStatus({ id: order.id, status: e.target.value as OrderStatus }))}
                  aria-label="Статус заказа"
                >
                  {STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              )
            }
          />
        ))}
      </div>
    </div>
  );
}
