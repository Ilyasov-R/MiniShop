import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { deleteProduct, fetchProducts, resetFilters, setPage } from '../store/catalogSlice';
import ProductForm from '../components/ProductForm';
import Pagination from '../components/Pagination';
import { formatMoney } from '../utils/format';
import type { Product } from '../types';
import styles from './AdminProductsPage.module.css';

export default function AdminProductsPage() {
  const dispatch = useAppDispatch();
  const { items, page, pages, total, filters, loading, error } = useAppSelector((s) => s.catalog);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  // Заходя в админку, сбрасываем фильтры каталога, чтобы видеть все товары
  useEffect(() => {
    dispatch(resetFilters());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch, page, filters]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setFormOpen(true);
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Удалить товар «${p.title}»? Он пропадёт из каталога, старые заказы сохранятся.`)) return;
    const result = await dispatch(deleteProduct(p.id));
    if (result.meta.requestStatus === 'fulfilled') dispatch(fetchProducts());
  };

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <h1>Товары</h1>
        <button className="btn" onClick={openCreate}>
          + Добавить
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      <div className={loading ? `${styles.wrap} ${styles.loading}` : styles.wrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Название</th>
              <th>Категория</th>
              <th className={styles.right}>Цена</th>
              <th className={styles.right}>Остаток</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td className="muted">{p.categoryName}</td>
                <td className={styles.right}>{formatMoney(p.price)}</td>
                <td className={`${styles.right} ${p.stock === 0 ? styles.out : ''}`}>{p.stock}</td>
                <td className={styles.actions}>
                  <button className={styles.iconBtn} onClick={() => openEdit(p)}>
                    Изменить
                  </button>
                  <button className={`${styles.iconBtn} ${styles.danger}`} onClick={() => handleDelete(p)}>
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  Товаров пока нет
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} pages={pages} total={total} onChange={(p) => dispatch(setPage(p))} />

      {formOpen && (
        <ProductForm
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            dispatch(fetchProducts());
          }}
        />
      )}
    </div>
  );
}
