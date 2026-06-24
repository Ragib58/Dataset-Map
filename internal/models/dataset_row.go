package models

import (
	"time"

	"gorm.io/datatypes"
)

type DatasetRow struct {
	ID        uint           `gorm:"primarykey;autoIncrement"           json:"id"`
	DatasetID uint           `gorm:"not null;index"                     json:"dataset_id"`
	Upazila   string         `gorm:"not null;type:varchar(255);index"   json:"upazila"`
	Data      datatypes.JSON `gorm:"type:jsonb;not null;default:'{}'"   json:"data"`
	CreatedAt time.Time      `                                           json:"created_at"`
}
