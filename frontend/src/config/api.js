const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

const WS_URL = (
  import.meta.env.VITE_WS_URL || API_URL.replace(/^http/, "ws")
).replace(/\/$/, "");

export { API_URL, WS_URL };
