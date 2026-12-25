import { api } from "./client";

export const getCoffees = () => api.get("/api/coffees");
export const createCoffee = (data) => api.post("/api/coffees", data);
export const updateCoffee = (id, data) => api.put(`/api/coffees/${id}`, data);
export const deleteCoffee = (id) => api.delete(`/api/coffees/${id}`);
export const getCoffeeById = (id) => api.get(`/api/coffees/${id}`);
