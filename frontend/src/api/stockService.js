import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE ?? "http://localhost:8001/api",
  timeout: 30_000,
});

export const getHealth = () => api.get("/health").then((r) => r.data);

export const getHistory = (symbol, params = {}) =>
  api
    .get(`/stocks/${encodeURIComponent(symbol)}`, { params })
    .then((r) => r.data);

export const getForecast = (symbol, params = {}) =>
  api
    .get(`/forecast/${encodeURIComponent(symbol)}`, { params })
    .then((r) => r.data);
