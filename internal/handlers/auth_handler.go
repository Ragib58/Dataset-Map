package handlers

import (
	"errors"

	"dataset-api/internal/dto"
	"dataset-api/internal/services"
	"dataset-api/internal/utils"
	"github.com/gin-gonic/gin"
)

// AuthHandler handles HTTP requests for authentication.
type AuthHandler struct {
	service services.AuthService
}

func NewAuthHandler(service services.AuthService) *AuthHandler {
	return &AuthHandler{service: service}
}

// Register godoc
// @Summary      Register a new user
// @Description  Create a new user account. Returns a JWT on success.
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        body  body      dto.RegisterRequest  true  "Registration payload"
// @Success      201   {object}  utils.Response{data=dto.AuthResponse}
// @Failure      400   {object}  utils.Response
// @Failure      422   {object}  utils.Response
// @Failure      500   {object}  utils.Response
// @Router       /auth/register [post]
func (h *AuthHandler) Register(c *gin.Context) {
	var req dto.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, utils.NewValidationError(err.Error()))
		return
	}

	resp, err := h.service.Register(&req)
	if err != nil {
		h.writeErr(c, err)
		return
	}

	utils.Created(c, "account created successfully", resp)
}

// Login godoc
// @Summary      Login
// @Description  Authenticate with email and password. Returns a JWT on success.
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        body  body      dto.LoginRequest  true  "Login credentials"
// @Success      200   {object}  utils.Response{data=dto.AuthResponse}
// @Failure      401   {object}  utils.Response
// @Failure      422   {object}  utils.Response
// @Router       /auth/login [post]
func (h *AuthHandler) Login(c *gin.Context) {
	var req dto.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.Error(c, utils.NewValidationError(err.Error()))
		return
	}

	resp, err := h.service.Login(&req)
	if err != nil {
		h.writeErr(c, err)
		return
	}

	utils.OK(c, "login successful", resp)
}

// Me godoc
// @Summary      Get current user profile
// @Description  Return the profile of the authenticated user (requires Bearer token).
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Success      200  {object}  utils.Response{data=dto.UserResponse}
// @Failure      401  {object}  utils.Response
// @Router       /auth/me [get]
func (h *AuthHandler) Me(c *gin.Context) {
	raw, _ := c.Get("userID")
	userID, _ := raw.(uint)

	resp, err := h.service.GetUserByID(userID)
	if err != nil {
		h.writeErr(c, err)
		return
	}

	utils.OK(c, "user retrieved successfully", resp)
}

func (h *AuthHandler) writeErr(c *gin.Context, err error) {
	var ae *utils.AppError
	if errors.As(err, &ae) {
		utils.Error(c, ae)
		return
	}
	utils.Error(c, utils.NewInternalError("internal server error"))
}
