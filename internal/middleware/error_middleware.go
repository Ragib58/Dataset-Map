package middleware

import (
	"errors"
	"net/http"

	"dataset-api/internal/utils"
	"github.com/gin-gonic/gin"
)

// ErrorHandler catches errors set via c.Error() and returns a unified response.
func ErrorHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		if len(c.Errors) == 0 {
			return
		}

		err := c.Errors.Last().Err
		var ae *utils.AppError
		if errors.As(err, &ae) {
			utils.Error(c, ae)
			return
		}

		c.JSON(http.StatusInternalServerError, utils.Response{
			Success: false,
			Error:   "internal server error",
		})
	}
}
