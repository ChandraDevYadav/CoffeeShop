import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("authToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && sessionStorage.getItem("authToken") &&
      !error.config?.url?.includes("/auth/login")) {
    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("authUser");
    window.dispatchEvent(new Event("session-updated"));
    if (["/dashboard", "/manage", "/all-booking", "/orders", "/inventory", "/campaigns", "/reviews"].includes(window.location.pathname)) {
      window.location.replace("/login");
    }
  }
  return Promise.reject(error);
});
