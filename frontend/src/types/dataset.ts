export interface DatasetColumn {
  id: number
  column_name: string
  data_type: 'numeric' | 'string'
}

export interface DatasetRow {
  id: number
  upazila: string
  data: Record<string, number | string>
  created_at: string
}

export interface Dataset {
  id: number
  name: string
  year: number
  category: string
  description: string
  created_at: string
  row_count: number
  columns: DatasetColumn[]
  rows?: DatasetRow[]
}

export interface DatasetListResponse {
  data: Dataset[]
  total: number
  page: number
  per_page: number
}

export interface DatasetRowsResponse {
  data: DatasetRow[]
  total: number
  page: number
  per_page: number
  sort_by: string
  order: string
}

export interface StatsResponse {
  total_datasets: number
  total_rows: number
  latest_upload: string | null
  total_users: number
}
