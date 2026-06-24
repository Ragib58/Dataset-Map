package parser

import (
	"encoding/csv"
	"fmt"
	"io"
	"strconv"
	"strings"
)

const upazilaHeader = "upazila"

// ParsedCSV holds the result of a successful CSV parse.
type ParsedCSV struct {
	Columns []ParsedColumn
	Rows    []ParsedRow
}

// ParsedColumn describes a dynamic column detected in the CSV.
type ParsedColumn struct {
	Name     string
	DataType string // "numeric" | "string"
}

// ParsedRow holds one data row extracted from the CSV.
type ParsedRow struct {
	Upazila string
	Data    map[string]interface{}
}

// ParseCSV reads r, validates the Upazila column is present, detects column
// data types, and returns structured data ready for persistence.
func ParseCSV(r io.Reader) (*ParsedCSV, error) {
	reader := csv.NewReader(r)
	reader.TrimLeadingSpace = true
	reader.FieldsPerRecord = -1 // allow ragged rows — we validate manually

	rawHeaders, err := reader.Read()
	if err != nil {
		return nil, fmt.Errorf("cannot read CSV headers: %w", err)
	}

	headers := make([]string, len(rawHeaders))
	for i, h := range rawHeaders {
		headers[i] = strings.TrimSpace(h)
	}

	upazilaIdx := -1
	for i, h := range headers {
		if strings.EqualFold(h, upazilaHeader) {
			upazilaIdx = i
			break
		}
	}
	if upazilaIdx == -1 {
		return nil, fmt.Errorf("required column 'Upazila' not found in CSV headers")
	}

	records, err := reader.ReadAll()
	if err != nil {
		return nil, fmt.Errorf("cannot read CSV rows: %w", err)
	}
	if len(records) == 0 {
		return nil, fmt.Errorf("CSV contains no data rows")
	}

	// Collect dynamic column names and their original indices.
	dynNames := make([]string, 0, len(headers)-1)
	dynIdx := make([]int, 0, len(headers)-1)
	for i, h := range headers {
		if i != upazilaIdx {
			dynNames = append(dynNames, h)
			dynIdx = append(dynIdx, i)
		}
	}

	dataTypes := detectTypes(records, dynIdx, len(headers))

	columns := make([]ParsedColumn, len(dynNames))
	for i, name := range dynNames {
		columns[i] = ParsedColumn{Name: name, DataType: dataTypes[i]}
	}

	rows := make([]ParsedRow, 0, len(records))
	for lineNo, rec := range records {
		// Pad short rows to header length so index access is safe.
		for len(rec) < len(headers) {
			rec = append(rec, "")
		}

		upazila := strings.TrimSpace(rec[upazilaIdx])
		if upazila == "" {
			return nil, fmt.Errorf("row %d has an empty Upazila value", lineNo+2)
		}

		data := make(map[string]interface{}, len(dynNames))
		for i, idx := range dynIdx {
			val := strings.TrimSpace(rec[idx])
			if dataTypes[i] == "numeric" {
				if f, err := strconv.ParseFloat(val, 64); err == nil {
					data[dynNames[i]] = f
					continue
				}
			}
			data[dynNames[i]] = val
		}

		rows = append(rows, ParsedRow{Upazila: upazila, Data: data})
	}

	return &ParsedCSV{Columns: columns, Rows: rows}, nil
}

// detectTypes scans all records and classifies each dynamic column as
// "numeric" (all non-empty values parse as float64) or "string".
func detectTypes(records [][]string, dynIdx []int, headerLen int) []string {
	types := make([]string, len(dynIdx))
	for i := range types {
		types[i] = "numeric"
	}

	for _, rec := range records {
		for i, idx := range dynIdx {
			if types[i] == "string" {
				continue
			}
			if idx >= len(rec) {
				continue
			}
			val := strings.TrimSpace(rec[idx])
			if val == "" {
				continue
			}
			if _, err := strconv.ParseFloat(val, 64); err != nil {
				types[i] = "string"
			}
		}
	}
	return types
}
