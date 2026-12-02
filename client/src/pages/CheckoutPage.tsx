import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks';
import { clearCart, selectCartTotal } from '../store/cartSlice';
import { createOrder } from '../store/ordersSlice';
import { formatMoney } from '../utils/format';
import styles from './CheckoutPage.module.css';

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const items = useAppSelector((s) => s.cart.items);
  const total = useAppSelector(selectCartTotal);

  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (items.length === 0 && !saving) return <Navigate to="/cart" replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const result = await dispatch(
      createOrder({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        address,
      })
    );

    if (result.meta.requestStatus === 'fulfilled') {
      dispatch(clearCart());
      navigate('/orders');
    } else {
      setError((result.payload as string) ?? 'Не удалось оформить заказ');
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <h1>Оформление заказа</h1>

      <div className={styles.layout}>
        <form className={`card ${styles.form}`} onSubmit={handleSubmit}>
          <label className={styles.field}>
            Адрес доставки
            <textarea
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Город, улица, дом, квартира"
              maxLength={300}
              required
            />
          </label>

          <p className="muted">
            Оплата в учебной версии имитируется: после оформления заказ появится в разделе «Мои заказы», где его можно
            «оплатить» одной кнопкой.
          </p>

          {error && <p className="error">{error}</p>}

          <div className={styles.buttons}>
            <Link to="/cart" className="btn-ghost" style={{ textDecoration: 'none' }}>
              Назад в корзину
            </Link>
            <button className="btn" type="submit" disabled={saving}>
              {saving ? 'Оформляю…' : `Оформить на ${formatMoney(total)}`}
            </button>
          </div>
        </form>

        <aside className={`card ${styles.summary}`}>
          <h3>Ваш заказ</h3>
          <ul className={styles.list}>
            {items.map((i) => (
              <li key={i.productId}>
                <span>
                  {i.title} × {i.quantity}
                </span>
                <span>{formatMoney(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className={styles.total}>
            <span>Итого</span>
            <span>{formatMoney(total)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
