package repositories

import (
	"fmt"
	"regexp"
	"strings"

	"dataset-api/internal/models"
	"gorm.io/gorm"
)

// DatasetRepository defines persistence operations for datasets.
type DatasetRepository interface {
	Create(dataset *models.Dataset, rows []models.DatasetRow) error
	FindAll(page, perPage int, search string) ([]models.Dataset, int64, error)
	FindByID(id uint) (*models.Dataset, error)
	FindRows(datasetID uint, page, perPage int, sortBy, order string) ([]models.DatasetRow, int64, error)
	FindAllRows(datasetID uint) ([]models.DatasetRow, error)
	Delete(id uint) error
	CountRows(datasetID uint) (int64, error)
}

type datasetRepository struct {
	db *gorm.DB
}

func NewDatasetRepository(db *gorm.DB) DatasetRepository {
	return &datasetRepository{db: db}
}

// Create persists a dataset with its columns and batch-inserts rows in a single transaction.
func (r *datasetRepository) Create(dataset *models.Dataset, rows []models.DatasetRow) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Omit("Rows").Create(dataset).Error; err != nil {
			return err
		}
		if len(rows) == 0 {
			return nil
		}
		for i := range rows {
			rows[i].DatasetID = dataset.ID
		}
		return tx.CreateInBatches(&rows, 200).Error
	})
}

func (r *datasetRepository) FindAll(page, perPage int, search string) ([]models.Dataset, int64, error) {
	var datasets []models.Dataset
	var total int64

	countQ := r.db.Model(&models.Dataset{})
	findQ := r.db.Preload("Columns").Order("created_at DESC")
	if search != "" {
		pattern := "%" + search + "%"
		countQ = countQ.Where("LOWER(name) LIKE LOWER(?)", pattern)
		findQ = findQ.Where("LOWER(name) LIKE LOWER(?)", pattern)
	}

	if err := countQ.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * perPage
	if err := findQ.Offset(offset).Limit(perPage).Find(&datasets).Error; err != nil {
		return nil, 0, err
	}

	return datasets, total, nil
}

// FindByID fetches a dataset with its column definitions (rows are NOT preloaded).
func (r *datasetRepository) FindByID(id uint) (*models.Dataset, error) {
	var dataset models.Dataset
	if err := r.db.Preload("Columns").First(&dataset, id).Error; err != nil {
		return nil, err
	}
	return &dataset, nil
}

// FindRows returns paginated rows for a dataset, supporting sorting on upazila or any JSONB key.
func (r *datasetRepository) FindRows(datasetID uint, page, perPage int, sortBy, order string) ([]models.DatasetRow, int64, error) {
	var rows []models.DatasetRow
	var total int64

	base := r.db.Where("dataset_id = ?", datasetID)

	if err := base.Model(&models.DatasetRow{}).Count(&total).Error; err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * perPage
	orderClause := buildOrderClause(sortBy, order)

	if err := base.Order(orderClause).Offset(offset).Limit(perPage).Find(&rows).Error; err != nil {
		return nil, 0, err
	}

	return rows, total, nil
}

func (r *datasetRepository) FindAllRows(datasetID uint) ([]models.DatasetRow, error) {
	var rows []models.DatasetRow
	if err := r.db.Where("dataset_id = ?", datasetID).Order("upazila ASC").Find(&rows).Error; err != nil {
		return nil, err
	}
	return rows, nil
}

func (r *datasetRepository) Delete(id uint) error {
	result := r.db.Delete(&models.Dataset{}, id)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

func (r *datasetRepository) CountRows(datasetID uint) (int64, error) {
	var count int64
	err := r.db.Model(&models.DatasetRow{}).Where("dataset_id = ?", datasetID).Count(&count).Error
	return count, err
}

// safeColNameRe only permits characters safe to interpolate into an ORDER BY expression.
var safeColNameRe = regexp.MustCompile(`^[a-zA-Z0-9 _\-\.]+$`)

func buildOrderClause(sortBy, order string) string {
	dir := "ASC"
	if strings.EqualFold(strings.TrimSpace(order), "desc") {
		dir = "DESC"
	}

	sortBy = strings.TrimSpace(sortBy)
	if sortBy == "" || strings.EqualFold(sortBy, "upazila") {
		return "upazila " + dir
	}

	if !safeColNameRe.MatchString(sortBy) {
		return "upazila ASC"
	}

	escaped := strings.ReplaceAll(sortBy, "'", "''")
	return fmt.Sprintf("(data->>'%s') %s", escaped, dir)
}
