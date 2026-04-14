package services

import (
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"taskflow/internal/models"
	"taskflow/internal/repositories"
)

type TaskService struct {
	taskRepo    *repositories.TaskRepository
	projectRepo *repositories.ProjectRepository
}

func NewTaskService(taskRepo *repositories.TaskRepository, projectRepo *repositories.ProjectRepository) *TaskService {
	return &TaskService{taskRepo: taskRepo, projectRepo: projectRepo}
}

func (s *TaskService) Create(projectID, creatorID uuid.UUID, req models.CreateTaskRequest) (*models.Task, error) {
	// Verify project exists
	if _, err := s.projectRepo.FindByID(projectID); err != nil {
		return nil, err
	}

	priority := req.Priority
	if priority == "" {
		priority = models.PriorityMedium
	}

	task := &models.Task{
		ID:          uuid.New(),
		Title:       req.Title,
		Description: req.Description,
		Status:      models.TaskStatusTodo,
		Priority:    priority,
		ProjectID:   projectID,
		AssigneeID:  req.AssigneeID,
		DueDate:     req.DueDate,
		CreatorID:   creatorID,
		CreatedAt:   time.Now(),
		UpdatedAt:   time.Now(),
	}

	if err := s.taskRepo.Create(task); err != nil {
		return nil, fmt.Errorf("create task: %w", err)
	}
	return task, nil
}

func (s *TaskService) ListByProject(projectID uuid.UUID, filter repositories.TaskFilter, params models.PaginationParams) (*models.PaginatedResponse, error) {
	params.Normalize()
	tasks, total, err := s.taskRepo.FindByProject(projectID, filter, params)
	if err != nil {
		return nil, fmt.Errorf("list tasks: %w", err)
	}

	pages := total / params.Limit
	if total%params.Limit != 0 {
		pages++
	}

	return &models.PaginatedResponse{
		Data:  tasks,
		Total: total,
		Page:  params.Page,
		Limit: params.Limit,
		Pages: pages,
	}, nil
}

func (s *TaskService) Update(taskID, userID uuid.UUID, req models.UpdateTaskRequest) (*models.Task, error) {
	// Any authenticated user can update a task (extend with role checks as needed)
	return s.taskRepo.Update(taskID, req)
}

func (s *TaskService) Delete(taskID, userID uuid.UUID) error {
	task, err := s.taskRepo.FindByID(taskID)
	if err != nil {
		return err
	}

	// Only creator can delete the task, or project owner
	project, err := s.projectRepo.FindByID(task.ProjectID)
	if err != nil {
		return err
	}

	if task.CreatorID != userID && project.OwnerID != userID {
		return ErrForbidden
	}

	return s.taskRepo.Delete(taskID)
}

func (s *TaskService) GetByID(taskID uuid.UUID) (*models.Task, error) {
	task, err := s.taskRepo.FindByID(taskID)
	if err != nil {
		if errors.Is(err, repositories.ErrNotFound) {
			return nil, repositories.ErrNotFound
		}
		return nil, err
	}
	return task, nil
}
