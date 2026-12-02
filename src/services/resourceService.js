import { apiClient, tokenOptions } from './apiClient.js'

export function createResourceService(resource, client = apiClient) {
  const collection = `${resource}/`
  const detail = (id) => `${collection}${encodeURIComponent(id)}/`
  return {
    async list({ signal } = {}) {
      return (await client.get(collection, { signal })).data
    },
    async get(id, { signal } = {}) {
      return (await client.get(detail(id), { signal })).data
    },
    async create(fields, token) {
      return (await client.post(collection, fields, ...(token ? [tokenOptions(token)] : []))).data
    },
    async update(id, fields, token) {
      return (await client.patch(detail(id), fields, ...(token ? [tokenOptions(token)] : []))).data
    },
    async remove(id, token) {
      await client.delete(detail(id), ...(token ? [tokenOptions(token)] : []))
    },
  }
}