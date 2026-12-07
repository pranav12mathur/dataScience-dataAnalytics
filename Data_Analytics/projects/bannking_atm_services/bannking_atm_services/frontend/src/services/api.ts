import axios from 'axios'

const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1', withCredentials: true })
let accessToken = sessionStorage.getItem('access_token')
export const setAccessToken = (token: string | null) => {
  accessToken = token
  if (token) sessionStorage.setItem('access_token', token)
  else sessionStorage.removeItem('access_token')
}
api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})
api.interceptors.response.use((response) => response, async (error) => {
  const request = error.config
  if (error.response?.status === 401 && !request?._retried && !request?.url?.includes('/auth/')) {
    request._retried = true
    try {
      const result = await api.post('/auth/refresh')
      setAccessToken(result.data.access_token)
      request.headers.Authorization = `Bearer ${result.data.access_token}`
      return api(request)
    } catch { setAccessToken(null) }
  }
  return Promise.reject(error)
})
export default api
