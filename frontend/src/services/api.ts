import axios from 'axios';

// Get backend URL from Vite environment variables or fallback to standard local address
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Crucial for HTTP-only cookies transmission
  headers: {
    'Content-Type': 'application/json'
  }
});
