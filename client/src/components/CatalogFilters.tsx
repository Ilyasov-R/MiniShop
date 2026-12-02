import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { defaultFilters, resetFilters, setFilters } from '../store/catalogSlice';
import type { ProductFilters, SortKey } from '../types';
import styles from './CatalogFilters.module.css';

export default function CatalogFilters() {
  const dispatch = useAppDispatch();
  const applied = useAppSelector((s) => s.catalog.filters);

  // Локальная копия: поиск и цены применяются кнопкой, а не на каждый символ
  const [draft, setDraft] = useState<ProductFilters>(applied);

  const update = (patch: Partial<ProductFilters>) => setDraft((d) => ({ ...d, ...patch }));

  // Категорию меняют плитки сверху, поэтому берём её всегда из применённых фильтров
  const withCategory = (f: ProductFilters): ProductFilters => ({ ...f, categoryId: applied.categoryId });

  // Сортировка применяется сразу — это выбор из списка
  const applySort = (sort: SortKey) => {
    const next = withCategory({ ...draft, sort });
    setDraft(next);
    dispatch(setFilters(next));
  };

  const handleReset = () => {
    setDraft(defaultFilters);
    dispatch(resetFilters());
  };

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        dispatch(setFilters(withCategory(draft)));
      }}
    >
      <input
        className={styles.search}
        type="search"
        placeholder="Поиск по названию и описанию"
        aria-label="Поиск"
        value={draft.q}
        onChange={(e) => update({ q: e.target.value })}
      />

      <input
        className={styles.price}
        type="number"
        min="0"
        placeholder="Цена от"
        aria-label="Цена от"
        value={draft.minPrice}
        onChange={(e) => update({ minPrice: e.target.value })}
      />
      <input
        className={styles.price}
        type="number"
        min="0"
        placeholder="до"
        aria-label="Цена до"
        value={draft.maxPrice}
        onChange={(e) => update({ maxPrice: e.target.value })}
      />

      <select value={draft.sort} aria-label="Сортировка" onChange={(e) => applySort(e.target.value as SortKey)}>
        <option value="new">Сначала новые</option>
        <option value="price_asc">Сначала дешёвые</option>
        <option value="price_desc">Сначала дорогие</option>
      </select>

      <div className={styles.buttons}>
        <button className="btn" type="submit">
          Найти
        </button>
        <button className="btn-ghost" type="button" onClick={handleReset}>
          Сбросить
        </button>
      </div>
    </form>
  );
}
