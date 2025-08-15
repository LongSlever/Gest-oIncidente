/**
 * Axios instance centralizado
 * Por quê? Define baseURL, interceptors e headers padrão.
 */
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 15000
});