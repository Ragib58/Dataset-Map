package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"

	"dataset-api/internal/dto"
	"dataset-api/internal/services"
	"dataset-api/internal/utils"
	"github.com/gin-gonic/gin"
)

const maxFileSizeBytes = 50 << 20 // 50 MB

// DatasetHandler handles HTTP requests for dataset operations.
type DatasetHandler struct {
	service services.DatasetService
}

func NewDatasetHandler(service services.DatasetService) *DatasetHandler {
	return &DatasetHandler{service: service}
}

// Upload godoc
// @Summary      Upload a CSV dataset
// @Description  Upload a CSV file to create a new dataset. CSV must have an "Upazila" column.
// @Tags         datasets
// @Accept       multipart/form-data
// @Produce      json
// @Param        file         formData  file    true   "CSV file (max 50 MB)"
// @Param        name         formData  string  true   "Dataset name"
// @Param        year         formData  int     true   "Dataset year (1900–2100)"
// @Param        category     formData  string  false  "Dataset category"
// @Param        description  formData  string  false  "Dataset description"
// @Success      201  {object}  utils.Response{data=dto.DatasetResponse}
// @Failure      400  {object}  utils.Response
// @Failure      422  {object}  utils.Response
// @Router       /datasets/upload [post]
func (h *DatasetHandler) Upload(c *gin.Context) {
	var req dto.UploadDatasetRequest
	if err := c.ShouldBind(&req); err != nil {
		utils.Error(c, utils.NewValidationError(err.Error()))
		return
	}

	fileHeader, err := c.FormFile("file")
	if err != nil {
		utils.Error(c, utils.NewBadRequestError("CSV file is required (field name: file)"))
		return
	}
	if fileHeader.Size > maxFileSizeBytes {
		utils.Error(c, utils.NewBadRequestError("file size exceeds the 50 MB limit"))
		return
	}
	if !strings.HasSuffix(strings.ToLower(fileHeader.Filename), ".csv") {
		utils.Error(c, utils.NewBadRequestError("only .csv files are accepted"))
		return
	}

	file, err := fileHeader.Open()
	if err != nil {
		utils.Error(c, utils.NewInternalError("could not open uploaded file"))
		return
	}
	defer file.Close()

	resp, svcErr := h.service.Upload(&req, file)
	if svcErr != nil {
		h.writeError(c, svcErr)
		return
	}

	utils.Created(c, "dataset uploaded successfully", resp)
}

// List godoc
// @Summary      List datasets
// @Description  Return a paginated, searchable list of datasets.
// @Tags         datasets
// @Produce      json
// @Param        page      query  int     false  "Page (default 1)"
// @Param        per_page  query  int     false  "Per page 1–100 (default 20)"
// @Param        search    query  string  false  "Search by name"
// @Success      200  {object}  utils.Response{data=dto.DatasetListResponse}
// @Router       /datasets [get]
func (h *DatasetHandler) List(c *gin.Context) {
	page := parseQueryInt(c, "page", 1)
	perPage := parseQueryInt(c, "per_page", 20)
	search := strings.TrimSpace(c.Query("search"))

	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}

	resp, svcErr := h.service.List(page, perPage, search)
	if svcErr != nil {
		h.writeError(c, svcErr)
		return
	}

	utils.OK(c, "datasets retrieved successfully", resp)
}

// GetByID godoc
// @Summary      Get a dataset
// @Description  Return dataset metadata and column definitions (rows fetched separately).
// @Tags         datasets
// @Produce      json
// @Param        id  path  int  true  "Dataset ID"
// @Success      200  {object}  utils.Response{data=dto.DatasetResponse}
// @Failure      404  {object}  utils.Response
// @Router       /datasets/{id} [get]
func (h *DatasetHandler) GetByID(c *gin.Context) {
	id, err := parseID(c)
	if err != nil {
		utils.Error(c, utils.NewBadRequestError("invalid dataset ID"))
		return
	}

	resp, svcErr := h.service.GetByID(id)
	if svcErr != nil {
		h.writeError(c, svcErr)
		return
	}

	utils.OK(c, "dataset retrieved successfully", resp)
}

// GetRows godoc
// @Summary      Get dataset rows
// @Description  Return paginated rows for a dataset. Supports sorting on upazila or any data column.
// @Tags         datasets
// @Produce      json
// @Param        id       path   int     true   "Dataset ID"
// @Param        page     query  int     false  "Page (default 1)"
// @Param        per_page query  int     false  "Per page 1–200 (default 50)"
// @Param        sort_by  query  string  false  "Column name to sort by (default upazila)"
// @Param        order    query  string  false  "asc or desc (default asc)"
// @Success      200  {object}  utils.Response{data=dto.DatasetRowsResponse}
// @Failure      404  {object}  utils.Response
// @Router       /datasets/{id}/rows [get]
func (h *DatasetHandler) GetRows(c *gin.Context) {
	id, err := parseID(c)
	if err != nil {
		utils.Error(c, utils.NewBadRequestError("invalid dataset ID"))
		return
	}

	page := parseQueryInt(c, "page", 1)
	perPage := parseQueryInt(c, "per_page", 50)
	sortBy := strings.TrimSpace(c.Query("sort_by"))
	order := strings.TrimSpace(c.Query("order"))

	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 200 {
		perPage = 50
	}

	resp, svcErr := h.service.GetDatasetRows(id, page, perPage, sortBy, order)
	if svcErr != nil {
		h.writeError(c, svcErr)
		return
	}

	utils.OK(c, "rows retrieved successfully", resp)
}

// GetAllRows returns every row for a dataset without pagination (for maps/charts/analytics).
func (h *DatasetHandler) GetAllRows(c *gin.Context) {
	id, err := parseID(c)
	if err != nil {
		utils.Error(c, utils.NewBadRequestError("invalid dataset ID"))
		return
	}

	rows, svcErr := h.service.GetAllRows(id)
	if svcErr != nil {
		h.writeError(c, svcErr)
		return
	}

	utils.OK(c, "all rows retrieved successfully", rows)
}

// Delete godoc
// @Summary      Delete a dataset
// @Description  Permanently delete a dataset with all its columns and rows.
// @Tags         datasets
// @Produce      json
// @Param        id  path  int  true  "Dataset ID"
// @Success      200  {object}  utils.Response
// @Failure      404  {object}  utils.Response
// @Router       /datasets/{id} [delete]
func (h *DatasetHandler) Delete(c *gin.Context) {
	id, err := parseID(c)
	if err != nil {
		utils.Error(c, utils.NewBadRequestError("invalid dataset ID"))
		return
	}

	if svcErr := h.service.Delete(id); svcErr != nil {
		h.writeError(c, svcErr)
		return
	}

	c.JSON(http.StatusOK, utils.Response{Success: true, Message: "dataset deleted successfully"})
}

func (h *DatasetHandler) writeError(c *gin.Context, err error) {
	var ae *utils.AppError
	if errors.As(err, &ae) {
		utils.Error(c, ae)
		return
	}
	utils.Error(c, utils.NewInternalError("internal server error"))
}

func parseID(c *gin.Context) (uint, error) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		return 0, err
	}
	return uint(id), nil
}

func parseQueryInt(c *gin.Context, key string, fallback int) int {
	v, err := strconv.Atoi(c.Query(key))
	if err != nil {
		return fallback
	}
	return v
}
