package handlers

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"taskflow/internal/middleware"
	"taskflow/internal/models"
	"taskflow/internal/repositories"
	"taskflow/internal/services"
	"taskflow/internal/utils"
)

type ProjectHandler struct {
	projectService *services.ProjectService
}

func NewProjectHandler(projectService *services.ProjectService) *ProjectHandler {
	return &ProjectHandler{projectService: projectService}
}

func (h *ProjectHandler) List(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)

	var params models.PaginationParams
	c.ShouldBindQuery(&params)

	result, err := h.projectService.List(userID, params)
	if err != nil {
		utils.RespondInternalError(c)
		return
	}
	c.JSON(http.StatusOK, result)
}

func (h *ProjectHandler) Create(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)

	var req models.CreateProjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondValidationError(c, parseBindingError(err))
		return
	}

	project, err := h.projectService.Create(userID, req)
	if err != nil {
		utils.RespondInternalError(c)
		return
	}
	c.JSON(http.StatusCreated, project)
}

func (h *ProjectHandler) GetByID(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	project, err := h.projectService.GetByID(id)
	if err != nil {
		if errors.Is(err, repositories.ErrNotFound) {
			utils.RespondNotFound(c)
			return
		}
		utils.RespondInternalError(c)
		return
	}
	c.JSON(http.StatusOK, project)
}

func (h *ProjectHandler) Update(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	var req models.UpdateProjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondValidationError(c, parseBindingError(err))
		return
	}

	project, err := h.projectService.Update(id, userID, req)
	if err != nil {
		switch {
		case errors.Is(err, repositories.ErrNotFound):
			utils.RespondNotFound(c)
		case errors.Is(err, services.ErrForbidden):
			utils.RespondForbidden(c)
		default:
			utils.RespondInternalError(c)
		}
		return
	}
	c.JSON(http.StatusOK, project)
}

func (h *ProjectHandler) Delete(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	if err := h.projectService.Delete(id, userID); err != nil {
		switch {
		case errors.Is(err, repositories.ErrNotFound):
			utils.RespondNotFound(c)
		case errors.Is(err, services.ErrForbidden):
			utils.RespondForbidden(c)
		default:
			utils.RespondInternalError(c)
		}
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *ProjectHandler) GetStats(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	stats, err := h.projectService.GetStats(id, userID)
	if err != nil {
		if errors.Is(err, repositories.ErrNotFound) {
			utils.RespondNotFound(c)
			return
		}
		utils.RespondInternalError(c)
		return
	}
	c.JSON(http.StatusOK, stats)
}
