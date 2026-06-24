// seed creates an admin user, a regular user, and two sample datasets so the
// application has data immediately after a fresh database setup.
//
// Usage:
//
//	go run ./cmd/seed
package main

import (
	"encoding/json"
	"log"

	"dataset-api/configs"
	"dataset-api/internal/models"
	"dataset-api/internal/repositories"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/datatypes"
)

// ── Seed users ────────────────────────────────────────────────────────────────

var seedUsers = []struct {
	Name     string
	Email    string
	Password string
	Role     string
}{
	{"Admin User", "admin@example.com", "Admin@1234", models.RoleAdmin},
	{"Demo User", "user@example.com", "User@1234", models.RoleUser},
}

// ── Seed upazilas (30 representative Bangladesh upazilas) ────────────────────

// All names match exactly with the GeoJSON in frontend/public/bangladesh-upazilas.geojson
var upazilas = []string{
	"Savar", "Gazipur Sadar", "Narayanganj Sadar", "Keraniganj", "Dohar",
	"Narsingdi Sadar", "Cox's Bazar Sadar", "Rangamati Sadar", "Bandarban Sadar", "Brahmanbaria Sadar",
	"Noakhali Sadar", "Sylhet Sadar", "Sunamganj Sadar", "Habiganj Sadar", "Maulvi Bazar Sadar",
	"Paba", "Bogra Sadar", "Naogaon Sadar", "Nawabganj Sadar", "Sirajganj Sadar",
	"Khulna Sadar", "Bagerhat Sadar", "Satkhira Sadar", "Narail Sadar", "Jhenaidah Sadar",
	"Barisal Sadar", "Patuakhali Sadar", "Bhola Sadar", "Barguna Sadar", "Mymensingh Sadar",
}

// base2020 holds the 2020 population values (index matches upazilas slice).
var base2020 = []float64{
	2000000, 800000, 600000, 750000, 350000,
	120000, 1500000, 300000, 100000, 80000,
	450000, 250000, 200000, 180000,
	650000, 400000, 300000, 250000,
	700000, 200000, 280000, 500000,
	420000, 220000, 300000, 150000,
	380000, 280000, 350000, 400000,
}

// growthRates are the 2020→2025 growth multipliers (index matches upazilas).
var growthRates = []float64{
	1.08, 1.15, 1.12, 1.09, 1.06,
	1.04, 1.07, 1.10, 1.05, 1.03,
	1.09, 1.07, 1.06, 1.05,
	1.08, 1.06, 1.04, 1.05,
	1.07, 1.06, 1.05, 1.08,
	1.06, 1.05, 1.07, 1.04,
	1.06, 1.05, 1.07, 1.06,
}

func main() {
	cfg := configs.Load()

	db, err := configs.ConnectDB(cfg)
	if err != nil {
		log.Fatalf("DB connection failed: %v", err)
	}
	configs.AutoMigrate(db)

	// ── Seed users ──────────────────────────────────────────────────────────
	userRepo := repositories.NewUserRepository(db)
	for _, u := range seedUsers {
		existing, _ := userRepo.FindByEmail(u.Email)
		if existing != nil {
			log.Printf("User %s already exists — skipping", u.Email)
			continue
		}
		hash, err := bcrypt.GenerateFromPassword([]byte(u.Password), bcrypt.DefaultCost)
		if err != nil {
			log.Fatalf("bcrypt error: %v", err)
		}
		newUser := &models.User{
			Name:         u.Name,
			Email:        u.Email,
			Password: string(hash),
			Role:         u.Role,
		}
		if err := userRepo.Create(newUser); err != nil {
			log.Fatalf("Failed to create user %s: %v", u.Email, err)
		}
		log.Printf("Created user: %s (%s)", u.Email, u.Role)
	}

	// ── Seed datasets ────────────────────────────────────────────────────────
	datasetRepo := repositories.NewDatasetRepository(db)

	datasets := []struct {
		name     string
		year     int
		category string
		popBase  func(i int) float64
	}{
		{
			name:     "Population Survey 2020",
			year:     2020,
			category: "Demographics",
			popBase:  func(i int) float64 { return base2020[i] },
		},
		{
			name:     "Population Survey 2025",
			year:     2025,
			category: "Demographics",
			popBase:  func(i int) float64 { return roundFloat(base2020[i] * growthRates[i]) },
		},
	}

	for _, ds := range datasets {
		// Idempotency: skip if a dataset with the same name/year exists
		existing, _, _ := datasetRepo.FindAll(1, 200, ds.name)
		skip := false
		for _, e := range existing {
			if e.Name == ds.name && e.Year == ds.year {
				log.Printf("Dataset %q already exists — skipping", ds.name)
				skip = true
				break
			}
		}
		if skip {
			continue
		}

		dataset := &models.Dataset{
			Name:        ds.name,
			Year:        ds.year,
			Category:    ds.category,
			Description: "Synthetic dataset for demonstration purposes.",
			Columns: []models.DatasetColumn{
				{ColumnName: "Population", DataType: "numeric"},
				{ColumnName: "Male Population", DataType: "numeric"},
				{ColumnName: "Female Population", DataType: "numeric"},
				{ColumnName: "Literacy Rate", DataType: "numeric"},
				{ColumnName: "Poverty Rate", DataType: "numeric"},
			},
		}

		rows := make([]models.DatasetRow, len(upazilas))
		for i, upazila := range upazilas {
			pop := ds.popBase(i)
			male := roundFloat(pop * 0.502)
			female := pop - male
			literacy := 65.0 + float64(i%20)*1.2
			poverty := 25.0 - float64(i%15)*0.8
			if ds.year == 2025 {
				literacy += 3.5
				poverty -= 2.0
			}

			data := map[string]interface{}{
				"Population":      pop,
				"Male Population": male,
				"Female Population": female,
				"Literacy Rate":   roundFloat2(literacy),
				"Poverty Rate":    roundFloat2(poverty),
			}
			b, _ := json.Marshal(data)
			rows[i] = models.DatasetRow{
				Upazila: upazila,
				Data:    datatypes.JSON(b),
			}
		}

		if err := datasetRepo.Create(dataset, rows); err != nil {
			log.Fatalf("Failed to create dataset %q: %v", ds.name, err)
		}
		log.Printf("Created dataset: %q (%d rows)", ds.name, len(rows))
	}

	log.Println("Seed complete.")
}

func roundFloat(f float64) float64  { return float64(int(f)) }
func roundFloat2(f float64) float64 { return float64(int(f*10)) / 10 }
