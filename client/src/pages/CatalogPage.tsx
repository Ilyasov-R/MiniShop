import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { fetchProducts, setPage } from '../store/catalogSlice';
import Hero from '../components/Hero';
import CatalogFilters from '../components/CatalogFilters';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import styles from './CatalogPage.module.css';

export default function CatalogPage() {
  const dispatch = useAppDispatch();
  const { items, page, pages, total, filters, loading, error } = useAppSelector((s) => s.catalog);

  // Каталог перезагружается при смене страницы или фильтров
  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch, page, filters]);

  return (
    <div className={styles.page}>
      <Hero />
      <CatalogFilters />

      {error && <p className="error">{error}</p>}

      {!loading && items.length === 0 && !error ? (
        <p className={styles.empty}>
          Ничего не нашлось. Попробуйте изменить запрос или сбросить фильтры.
        </p>
      ) : (
        <div className={loading ? `${styles.grid} ${styles.loading}` : styles.grid}>
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <Pagination
        page={page}
        pages={pages}
        total={total}
        onChange={(p) => {
          dispatch(setPage(p));
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
