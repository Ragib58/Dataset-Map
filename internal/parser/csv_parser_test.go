package parser_test

import (
	"strings"
	"testing"

	"dataset-api/internal/parser"
)

func TestParseCSV_ValidInput(t *testing.T) {
	csv := "Upazila,Population,Literacy Rate,Category\n" +
		"Dhaka,1000000,85.5,Urban\n" +
		"Chittagong,800000,78.2,Urban\n" +
		"Sylhet,300000,72.0,Semi-Urban\n"

	got, err := parser.ParseCSV(strings.NewReader(csv))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(got.Rows) != 3 {
		t.Errorf("want 3 rows, got %d", len(got.Rows))
	}
	if len(got.Columns) != 3 { // Population, Literacy Rate, Category
		t.Errorf("want 3 columns, got %d", len(got.Columns))
	}

	// Population should be numeric
	if got.Columns[0].DataType != "numeric" {
		t.Errorf("want Population to be numeric, got %q", got.Columns[0].DataType)
	}
	// Category should be string
	if got.Columns[2].DataType != "string" {
		t.Errorf("want Category to be string, got %q", got.Columns[2].DataType)
	}

	// First row values
	row := got.Rows[0]
	if row.Upazila != "Dhaka" {
		t.Errorf("want upazila Dhaka, got %q", row.Upazila)
	}
	pop, ok := row.Data["Population"]
	if !ok {
		t.Fatal("Population key missing from row data")
	}
	if pop != float64(1_000_000) {
		t.Errorf("want Population=1000000, got %v", pop)
	}
}

func TestParseCSV_CaseInsensitiveUpazilaHeader(t *testing.T) {
	csv := "UPAZILA,Value\nDhaka,42\n"
	got, err := parser.ParseCSV(strings.NewReader(csv))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(got.Rows) != 1 {
		t.Errorf("want 1 row, got %d", len(got.Rows))
	}
}

func TestParseCSV_MissingUpazilaColumn(t *testing.T) {
	csv := "Name,Population\nDhaka,100000\n"
	_, err := parser.ParseCSV(strings.NewReader(csv))
	if err == nil {
		t.Fatal("expected error for missing Upazila column")
	}
}

func TestParseCSV_EmptyDataRows(t *testing.T) {
	csv := "Upazila,Population\n"
	_, err := parser.ParseCSV(strings.NewReader(csv))
	if err == nil {
		t.Fatal("expected error for empty CSV body")
	}
}

func TestParseCSV_AllNumericColumn(t *testing.T) {
	csv := "Upazila,Count\nDhaka,10\nRajshahi,20\n"
	got, err := parser.ParseCSV(strings.NewReader(csv))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got.Columns[0].DataType != "numeric" {
		t.Errorf("want numeric, got %q", got.Columns[0].DataType)
	}
}

func TestParseCSV_MixedColumnFallsToString(t *testing.T) {
	csv := "Upazila,Score\nDhaka,85\nChittagong,N/A\n"
	got, err := parser.ParseCSV(strings.NewReader(csv))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got.Columns[0].DataType != "string" {
		t.Errorf("mixed column should be string, got %q", got.Columns[0].DataType)
	}
}

func TestParseCSV_EmptyUpazilaValue(t *testing.T) {
	csv := "Upazila,Population\n,100000\n"
	_, err := parser.ParseCSV(strings.NewReader(csv))
	if err == nil {
		t.Fatal("expected error for empty Upazila value")
	}
}
