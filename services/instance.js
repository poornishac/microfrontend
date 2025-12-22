import axios from "axios";
import { getAuthTokenCookieName } from "src/utils/commonUtils";

// Helper function to get auth token from cookies (client-side only)
function getAuthTokenFromCookie() {
  // For development/testing: you can use a hardcoded token via environment variable
  // In production, always use tokens from cookies/localStorage
  const devToken = process.env.NEXT_PUBLIC_DEV_TOKEN;
  if (devToken && process.env.NEXT_PUBLIC_ENV_SERVER === 'development') {
    return devToken;
  }
  
  if (typeof document === 'undefined') {
    // Server-side: return null (we can't read cookies here)
    return null;
  }
  
  // Client-side: read from cookies
  const cookieName = getAuthTokenCookieName();
  const cookies = document.cookie.split(';');
  for (let cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === cookieName) {
      return decodeURIComponent(value);
    }
  }
  return null;
}

// Create axios instance without hardcoded token
let axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_ENDPOINT,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add request interceptor to dynamically add token from cookies
axiosInstance.interceptors.request.use(
  (config) => {
    // Get token from cookies for each request
    const token = getAuthTokenFromCookie();
    if (token) {
      config.headers.Authorization = `Token ${token}`;
      console.log('✅ Token found in cookie, adding to request');
    } else {
      console.warn('⚠️ No auth token found in cookies');
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to log errors
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error('❌ API Error:', error.response.status, error.response.data);
      if (error.response.status === 401 || error.response.status === 403) {
        console.error('⚠️ Authentication failed - token may be invalid or expired');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;

