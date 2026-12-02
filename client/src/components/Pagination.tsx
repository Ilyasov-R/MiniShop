import styles from './Pagination.module.css';

interface Props {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, pages, total, onChange }: Props) {
  if (pages <= 1) return <p className="muted">Найдено: {total}</p>;

  return (
    <div className={styles.wrap}>
      <span className="muted">Найдено: {total}</span>
      <div className={styles.controls}>
        <button className="btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Назад
        </button>
        <span>
          {page} / {pages}
        </span>
        <button className="btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Вперёд
        </button>
      </div>
    </div>
  );
}
