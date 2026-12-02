import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks';
import { clearAuthError, login, register } from '../store/authSlice';
import styles from './AuthPage.module.css';

interface Props {
  mode: 'login' | 'register';
}

export default function AuthPage({ mode }: Props) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading, error } = useAppSelector((s) => s.auth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const isLogin = mode === 'login';
  // ProtectedRoute передаёт сюда страницу, на которую шёл пользователь
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  // при переключении между входом и регистрацией сбрасываем старую ошибку
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch, mode]);

  // после успешного входа возвращаем пользователя туда, куда он шёл
  useEffect(() => {
    if (user) navigate(from, { replace: true });
  }, [user, from, navigate]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isLogin) dispatch(login({ email, password }));
    else dispatch(register({ email, password, name }));
  };

  return (
    <div className={styles.page}>
      <form className={`card ${styles.form}`} onSubmit={handleSubmit}>
        <h1 className={styles.title}>{isLogin ? 'Вход' : 'Регистрация'}</h1>

        {!isLogin && (
          <label className={styles.field}>
            Имя
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Как к вам обращаться" maxLength={100} />
          </label>
        )}

        <label className={styles.field}>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </label>

        <label className={styles.field}>
          Пароль
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Минимум 6 символов"
            minLength={6}
            required
          />
        </label>

        {error && <p className="error">{error}</p>}

        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Подождите…' : isLogin ? 'Войти' : 'Зарегистрироваться'}
        </button>

        <p className={styles.switch}>
          {isLogin ? (
            <>
              Нет аккаунта?{' '}
              <Link to="/register" state={location.state}>
                Регистрация
              </Link>
            </>
          ) : (
            <>
              Уже есть аккаунт?{' '}
              <Link to="/login" state={location.state}>
                Войти
              </Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
