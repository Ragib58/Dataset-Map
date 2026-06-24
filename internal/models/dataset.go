package models

import "time"

type Dataset struct {
	ID          uint            `gorm:"primarykey;autoIncrement"      json:"id"`
	Name        string          `gorm:"not null;type:varchar(255)"    json:"name"`
	Year        int             `gorm:"not null"                      json:"year"`
	Category    string          `gorm:"type:varchar(100)"             json:"category"`
	Description string          `gorm:"type:text"                     json:"description"`
	CreatedAt   time.Time       `                                     json:"created_at"`
	Columns     []DatasetColumn `gorm:"foreignKey:DatasetID;constraint:OnDelete:CASCADE" json:"columns,omitempty"`
	Rows        []DatasetRow    `gorm:"foreignKey:DatasetID;constraint:OnDelete:CASCADE" json:"rows,omitempty"`
}
