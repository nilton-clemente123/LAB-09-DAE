import { apiClient, tokenOptions } from './apiClient.js'

export const orderService = {
  async list(token, signal) {
    return (await apiClient.get('orders/', { ...tokenOptions(token), signal })).data
  },
  async create(items, token) {
    return (await apiClient.post('orders/', { items }, tokenOptions(token))).data
  },
}