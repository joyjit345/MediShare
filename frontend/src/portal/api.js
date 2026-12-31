import axios from "axios";

const baseURL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");
export const publicApi = axios.create({ baseURL, timeout: 15000 });

export function makeApi(token, onUnauthorized) {
  const client = axios.create({
    baseURL, timeout: 15000,
    headers: { Authorization: "Bearer " + token }
  });
  client.interceptors.response.use(r => r, error => {
    if (error.response?.status === 401) onUnauthorized();
    return Promise.reject(error);
  });
  return client;
}

export function errorMessage(error) {
  return error.response?.data?.message || error.message || "Something went wrong. Please try again.";
}
