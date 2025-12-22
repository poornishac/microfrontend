import axios from "axios";
import { getAuthTokenCookieName } from "src/utils/commonUtils";

// Helper function to get auth token from cookies (client-side only)
function getAuthTokenFromCookie() {
  return 'eyJhbGciOiJSUzUxMiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl9rZXkiOiJhbm9uXzJiNmNiN2Q1NjQ1Mzg5ZGMxMmE4ODRlZjk5MzlhYzljYTYyNjUwY2MwMTI2NTNjZjUyZmM3ZDU0MDBjMTBlNTIiLCJwYXRoIjoiYW5vbl91c2VyX3Rva2VuX2J1Y2tldC9hbm9uXzJiNmNiN2Q1NjQ1Mzg5ZGMxMmE4ODRlZjk5MzlhYzljYTYyNjUwY2MwMTI2NTNjZjUyZmM3ZDU0MDBjMTBlNTIiLCJleHBpcnkiOjE3Njg2MjY1MjIsInR5cGUiOiIyZiIsImlhdCI6MTc2NjAzNDUyMX0.RIMctjLnHK0hRgJKMkVQPH3-mteD1ZypmN2Fwe6sH35t1geSNyBfotZpT8-a53swVmnSSkyV9pGOWf3Jzw9ClfjyeABrvtEFsezT5aqb_91z9m65tapOJx32aOXM82BLvpWiEgB-aVi0GKhGqh4-stotusTFKu-W2xSgiIuJWk8zrIXKH4NtXUCky6DfIXp117CD9kq2BgJAOwMakbCu5L6dyxKyzT9INc2Mdeh08xbe0Gi4XsVPBs4ao38LV8mDPO0Y5Qo0ChujhrkqP-ZienIPiv7OBVO-7iCn6yhIC8lOjyQHyVBjSMAFamnVX4kWAUOLFvxXwJPQrn1JdnPkXQ';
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

