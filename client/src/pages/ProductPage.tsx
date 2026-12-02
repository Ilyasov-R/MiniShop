import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../api/client';
import { useAppDispatch, useAppSelector } from '../hooks';
import { addToCart } from '../store/cartSlice';
import { formatMoney, PLACEHOLDER_IMG } from '../utils/format';
import type { Product } from '../types';
import styles from './ProductPage.module.css';

export default function ProductPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const inCart = useAppSelector((s) => s.cart.items.find((i) => i.productId === Number(id))?.quantity ?? 0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get<Product>(`/products/${id}`)
      .then((res) => {
        if (!cancelled) setProduct(res.data);
      })
      .catch((e) => {
        if (!cancelled) setError(getErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    // защита от гонки: если пользователь ушёл на другой товар, старый ответ игнорируем
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <p className="muted">Загрузка…</p>;
  if (error || !product) {
    return (
      <div className={styles.page}>
        <p className="error">{error ?? 'Товар не найден'}</p>
        <Link to="/">Вернуться в каталог</Link>
      </div>
    );
  }

  const soldOut = product.stock === 0;
  const maxReached = inCart >= product.stock;

  return (
    <div className={styles.page}>
      <Link to="/">К каталогу</Link>

      <div className={`card ${styles.layout}`}>
        <img
          className={styles.image}
          src={product.imageUrl || PLACEHOLDER_IMG}
          alt={product.title}
          onError={(e) => {
            e.currentTarget.src = PLACEHOLDER_IMG;
          }}
        />

        <div className={styles.info}>
          <span className={styles.category}>{product.categoryName}</span>
          <h1>{product.title}</h1>
          <div className={styles.price}>{formatMoney(product.price)}</div>
          <p className={styles.description}>{product.description || 'Описание пока не добавлено.'}</p>

          <p className={soldOut ? 'error' : 'muted'}>
            {soldOut ? 'Нет в наличии' : `В наличии: ${product.stock} шт.`}
          </p>

          <div className={styles.actions}>
            <button className="btn" disabled={soldOut || maxReached} onClick={() => dispatch(addToCart(product))}>
              {maxReached && !soldOut ? 'Максимум в корзине' : 'Добавить в корзину'}
            </button>
            {inCart > 0 && (
              <button className="btn-ghost" onClick={() => navigate('/cart')}>
                В корзине: {inCart} — перейти
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
