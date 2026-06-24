package services

import (
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"strings"

	"dataset-api/internal/dto"
	"dataset-api/internal/utils"
	"gorm.io/gorm"
)

// ComparisonService computes side-by-side dataset comparisons.
type ComparisonService interface {
	Compare(req *dto.ComparisonRequest) (*dto.ComparisonResponse, error)
}

type comparisonService struct {
	datasetSvc DatasetService
}

// NewComparisonService constructs a ComparisonService backed by an existing DatasetService.
func NewComparisonService(datasetSvc DatasetService) ComparisonService {
	return &comparisonService{datasetSvc: datasetSvc}
}

func (s *comparisonService) Compare(req *dto.ComparisonRequest) (*dto.ComparisonResponse, error) {
	dsA, err := s.datasetSvc.GetByID(req.DatasetAID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, utils.NewNotFoundError("dataset A not found")
		}
		return nil, utils.NewInternalError("failed to load dataset A")
	}

	dsB, err := s.datasetSvc.GetByID(req.DatasetBID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, utils.NewNotFoundError("dataset B not found")
		}
		return nil, utils.NewInternalError("failed to load dataset B")
	}

	rowsA, err := s.datasetSvc.GetAllRows(req.DatasetAID)
	if err != nil {
		return nil, utils.NewInternalError("failed to load rows for dataset A")
	}

	rowsB, err := s.datasetSvc.GetAllRows(req.DatasetBID)
	if err != nil {
		return nil, utils.NewInternalError("failed to load rows for dataset B")
	}

	mapA, nameA := extractColumnValues(rowsA, req.Column)
	mapB, nameB := extractColumnValues(rowsB, req.Column)

	rows := buildComparisonRows(mapA, mapB, nameA, nameB)
	stats := computeComparisonStats(rows)

	return &dto.ComparisonResponse{
		DatasetA: *dsA,
		DatasetB: *dsB,
		Column:   req.Column,
		Rows:     rows,
		Stats:    stats,
	}, nil
}

// ── Pure helpers (package-visible for unit tests) ─────────────────────────────

// extractColumnValues parses the numeric value of a single column from every row.
// Returns (normalised-key → value, normalised-key → original name).
func extractColumnValues(
	rows []dto.DatasetRowResponse,
	column string,
) (values map[string]float64, names map[string]string) {
	values = make(map[string]float64, len(rows))
	names = make(map[string]string, len(rows))

	for _, row := range rows {
		var data map[string]interface{}
		if err := json.Unmarshal(row.Data, &data); err != nil {
			continue
		}
		raw, ok := data[column]
		if !ok {
			continue
		}
		f, err := toFloat64(raw)
		if err != nil {
			continue
		}
		key := normalizeUpazilaKey(row.Upazila)
		values[key] = f
		names[key] = row.Upazila
	}
	return
}

// buildComparisonRows unions upazila sets and computes difference / growth.
func buildComparisonRows(
	mapA, mapB map[string]float64,
	nameA, nameB map[string]string,
) []dto.ComparisonRow {
	all := make(map[string]struct{})
	for k := range mapA {
		all[k] = struct{}{}
	}
	for k := range mapB {
		all[k] = struct{}{}
	}

	rows := make([]dto.ComparisonRow, 0, len(all))
	for key := range all {
		name := nameA[key]
		if name == "" {
			name = nameB[key]
		}

		row := dto.ComparisonRow{Upazila: name}

		vA, hasA := mapA[key]
		vB, hasB := mapB[key]

		if hasA {
			row.ValueA = ptr(vA)
		}
		if hasB {
			row.ValueB = ptr(vB)
		}
		if hasA && hasB {
			diff := vB - vA
			row.Difference = ptr(diff)
			if vA != 0 {
				gp := (vB - vA) / vA * 100
				row.GrowthPercent = ptr(gp)
			} else if vB > 0 {
				// grew from zero → represent as +100 % conceptually
				row.GrowthPercent = ptr(100.0)
			}
		}

		rows = append(rows, row)
	}

	sort.Slice(rows, func(i, j int) bool {
		return rows[i].Upazila < rows[j].Upazila
	})
	return rows
}

// computeComparisonStats derives aggregate stats from comparison rows.
func computeComparisonStats(rows []dto.ComparisonRow) dto.ComparisonStats {
	var stats dto.ComparisonStats
	var growthSum float64
	var growthCount int

	for i := range rows {
		r := &rows[i]

		if r.GrowthPercent != nil {
			gp := *r.GrowthPercent
			growthSum += gp
			growthCount++

			if stats.HighestGrowth == nil || gp > *stats.HighestGrowth.GrowthPercent {
				stats.HighestGrowth = r
			}
			if stats.LowestGrowth == nil || gp < *stats.LowestGrowth.GrowthPercent {
				stats.LowestGrowth = r
			}
		}

		if r.Difference != nil {
			diff := *r.Difference
			if stats.MaxIncrease == nil || diff > *stats.MaxIncrease.Difference {
				stats.MaxIncrease = r
			}
			if stats.MaxDecrease == nil || diff < *stats.MaxDecrease.Difference {
				stats.MaxDecrease = r
			}
		}
	}

	if growthCount > 0 {
		stats.AvgGrowth = growthSum / float64(growthCount)
	}
	return stats
}

// toFloat64 converts common JSON-decoded numeric types to float64.
func toFloat64(v interface{}) (float64, error) {
	switch t := v.(type) {
	case float64:
		return t, nil
	case float32:
		return float64(t), nil
	case int:
		return float64(t), nil
	case int64:
		return float64(t), nil
	case json.Number:
		return t.Float64()
	case string:
		var f float64
		_, err := fmt.Sscanf(strings.TrimSpace(t), "%f", &f)
		return f, err
	default:
		return 0, fmt.Errorf("unsupported type %T", v)
	}
}

// normalizeUpazilaKey lower-cases and trims whitespace for fuzzy matching.
func normalizeUpazilaKey(name string) string {
	return strings.ToLower(strings.TrimSpace(name))
}

func ptr(f float64) *float64 { return &f }
