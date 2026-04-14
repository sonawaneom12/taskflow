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

type TaskHandler struct {
	taskService *services.TaskService
}

func NewTaskHandler(taskService *services.TaskService) *TaskHandler {
	return &TaskHandler{taskService: taskService}
}

func (h *TaskHandler) ListByProject(c *gin.Context) {
	projectID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	filter := repositories.TaskFilter{}
	if status := c.Query("status"); status != "" {
		s := models.TaskStatus(status)
		filter.Status = &s
	}
	if assignee := c.Query("assignee"); assignee != "" {
		aid, err := uuid.Parse(assignee)
		if err == nil {
			filter.AssigneeID = &aid
		}
	}

	var params models.PaginationParams
	c.ShouldBindQuery(&params)

	result, err := h.taskService.ListByProject(projectID, filter, params)
	if err != nil {
		utils.RespondInternalError(c)
		return
	}
	c.JSON(http.StatusOK, result)
}

func (h *TaskHandler) Create(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)
	projectID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	var req models.CreateTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondValidationError(c, parseBindingError(err))
		return
	}

	task, err := h.taskService.Create(projectID, userID, req)
	if err != nil {
		if errors.Is(err, repositories.ErrNotFound) {
			utils.RespondNotFound(c)
			return
		}
		utils.RespondInternalError(c)
		return
	}
	c.JSON(http.StatusCreated, task)
}

func (h *TaskHandler) Update(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)
	taskID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	var req models.UpdateTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.RespondValidationError(c, parseBindingError(err))
		return
	}

	task, err := h.taskService.Update(taskID, userID, req)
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
	c.JSON(http.StatusOK, task)
}

func (h *TaskHandler) Delete(c *gin.Context) {
	userID, _ := middleware.GetUserID(c)
	taskID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		utils.RespondNotFound(c)
		return
	}

	if err := h.taskService.Delete(taskID, userID); err != nil {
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
