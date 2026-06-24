import api from './axios'
import type { ApiResponse } from '../types/auth'
import type {
  Dataset,
  DatasetListResponse,
  DatasetRow,
  DatasetRowsResponse,
  StatsResponse,
} from '../types/dataset'
import type { ComparisonResponse } from '../types/comparison'

export const datasetsApi = {
  list: (page = 1, perPage = 10, search = '') =>
    api
      .get<ApiResponse<DatasetListResponse>>('/datasets', {
        params: { page, per_page: perPage, search },
      })
      .then((r) => r.data.data),

  getById: (id: number) =>
    api.get<ApiResponse<Dataset>>(`/datasets/${id}`).then((r) => r.data.data),

  getRows: (
    id: number,
    page = 1,
    perPage = 20,
    sortBy = 'upazila',
    order: 'asc' | 'desc' = 'asc',
  ) =>
    api
      .get<ApiResponse<DatasetRowsResponse>>(`/datasets/${id}/rows`, {
        params: { page, per_page: perPage, sort_by: sortBy, order },
      })
      .then((r) => r.data.data),

  getAllRows: (id: number) =>
    api
      .get<ApiResponse<DatasetRow[]>>(`/datasets/${id}/all-rows`)
      .then((r) => r.data.data),

  delete: (id: number) => api.delete<ApiResponse<null>>(`/datasets/${id}`),

  upload: (formData: FormData) =>
    api
      .post<ApiResponse<Dataset>>('/datasets/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.data),

  stats: () =>
    api.get<ApiResponse<StatsResponse>>('/admin/stats').then((r) => r.data.data),

  comparison: (datasetAId: number, datasetBId: number, column: string) =>
    api
      .get<ApiResponse<ComparisonResponse>>('/comparison', {
        params: { dataset_a_id: datasetAId, dataset_b_id: datasetBId, column },
      })
      .then((r) => r.data.data),
}
