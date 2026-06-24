package services

import (
	"encoding/json"
	"testing"
	"time"

	"dataset-api/internal/dto"
)

// ── toFloat64 ─────────────────────────────────────────────────────────────────

func TestToFloat64(t *testing.T) {
	cases := []struct {
		in   interface{}
		want float64
		ok   bool
	}{
		{float64(3.14), 3.14, true},
		{float32(1.5), 1.5, true},
		{int(42), 42, true},
		{int64(99), 99, true},
		{json.Number("7.5"), 7.5, true},
		{"123.4", 123.4, true},
		{"not-a-number", 0, false},
	}

	for _, tc := range cases {
		got, err := toFloat64(tc.in)
		if tc.ok && err != nil {
			t.Errorf("toFloat64(%v) error: %v", tc.in, err)
		}
		if !tc.ok && err == nil {
			t.Errorf("toFloat64(%v) expected error", tc.in)
		}
		if tc.ok && got != tc.want {
			t.Errorf("toFloat64(%v) = %f, want %f", tc.in, got, tc.want)
		}
	}
}

// ── normalizeUpazilaKey ───────────────────────────────────────────────────────

func TestNormalizeUpazilaKey(t *testing.T) {
	cases := []struct{ in, want string }{
		{"Dhaka", "dhaka"},
		{"  Sylhet  ", "sylhet"},
		{"Cox's Bazar", "cox's bazar"},
	}
	for _, tc := range cases {
		if got := normalizeUpazilaKey(tc.in); got != tc.want {
			t.Errorf("normalizeUpazilaKey(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

// ── extractColumnValues ───────────────────────────────────────────────────────

func makeRow(upazila string, data map[string]interface{}) dto.DatasetRowResponse {
	b, _ := json.Marshal(data)
	return dto.DatasetRowResponse{
		ID:        1,
		Upazila:   upazila,
		Data:      b,
		CreatedAt: time.Time{},
	}
}

func TestExtractColumnValues(t *testing.T) {
	rows := []dto.DatasetRowResponse{
		makeRow("Dhaka", map[string]interface{}{"Population": 1000000.0, "Literacy": 85.5}),
		makeRow("Chittagong", map[string]interface{}{"Population": 800000.0}),
		makeRow("Sylhet", map[string]interface{}{"Other": "value"}), // no Population
	}

	vals, names := extractColumnValues(rows, "Population")

	if len(vals) != 2 {
		t.Errorf("want 2 values, got %d", len(vals))
	}
	if vals["dhaka"] != 1000000 {
		t.Errorf("Dhaka population: want 1000000, got %f", vals["dhaka"])
	}
	if names["dhaka"] != "Dhaka" {
		t.Errorf("Dhaka name mismatch: %q", names["dhaka"])
	}
	if _, ok := vals["sylhet"]; ok {
		t.Error("Sylhet should not be in values (no Population key)")
	}
}

// ── buildComparisonRows ───────────────────────────────────────────────────────

func TestBuildComparisonRows_MatchingUpazilas(t *testing.T) {
	mapA := map[string]float64{"dhaka": 100000}
	mapB := map[string]float64{"dhaka": 110000}
	nameA := map[string]string{"dhaka": "Dhaka"}
	nameB := map[string]string{"dhaka": "Dhaka"}

	rows := buildComparisonRows(mapA, mapB, nameA, nameB)

	if len(rows) != 1 {
		t.Fatalf("want 1 row, got %d", len(rows))
	}
	r := rows[0]
	if r.Upazila != "Dhaka" {
		t.Errorf("upazila: want Dhaka, got %q", r.Upazila)
	}
	if r.Difference == nil || *r.Difference != 10000 {
		t.Errorf("difference: want 10000, got %v", r.Difference)
	}
	if r.GrowthPercent == nil || *r.GrowthPercent != 10.0 {
		t.Errorf("growth%%: want 10.0, got %v", r.GrowthPercent)
	}
}

func TestBuildComparisonRows_UnionUpazilas(t *testing.T) {
	mapA := map[string]float64{"dhaka": 100000}
	mapB := map[string]float64{"chittagong": 80000}
	nameA := map[string]string{"dhaka": "Dhaka"}
	nameB := map[string]string{"chittagong": "Chittagong"}

	rows := buildComparisonRows(mapA, mapB, nameA, nameB)

	if len(rows) != 2 {
		t.Fatalf("want 2 rows, got %d", len(rows))
	}
	// Rows are sorted alphabetically: Chittagong first
	if rows[0].Upazila != "Chittagong" {
		t.Errorf("first row should be Chittagong (alphabetical), got %q", rows[0].Upazila)
	}
	// Chittagong only in B → ValueA is nil
	if rows[0].ValueA != nil {
		t.Error("Chittagong ValueA should be nil")
	}
}

func TestBuildComparisonRows_ZeroBaseValue(t *testing.T) {
	mapA := map[string]float64{"dhaka": 0}
	mapB := map[string]float64{"dhaka": 50000}
	nameA := map[string]string{"dhaka": "Dhaka"}
	nameB := map[string]string{"dhaka": "Dhaka"}

	rows := buildComparisonRows(mapA, mapB, nameA, nameB)

	if rows[0].GrowthPercent == nil {
		t.Error("growth percent should not be nil when valueA=0 and valueB>0")
	}
	if *rows[0].GrowthPercent != 100.0 {
		t.Errorf("want growth 100.0 for 0→positive, got %f", *rows[0].GrowthPercent)
	}
}

// ── computeComparisonStats ────────────────────────────────────────────────────

func TestComputeComparisonStats(t *testing.T) {
	rows := []dto.ComparisonRow{
		{Upazila: "A", ValueA: pf(100), ValueB: pf(120), Difference: pf(20), GrowthPercent: pf(20)},
		{Upazila: "B", ValueA: pf(200), ValueB: pf(180), Difference: pf(-20), GrowthPercent: pf(-10)},
		{Upazila: "C", ValueA: pf(50), ValueB: pf(55), Difference: pf(5), GrowthPercent: pf(10)},
	}

	stats := computeComparisonStats(rows)

	if stats.HighestGrowth == nil || stats.HighestGrowth.Upazila != "A" {
		t.Errorf("highest growth should be A (20%%), got %v", stats.HighestGrowth)
	}
	if stats.LowestGrowth == nil || stats.LowestGrowth.Upazila != "B" {
		t.Errorf("lowest growth should be B (-10%%), got %v", stats.LowestGrowth)
	}
	if stats.MaxIncrease == nil || stats.MaxIncrease.Upazila != "A" {
		t.Errorf("max increase should be A (+20), got %v", stats.MaxIncrease)
	}
	if stats.MaxDecrease == nil || stats.MaxDecrease.Upazila != "B" {
		t.Errorf("max decrease should be B (-20), got %v", stats.MaxDecrease)
	}

	wantAvg := (20.0 + -10.0 + 10.0) / 3
	if abs(stats.AvgGrowth-wantAvg) > 0.001 {
		t.Errorf("avg growth: want %.4f, got %.4f", wantAvg, stats.AvgGrowth)
	}
}

func pf(f float64) *float64 { return &f }
func abs(f float64) float64 {
	if f < 0 {
		return -f
	}
	return f
}
