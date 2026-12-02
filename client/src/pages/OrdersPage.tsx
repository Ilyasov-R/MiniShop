import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks';
import { cancelOrder, fetchMyOrders, payOrder } from '../store/ordersSlice';
import OrderCard from '../components/OrderCard';
import styles from './OrdersPage.module.css';

export default function OrdersPage() {
  const dispatch = useAppDispatch();
  const { mine, loading, error } = useAppSelector((s) => s.orders);

  useEffect(() => {
    dispatch(fetchMyOrders());
  }, [dispatch]);

  return (
    <div className={styles.page}>
      <h1>Мои заказы</h1>

      {error && <p className="error">{error}</p>}

      {!loading && mine.length === 0 && !error && (
        <p className="muted">
          Заказов пока нет. <Link to="/">Перейти в каталог</Link>
        </p>
      )}

      <div className={styles.list}>
        {mine.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            actions={
              order.status === 'new' && (
                <>
                  <button className="btn-danger" onClick={() => dispatch(cancelOrder(order.id))}>
                    Отменить
                  </button>
                  <button className="btn" onClick={() => dispatch(payOrder(order.id))}>
                    Оплатить
                  </button>
                </>
              )
            }
          />
        ))}
      </div>
    </div>
  );
}
