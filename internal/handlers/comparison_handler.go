package handlers

import (
	"errors"

	"dataset-api/internal/dto"
	"dataset-api/internal/services"
	"dataset-api/internal/utils"
	"github.com/gin-gonic/gin"
)

// ComparisonHandler handles dataset comparison HTTP requests.
type ComparisonHandler struct {
	service services.ComparisonService
}

func NewComparisonHandler(service services.ComparisonService) *ComparisonHandler {
	return &ComparisonHandler{service: service}
}

// Compare godoc
// @Summary      Compare two datasets
// @Description  Compute per-upazila difference, growth %, and aggregate stats for a chosen metric column.
// @Tags         comparison
// @Produce      json
// @Param        dataset_a_id  query  int     true  "ID of the baseline dataset (A)"
// @Param        dataset_b_id  query  int     true  "ID of the target dataset (B)"
// @Param        column        query  string  true  "Numeric column to compare"
// @Success      200  {object}  utils.Response{data=dto.ComparisonResponse}
// @Failure      400  {object}  utils.Response
// @Failure      404  {object}  utils.Response
// @Security     BearerAuth
// @Router       /comparison [get]
func (h *ComparisonHandler) Compare(c *gin.Context) {
	var req dto.ComparisonRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		utils.Error(c, utils.NewValidationError(err.Error()))
		return
	}

	resp, svcErr := h.service.Compare(&req)
	if svcErr != nil {
		var ae *utils.AppError
		if errors.As(svcErr, &ae) {
			utils.Error(c, ae)
			return
		}
		utils.Error(c, utils.NewInternalError("comparison failed"))
		return
	}

	utils.OK(c, "comparison computed successfully", resp)
}
