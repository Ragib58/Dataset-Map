package dto

// ComparisonRequest binds the query parameters for a dataset comparison.
type ComparisonRequest struct {
	DatasetAID uint   `form:"dataset_a_id" binding:"required"`
	DatasetBID uint   `form:"dataset_b_id" binding:"required"`
	Column     string `form:"column"        binding:"required"`
}

// ComparisonRow holds per-upazila comparison figures.
// Pointer fields are nil when a dataset has no data for that upazila.
type ComparisonRow struct {
	Upazila       string   `json:"upazila"`
	ValueA        *float64 `json:"value_a"`
	ValueB        *float64 `json:"value_b"`
	Difference    *float64 `json:"difference"`
	GrowthPercent *float64 `json:"growth_percent"`
}

// ComparisonStats holds aggregate metrics across all comparison rows.
type ComparisonStats struct {
	HighestGrowth *ComparisonRow `json:"highest_growth"`
	LowestGrowth  *ComparisonRow `json:"lowest_growth"`
	AvgGrowth     float64        `json:"avg_growth"`
	MaxIncrease   *ComparisonRow `json:"max_increase"`
	MaxDecrease   *ComparisonRow `json:"max_decrease"`
}

// ComparisonResponse is the full payload returned by the comparison endpoint.
type ComparisonResponse struct {
	DatasetA DatasetResponse `json:"dataset_a"`
	DatasetB DatasetResponse `json:"dataset_b"`
	Column   string          `json:"column"`
	Rows     []ComparisonRow `json:"rows"`
	Stats    ComparisonStats `json:"stats"`
}
