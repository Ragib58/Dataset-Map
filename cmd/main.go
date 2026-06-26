package main

import (
	"log"
	"os"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"

	"dataset-api/configs"
	_ "dataset-api/docs"
	"dataset-api/internal/handlers"
	"dataset-api/internal/middleware"
	"dataset-api/internal/models"
	"dataset-api/internal/repositories"
	"dataset-api/internal/services"
)

// @title           Dataset API
// @version         1.0
// @description     REST API for managing datasets with dynamic CSV-based columns, JWT authentication, and dataset comparison.
// @contact.name    API Support
// @contact.email   support@example.com
// @license.name    MIT
// @license.url     https://opensource.org/licenses/MIT
// @host            localhost:8080
// @BasePath        /api
// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
func main() {
	cfg := configs.Load()

	gin.SetMode(cfg.GinMode)

	db, err := configs.ConnectDB(cfg)
	if err != nil {
		log.Fatalf("Database connection failed: %v", err)
	}

	configs.AutoMigrate(db)

	if err := os.MkdirAll(cfg.UploadDir, 0o755); err != nil {
		log.Fatalf("Cannot create uploads directory: %v", err)
	}

	// Repositories
	datasetRepo := repositories.NewDatasetRepository(db)
	userRepo := repositories.NewUserRepository(db)

	// Services
	datasetSvc := services.NewDatasetService(datasetRepo)
	authSvc := services.NewAuthService(userRepo, cfg.JWTSecret, cfg.JWTExpiry)
	comparisonSvc := services.NewComparisonService(datasetSvc)

	// Handlers
	datasetHandler := handlers.NewDatasetHandler(datasetSvc)
	authHandler := handlers.NewAuthHandler(authSvc)
	adminHandler := handlers.NewAdminHandler(db)
	comparisonHandler := handlers.NewComparisonHandler(comparisonSvc)

	r := gin.New()
	r.Use(middleware.Logger())
	r.Use(gin.Recovery())
	r.Use(middleware.ErrorHandler())

	// CORS
	r.Use(cors.New(cors.Config{
		AllowOrigins:     strings.Split(cfg.AllowedOrigins, ","),
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Swagger UI
	r.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	api := r.Group("/api")

	// Public auth routes
	auth := api.Group("/auth")
	{
		auth.POST("/register", authHandler.Register)
		auth.POST("/login", authHandler.Login)
		auth.GET("/me", middleware.JWTAuth(cfg.JWTSecret), authHandler.Me)
	}

	jwtMW := middleware.JWTAuth(cfg.JWTSecret)
	adminMW := middleware.RequireRole(models.RoleAdmin)

	// Dataset routes — read operations available to all authenticated users;
	// write operations (upload / delete) require the admin role.
	ds := api.Group("/datasets", jwtMW)
	{
		ds.GET("", datasetHandler.List)
		ds.GET("/:id", datasetHandler.GetByID)
		ds.GET("/:id/rows", datasetHandler.GetRows)
		ds.GET("/:id/all-rows", datasetHandler.GetAllRows)

		ds.POST("/upload", adminMW, datasetHandler.Upload)
		ds.DELETE("/:id", adminMW, datasetHandler.Delete)
	}

	// Comparison endpoint — all authenticated users
	api.GET("/comparison", jwtMW, comparisonHandler.Compare)

	// Admin-only routes
	admin := api.Group("/admin", jwtMW, adminMW)
	{
		admin.GET("/stats", adminHandler.Stats)
	}

	// Serve React frontend static files from /app/public.
	// r.Static registers both "GET /path" and "HEAD /path" for the directory,
	// so all asset requests (JS, CSS, images) are handled here.
	r.Static("/assets", "/app/public/assets")
	r.StaticFile("/favicon.ico", "/app/public/favicon.ico")

	// SPA fallback: any route not matched by the API or static handlers above
	// returns index.html so that React Router can handle client-side navigation.
	r.NoRoute(func(c *gin.Context) {
		c.File("/app/public/index.html")
	})

	// Root — serve index.html directly for the bare "/" path.
	r.GET("/", func(c *gin.Context) {
		c.File("/app/public/index.html")
	})

	log.Printf("Server listening on :%s  |  Swagger: http://localhost:%s/swagger/index.html", cfg.Port, cfg.Port)
	if err := r.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Server error: %v", err)
	}
}
