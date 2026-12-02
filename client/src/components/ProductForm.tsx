import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../hooks';
import { createProduct, updateProduct } from '../store/catalogSlice';
import type { Product } from '../types';
import styles from './ProductForm.module.css';

interface Props {
  editing: Product | null; // null — создаём новый товар
  onClose: () => void;
  onSaved: () => void;
}

export default function ProductForm({ editing, onClose, onSaved }: Props) {
  const dispatch = useAppDispatch();
  const categories = useAppSelector((s) => s.catalog.categories);

  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [price, setPrice] = useState(editing ? String(editing.price) : '');
  const [stock, setStock] = useState(editing ? String(editing.stock) : '');
  const [imageUrl, setImageUrl] = useState(editing?.imageUrl ?? '');
  const [categoryId, setCategoryId] = useState<number | ''>(editing?.categoryId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (categoryId === '') {
      setError('Выберите категорию');
      return;
    }

    const body = {
      title,
      description,
      price: Number(price),
      stock: Number(stock),
      imageUrl,
      categoryId,
    };

    setSaving(true);
    setError(null);

    const action = editing ? updateProduct({ id: editing.id, body }) : createProduct(body);
    const result = await dispatch(action);

    setSaving(false);
    if (result.meta.requestStatus === 'fulfilled') {
      onSaved();
    } else {
      setError((result.payload as string) ?? 'Не удалось сохранить');
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={`card ${styles.modal}`} onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>{editing ? 'Изменить товар' : 'Новый товар'}</h2>

        <label className={styles.field}>
          Название
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} required />
        </label>

        <label className={styles.field}>
          Категория
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}
            required
          >
            <option value="">Выберите…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.row}>
          <label className={styles.field}>
            Цена, ₽
            <input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </label>
          <label className={styles.field}>
            Остаток, шт.
            <input type="number" min="0" step="1" value={stock} onChange={(e) => setStock(e.target.value)} required />
          </label>
        </div>

        <label className={styles.field}>
          Ссылка на картинку
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" maxLength={500} />
        </label>

        <label className={styles.field}>
          Описание
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>

        {error && <p className="error">{error}</p>}

        <div className={styles.buttons}>
          <button className="btn-ghost" type="button" onClick={onClose}>
            Отмена
          </button>
          <button className="btn" type="submit" disabled={saving}>
            {saving ? 'Сохраняю…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </div>
  );
}
