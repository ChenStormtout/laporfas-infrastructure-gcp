import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://lapor-api-165857793401.asia-southeast2.run.app',
});

const AUTH = axios.create({
  baseURL: import.meta.env.VITE_AUTH_URL || 'https://lapor-auth-165857793401.asia-southeast2.run.app',
});

API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export { API, AUTH };