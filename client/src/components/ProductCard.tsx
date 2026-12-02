import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks';
import { addToCart } from '../store/cartSlice';
import { formatMoney, PLACEHOLDER_IMG } from '../utils/format';
import type { Product } from '../types';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const inCart = useAppSelector((s) => s.cart.items.find((i) => i.productId === product.id)?.quantity ?? 0);

  const soldOut = product.stock === 0;
  const maxReached = inCart >= product.stock;
  const lowStock = !soldOut && product.stock <= 5;

  const addLabel = soldOut
    ? 'Нет в наличии'
    : maxReached
      ? 'Весь остаток уже в корзине'
      : `Добавить в корзину: ${product.title}`;

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <Link to={`/product/${product.id}`} tabIndex={-1} aria-hidden="true">
          <img
            className={soldOut ? `${styles.image} ${styles.dim}` : styles.image}
            src={product.imageUrl || PLACEHOLDER_IMG}
            alt=""
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = PLACEHOLDER_IMG;
            }}
          />
        </Link>

        <span className={styles.price}>{formatMoney(product.price)}</span>

        {soldOut && <span className={styles.status}>Нет в наличии</span>}
        {lowStock && <span className={`${styles.status} ${styles.low}`}>Осталось {product.stock}</span>}

        <button
          className={inCart > 0 ? `${styles.add} ${styles.added}` : styles.add}
          disabled={soldOut || maxReached}
          aria-label={addLabel}
          onClick={() => dispatch(addToCart(product))}
        >
          {inCart > 0 ? inCart : '+'}
        </button>
      </div>

      <div className={styles.body}>
        <Link to={`/product/${product.id}`} className={styles.title}>
          {product.title}
        </Link>
        <span className={styles.category}>{product.categoryName}</span>
      </div>
    </article>
  );
}
