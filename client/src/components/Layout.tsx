import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks';
import { logout } from '../store/authSlice';
import { selectCartCount } from '../store/cartSlice';
import styles from './Layout.module.css';

export default function Layout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const cartCount = useAppSelector(selectCartCount);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link;

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.logo}>
            MiniShop
          </Link>

          <nav className={styles.nav}>
            <NavLink to="/" end className={linkClass}>
              Каталог
            </NavLink>
            {user && (
              <NavLink to="/orders" className={linkClass}>
                Мои заказы
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <>
                <NavLink to="/admin/products" className={linkClass}>
                  Товары
                </NavLink>
                <NavLink to="/admin/orders" className={linkClass}>
                  Все заказы
                </NavLink>
              </>
            )}
          </nav>

          <div className={styles.right}>
            <NavLink to="/cart" className={linkClass}>
              Корзина
              {cartCount > 0 && <span className={styles.badge}>{cartCount}</span>}
            </NavLink>

            {user ? (
              <>
                <span className={styles.email}>{user.name || user.email}</span>
                <button className="btn-ghost" onClick={handleLogout}>
                  Выйти
                </button>
              </>
            ) : (
              <Link to="/login" className="btn" style={{ textDecoration: 'none' }}>
                Войти
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
