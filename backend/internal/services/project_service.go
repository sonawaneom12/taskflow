package services

import (
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"taskflow/internal/models"
	"taskflow/internal/repositories"
)

var ErrForbidden = errors.New("forbidden")

type ProjectService struct {
	projectRepo *repositories.ProjectRepository
	taskRepo    *repositories.TaskRepository
}

func NewProjectService(projectRepo *repositories.ProjectRepository, taskRepo *repositories.TaskRepository) *ProjectService {
	return &ProjectService{projectRepo: projectRepo, taskRepo: taskRepo}
}

func (s *ProjectService) Create(ownerID uuid.UUID, req models.CreateProjectRequest) (*models.Project, error) {
	project := &models.Project{
		ID:          uuid.New(),
		Name:        req.Name,
		Description: req.Description,
		OwnerID:     ownerID,
		CreatedAt:   time.Now(),
	}
	if err := s.projectRepo.Create(project); err != nil {
		return nil, fmt.Errorf("create project: %w", err)
	}
	return project, nil
}

func (s *ProjectService) List(userID uuid.UUID, params models.PaginationParams) (*models.PaginatedResponse, error) {
	params.Normalize()
	projects, total, err := s.projectRepo.FindAccessibleByUser(userID, params)
	if err != nil {
		return nil, fmt.Errorf("list projects: %w", err)
	}

	pages := total / params.Limit
	if total%params.Limit != 0 {
		pages++
	}

	return &models.PaginatedResponse{
		Data:  projects,
		Total: total,
		Page:  params.Page,
		Limit: params.Limit,
		Pages: pages,
	}, nil
}

func (s *ProjectService) GetByID(id uuid.UUID) (*models.Project, error) {
	project, err := s.projectRepo.FindByID(id)
	if err != nil {
		if errors.Is(err, repositories.ErrNotFound) {
			return nil, repositories.ErrNotFound
		}
		return nil, fmt.Errorf("get project: %w", err)
	}

	// Fetch tasks for this project
	filter := repositories.TaskFilter{}
	taskParams := models.PaginationParams{Page: 1, Limit: 1000}
	tasks, _, err := s.taskRepo.FindByProject(id, filter, taskParams)
	if err != nil {
		return nil, fmt.Errorf("get tasks: %w", err)
	}
	project.Tasks = tasks
	return project, nil
}

func (s *ProjectService) Update(id, userID uuid.UUID, req models.UpdateProjectRequest) (*models.Project, error) {
	project, err := s.projectRepo.FindByID(id)
	if err != nil {
		return nil, err
	}
	if project.OwnerID != userID {
		return nil, ErrForbidden
	}
	return s.projectRepo.Update(id, req)
}

func (s *ProjectService) Delete(id, userID uuid.UUID) error {
	project, err := s.projectRepo.FindByID(id)
	if err != nil {
		return err
	}
	if project.OwnerID != userID {
		return ErrForbidden
	}
	return s.projectRepo.Delete(id)
}

func (s *ProjectService) GetStats(id, userID uuid.UUID) (*models.ProjectStats, error) {
	project, err := s.projectRepo.FindByID(id)
	if err != nil {
		return nil, err
	}
	_ = project // authorization: any accessible user can see stats
	return s.projectRepo.GetStats(id)
}
