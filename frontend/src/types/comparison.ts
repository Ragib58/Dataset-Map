import type { Dataset } from './dataset'

export interface ComparisonRow {
  upazila: string
  value_a: number | null
  value_b: number | null
  difference: number | null
  growth_percent: number | null
}

export interface ComparisonStats {
  highest_growth: ComparisonRow | null
  lowest_growth: ComparisonRow | null
  avg_growth: number
  max_increase: ComparisonRow | null
  max_decrease: ComparisonRow | null
}

export interface ComparisonResponse {
  dataset_a: Dataset
  dataset_b: Dataset
  column: string
  rows: ComparisonRow[]
  stats: ComparisonStats
}
