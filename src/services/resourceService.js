import { apiClient } from './apiClient.js'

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
    async create(fields) {
      return (await client.post(collection, fields)).data
    },
    async update(id, fields) {
      return (await client.patch(detail(id), fields)).data
    },
    async remove(id) {
      await client.delete(detail(id))
    },
  }
}