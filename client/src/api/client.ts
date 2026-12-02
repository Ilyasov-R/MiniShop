import axios from 'axios';

export const TOKEN_KEY = 'minishop_token';

// В разработке работает прокси Vite (/api), в продакшене адрес бэкенда берётся из VITE_API_URL
export const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api` });

// Подставляем JWT в каждый запрос
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Достаём человекочитаемое сообщение об ошибке из ответа сервера
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? 'Не удалось связаться с сервером';
  }
  return 'Что-то пошло не так';
}
