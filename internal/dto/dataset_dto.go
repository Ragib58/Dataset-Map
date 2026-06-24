package dto

import (
	"encoding/json"
	"time"
)

// UploadDatasetRequest binds the multipart form fields sent with the CSV file.
type UploadDatasetRequest struct {
	Name        string `form:"name"        binding:"required,min=1,max=255"`
	Year        int    `form:"year"        binding:"required,min=1900,max=2100"`
	Category    string `form:"category"    binding:"omitempty,max=100"`
	Description string `form:"description" binding:"omitempty"`
}

// DatasetColumnResponse represents a single dynamic column descriptor.
type DatasetColumnResponse struct {
	ID         uint   `json:"id"`
	ColumnName string `json:"column_name"`
	DataType   string `json:"data_type"`
}

// DatasetRowResponse represents one parsed data row.
type DatasetRowResponse struct {
	ID        uint            `json:"id"`
	Upazila   string          `json:"upazila"`
	Data      json.RawMessage `json:"data"`
	CreatedAt time.Time       `json:"created_at"`
}

// DatasetResponse is the full dataset payload returned from the API.
type DatasetResponse struct {
	ID          uint                    `json:"id"`
	Name        string                  `json:"name"`
	Year        int                     `json:"year"`
	Category    string                  `json:"category"`
	Description string                  `json:"description"`
	CreatedAt   time.Time               `json:"created_at"`
	RowCount    int64                   `json:"row_count"`
	Columns     []DatasetColumnResponse `json:"columns"`
	Rows        []DatasetRowResponse    `json:"rows,omitempty"`
}

// DatasetListResponse wraps paginated dataset results.
type DatasetListResponse struct {
	Data    []DatasetResponse `json:"data"`
	Total   int64             `json:"total"`
	Page    int               `json:"page"`
	PerPage int               `json:"per_page"`
}

// DatasetRowsResponse wraps paginated row results for a single dataset.
type DatasetRowsResponse struct {
	Data    []DatasetRowResponse `json:"data"`
	Total   int64                `json:"total"`
	Page    int                  `json:"page"`
	PerPage int                  `json:"per_page"`
	SortBy  string               `json:"sort_by"`
	Order   string               `json:"order"`
}

// StatsResponse holds dashboard aggregate statistics.
type StatsResponse struct {
	TotalDatasets int64      `json:"total_datasets"`
	TotalRows     int64      `json:"total_rows"`
	LatestUpload  *time.Time `json:"latest_upload"`
	TotalUsers    int64      `json:"total_users"`
}
