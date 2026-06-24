package models

type DatasetColumn struct {
	ID         uint   `gorm:"primarykey;autoIncrement"             json:"id"`
	DatasetID  uint   `gorm:"not null;index"                       json:"dataset_id"`
	ColumnName string `gorm:"not null;type:varchar(255)"           json:"column_name"`
	DataType   string `gorm:"not null;type:varchar(50);default:'string'" json:"data_type"`
}
