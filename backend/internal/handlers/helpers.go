package handlers

import (
	"strings"

	"github.com/go-playground/validator/v10"
)

func parseBindingError(err error) map[string]string {
	fields := make(map[string]string)

	if ve, ok := err.(validator.ValidationErrors); ok {
		for _, fe := range ve {
			field := strings.ToLower(fe.Field())
			switch fe.Tag() {
			case "required":
				fields[field] = "is required"
			case "email":
				fields[field] = "must be a valid email"
			case "min":
				fields[field] = "is too short (min " + fe.Param() + ")"
			case "max":
				fields[field] = "is too long (max " + fe.Param() + ")"
			default:
				fields[field] = "is invalid"
			}
		}
	} else {
		fields["body"] = "invalid JSON"
	}

	return fields
}
