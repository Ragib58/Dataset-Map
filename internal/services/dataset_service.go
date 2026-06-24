package services

import (
	"encoding/json"
	"errors"
	"mime/multipart"

	"dataset-api/internal/dto"
	"dataset-api/internal/models"
	"dataset-api/internal/parser"
	"dataset-api/internal/repositories"
	"dataset-api/internal/utils"
	"gorm.io/datatypes"
	"gorm.io/gorm"
)

// DatasetService defines business operations for datasets.
type DatasetService interface {
	Upload(req *dto.UploadDatasetRequest, file multipart.File) (*dto.DatasetResponse, error)
	List(page, perPage int, search string) (*dto.DatasetListResponse, error)
	GetByID(id uint) (*dto.DatasetResponse, error)
	GetDatasetRows(id uint, page, perPage int, sortBy, order string) (*dto.DatasetRowsResponse, error)
	GetAllRows(id uint) ([]dto.DatasetRowResponse, error)
	Delete(id uint) error
}

type datasetService struct {
	repo repositories.DatasetRepository
}

func NewDatasetService(repo repositories.DatasetRepository) DatasetService {
	return &datasetService{repo: repo}
}

func (s *datasetService) Upload(req *dto.UploadDatasetRequest, file multipart.File) (*dto.DatasetResponse, error) {
	parsed, err := parser.ParseCSV(file)
	if err != nil {
		return nil, utils.NewBadRequestError(err.Error())
	}

	dataset := &models.Dataset{
		Name:        req.Name,
		Year:        req.Year,
		Category:    req.Category,
		Description: req.Description,
		Columns:     make([]models.DatasetColumn, len(parsed.Columns)),
	}
	for i, col := range parsed.Columns {
		dataset.Columns[i] = models.DatasetColumn{
			ColumnName: col.Name,
			DataType:   col.DataType,
		}
	}

	rows := make([]models.DatasetRow, len(parsed.Rows))
	for i, row := range parsed.Rows {
		b, err := json.Marshal(row.Data)
		if err != nil {
			return nil, utils.NewInternalError("failed to encode row data")
		}
		rows[i] = models.DatasetRow{Upazila: row.Upazila, Data: datatypes.JSON(b)}
	}

	if err := s.repo.Create(dataset, rows); err != nil {
		return nil, utils.NewInternalError("failed to persist dataset")
	}

	return s.toResponse(dataset, int64(len(rows))), nil
}

func (s *datasetService) List(page, perPage int, search string) (*dto.DatasetListResponse, error) {
	datasets, total, err := s.repo.FindAll(page, perPage, search)
	if err != nil {
		return nil, utils.NewInternalError("failed to list datasets")
	}

	items := make([]dto.DatasetResponse, len(datasets))
	for i := range datasets {
		rc, _ := s.repo.CountRows(datasets[i].ID)
		items[i] = *s.toResponse(&datasets[i], rc)
	}

	return &dto.DatasetListResponse{
		Data:    items,
		Total:   total,
		Page:    page,
		PerPage: perPage,
	}, nil
}

func (s *datasetService) GetByID(id uint) (*dto.DatasetResponse, error) {
	dataset, err := s.repo.FindByID(id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, utils.NewNotFoundError("dataset not found")
		}
		return nil, utils.NewInternalError("failed to fetch dataset")
	}

	rc, _ := s.repo.CountRows(dataset.ID)
	return s.toResponse(dataset, rc), nil
}

func (s *datasetService) GetDatasetRows(id uint, page, perPage int, sortBy, order string) (*dto.DatasetRowsResponse, error) {
	// Verify dataset exists first
	if _, err := s.repo.FindByID(id); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, utils.NewNotFoundError("dataset not found")
		}
		return nil, utils.NewInternalError("failed to verify dataset")
	}

	dbRows, total, err := s.repo.FindRows(id, page, perPage, sortBy, order)
	if err != nil {
		return nil, utils.NewInternalError("failed to fetch rows")
	}

	rowDTOs := make([]dto.DatasetRowResponse, len(dbRows))
	for i, row := range dbRows {
		rowDTOs[i] = dto.DatasetRowResponse{
			ID:        row.ID,
			Upazila:   row.Upazila,
			Data:      json.RawMessage(row.Data),
			CreatedAt: row.CreatedAt,
		}
	}

	return &dto.DatasetRowsResponse{
		Data:    rowDTOs,
		Total:   total,
		Page:    page,
		PerPage: perPage,
		SortBy:  sortBy,
		Order:   order,
	}, nil
}

func (s *datasetService) GetAllRows(id uint) ([]dto.DatasetRowResponse, error) {
	if _, err := s.repo.FindByID(id); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, utils.NewNotFoundError("dataset not found")
		}
		return nil, utils.NewInternalError("failed to verify dataset")
	}

	dbRows, err := s.repo.FindAllRows(id)
	if err != nil {
		return nil, utils.NewInternalError("failed to fetch rows")
	}

	rowDTOs := make([]dto.DatasetRowResponse, len(dbRows))
	for i, row := range dbRows {
		rowDTOs[i] = dto.DatasetRowResponse{
			ID:        row.ID,
			Upazila:   row.Upazila,
			Data:      json.RawMessage(row.Data),
			CreatedAt: row.CreatedAt,
		}
	}
	return rowDTOs, nil
}

func (s *datasetService) Delete(id uint) error {
	if err := s.repo.Delete(id); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return utils.NewNotFoundError("dataset not found")
		}
		return utils.NewInternalError("failed to delete dataset")
	}
	return nil
}

func (s *datasetService) toResponse(ds *models.Dataset, rowCount int64) *dto.DatasetResponse {
	cols := make([]dto.DatasetColumnResponse, len(ds.Columns))
	for i, c := range ds.Columns {
		cols[i] = dto.DatasetColumnResponse{
			ID:         c.ID,
			ColumnName: c.ColumnName,
			DataType:   c.DataType,
		}
	}
	return &dto.DatasetResponse{
		ID:          ds.ID,
		Name:        ds.Name,
		Year:        ds.Year,
		Category:    ds.Category,
		Description: ds.Description,
		CreatedAt:   ds.CreatedAt,
		RowCount:    rowCount,
		Columns:     cols,
	}
}
