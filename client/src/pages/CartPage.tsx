import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks';
import { clearCart, removeFromCart, selectCartTotal, setQuantity } from '../store/cartSlice';
import { formatMoney, PLACEHOLDER_IMG } from '../utils/format';
import styles from './CartPage.module.css';

export default function CartPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const items = useAppSelector((s) => s.cart.items);
  const total = useAppSelector(selectCartTotal);

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <h1>Корзина пуста</h1>
        <p className="muted">Добавьте что-нибудь из каталога.</p>
        <Link to="/" className="btn" style={{ textDecoration: 'none' }}>
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Корзина</h1>
        <button className="btn-ghost" onClick={() => dispatch(clearCart())}>
          Очистить
        </button>
      </div>

      <div className={styles.layout}>
        <div className={styles.list}>
          {items.map((item) => (
            <div key={item.productId} className={`card ${styles.item}`}>
              <img
                className={styles.image}
                src={item.imageUrl || PLACEHOLDER_IMG}
                alt={item.title}
                onError={(e) => {
                  e.currentTarget.src = PLACEHOLDER_IMG;
                }}
              />

              <div className={styles.info}>
                <Link to={`/product/${item.productId}`} className={styles.title}>
                  {item.title}
                </Link>
                <span className="muted">{formatMoney(item.price)} за шт.</span>
              </div>

              <div className={styles.qty}>
                <button
                  className="btn-ghost"
                  aria-label="Меньше"
                  disabled={item.quantity <= 1}
                  onClick={() => dispatch(setQuantity({ productId: item.productId, quantity: item.quantity - 1 }))}
                >
                  −
                </button>
                <span className={styles.qtyValue}>{item.quantity}</span>
                <button
                  className="btn-ghost"
                  aria-label="Больше"
                  disabled={item.quantity >= item.stock}
                  onClick={() => dispatch(setQuantity({ productId: item.productId, quantity: item.quantity + 1 }))}
                >
                  +
                </button>
              </div>

              <div className={styles.sum}>{formatMoney(item.price * item.quantity)}</div>

              <button
                className={styles.remove}
                aria-label={`Удалить ${item.title}`}
                onClick={() => dispatch(removeFromCart(item.productId))}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <aside className={`card ${styles.summary}`}>
          <h3>Итого</h3>
          <div className={styles.total}>{formatMoney(total)}</div>
          <button className="btn" onClick={() => navigate('/checkout')}>
            Оформить заказ
          </button>
        </aside>
      </div>
    </div>
  );
}
