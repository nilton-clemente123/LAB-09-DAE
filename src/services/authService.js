import { apiClient, tokenOptions } from './apiClient.js'

export const authService = {
  async login(credentials) {
    return (await apiClient.post('auth/login/', credentials)).data
  },
  async getIdentity(token, signal) {
    return (await apiClient.get('auth/me/', { ...tokenOptions(token), signal })).data
  },
  async logout(token) {
    await apiClient.post('auth/logout/', null, tokenOptions(token))
  },
}