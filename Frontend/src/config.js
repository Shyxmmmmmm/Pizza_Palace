import axios from "axios"

const API_URL = "https://pizza-palace-backend-anfz.onrender.com"

axios.interceptors.request.use((config) => {
  const token = localStorage.getItem("token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default API_URL
