package models

import "time"

const (
	RoleAdmin = "admin"
	RoleUser  = "user"
)

type User struct {
	ID        uint      `gorm:"primarykey;autoIncrement"               json:"id"`
	Name      string    `gorm:"not null;type:varchar(255)"             json:"name"`
	Email     string    `gorm:"not null;type:varchar(255);uniqueIndex" json:"email"`
	Password  string    `gorm:"not null"                               json:"-"`
	Role      string    `gorm:"not null;type:varchar(50);default:'user'" json:"role"`
	CreatedAt time.Time `                                               json:"created_at"`
}
