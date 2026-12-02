import { useAppDispatch, useAppSelector } from '../hooks';
import { setFilters } from '../store/catalogSlice';
import styles from './Hero.module.css';

const TILE_CLASSES = [styles.t1, styles.t2, styles.t3, styles.t4];

// Верх каталога: заголовок и плитки категорий. Плитка = быстрый фильтр по категории.
export default function Hero() {
  const dispatch = useAppDispatch();
  const categories = useAppSelector((s) => s.catalog.categories);
  const filters = useAppSelector((s) => s.catalog.filters);

  const select = (categoryId: number | null) => dispatch(setFilters({ ...filters, categoryId }));

  return (
    <section className={styles.hero}>
      <div className={styles.lead}>
        <h1>Найдите нужное</h1>
        <p>Электроника, одежда, товары для дома и спорта. Выберите категорию или воспользуйтесь поиском ниже.</p>
      </div>

      <div className={styles.tiles}>
        <button
          className={`${styles.tile} ${styles.all}`}
          aria-pressed={filters.categoryId === null}
          onClick={() => select(null)}
        >
          Все товары
        </button>
        {categories.map((c, i) => (
          <button
            key={c.id}
            className={`${styles.tile} ${TILE_CLASSES[i % TILE_CLASSES.length]}`}
            aria-pressed={filters.categoryId === c.id}
            onClick={() => select(filters.categoryId === c.id ? null : c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>
    </section>
  );
}
