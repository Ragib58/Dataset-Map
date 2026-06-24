package handlers

import (
	"errors"
	"time"

	"dataset-api/internal/dto"
	"dataset-api/internal/models"
	"dataset-api/internal/utils"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// AdminHandler provides aggregate/admin operations backed directly by the DB.
type AdminHandler struct {
	db *gorm.DB
}

func NewAdminHandler(db *gorm.DB) *AdminHandler {
	return &AdminHandler{db: db}
}

// Stats godoc
// @Summary      Dashboard statistics
// @Description  Returns aggregate counts for datasets, rows, and users.
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Success      200  {object}  utils.Response{data=dto.StatsResponse}
// @Router       /admin/stats [get]
func (h *AdminHandler) Stats(c *gin.Context) {
	var totalDatasets, totalRows, totalUsers int64

	h.db.Model(&models.Dataset{}).Count(&totalDatasets)
	h.db.Model(&models.DatasetRow{}).Count(&totalRows)
	h.db.Model(&models.User{}).Count(&totalUsers)

	var latest models.Dataset
	var latestUpload *time.Time
	if err := h.db.Order("created_at DESC").First(&latest).Error; err == nil {
		t := latest.CreatedAt
		latestUpload = &t
	} else if !errors.Is(err, gorm.ErrRecordNotFound) {
		utils.Error(c, utils.NewInternalError("failed to fetch stats"))
		return
	}

	utils.OK(c, "stats retrieved", dto.StatsResponse{
		TotalDatasets: totalDatasets,
		TotalRows:     totalRows,
		LatestUpload:  latestUpload,
		TotalUsers:    totalUsers,
	})
}
