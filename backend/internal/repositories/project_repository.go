package repositories

import (
	"database/sql"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	"taskflow/internal/models"
)

type ProjectRepository struct {
	db *sqlx.DB
}

func NewProjectRepository(db *sqlx.DB) *ProjectRepository {
	return &ProjectRepository{db: db}
}

func (r *ProjectRepository) Create(project *models.Project) error {
	query := `
		INSERT INTO projects (id, name, description, owner_id, created_at)
		VALUES (:id, :name, :description, :owner_id, :created_at)
	`
	_, err := r.db.NamedExec(query, project)
	if err != nil {
		return fmt.Errorf("create project: %w", err)
	}
	return nil
}

func (r *ProjectRepository) FindByID(id uuid.UUID) (*models.Project, error) {
	var project models.Project
	err := r.db.Get(&project, "SELECT * FROM projects WHERE id = $1", id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("find project by id: %w", err)
	}
	return &project, nil
}

// FindAccessibleByUser returns projects the user owns or has tasks in
func (r *ProjectRepository) FindAccessibleByUser(userID uuid.UUID, params models.PaginationParams) ([]models.Project, int, error) {
	countQuery := `
		SELECT COUNT(DISTINCT p.id)
		FROM projects p
		LEFT JOIN tasks t ON t.project_id = p.id
		WHERE p.owner_id = $1 OR t.assignee_id = $1 OR t.creator_id = $1
	`
	var total int
	if err := r.db.Get(&total, countQuery, userID); err != nil {
		return nil, 0, fmt.Errorf("count projects: %w", err)
	}

	query := `
		SELECT DISTINCT p.*
		FROM projects p
		LEFT JOIN tasks t ON t.project_id = p.id
		WHERE p.owner_id = $1 OR t.assignee_id = $1 OR t.creator_id = $1
		ORDER BY p.created_at DESC
		LIMIT $2 OFFSET $3
	`
	var projects []models.Project
	if err := r.db.Select(&projects, query, userID, params.Limit, params.Offset()); err != nil {
		return nil, 0, fmt.Errorf("list projects: %w", err)
	}
	return projects, total, nil
}

func (r *ProjectRepository) Update(id uuid.UUID, req models.UpdateProjectRequest) (*models.Project, error) {
	project, err := r.FindByID(id)
	if err != nil {
		return nil, err
	}

	if req.Name != nil {
		project.Name = *req.Name
	}
	if req.Description != nil {
		project.Description = req.Description
	}

	query := `UPDATE projects SET name = $1, description = $2 WHERE id = $3`
	_, err = r.db.Exec(query, project.Name, project.Description, id)
	if err != nil {
		return nil, fmt.Errorf("update project: %w", err)
	}

	return project, nil
}

func (r *ProjectRepository) Delete(id uuid.UUID) error {
	result, err := r.db.Exec("DELETE FROM projects WHERE id = $1", id)
	if err != nil {
		return fmt.Errorf("delete project: %w", err)
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *ProjectRepository) GetStats(projectID uuid.UUID) (*models.ProjectStats, error) {
	type statusCount struct {
		Status string `db:"status"`
		Count  int    `db:"count"`
	}

	var statusCounts []statusCount
	err := r.db.Select(&statusCounts, `
		SELECT status, COUNT(*) as count
		FROM tasks WHERE project_id = $1
		GROUP BY status
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("get status stats: %w", err)
	}

	type assigneeCount struct {
		AssigneeID string `db:"assignee_id"`
		Count      int    `db:"count"`
	}
	var assigneeCounts []assigneeCount
	err = r.db.Select(&assigneeCounts, `
		SELECT assignee_id::text, COUNT(*) as count
		FROM tasks WHERE project_id = $1 AND assignee_id IS NOT NULL
		GROUP BY assignee_id
	`, projectID)
	if err != nil {
		return nil, fmt.Errorf("get assignee stats: %w", err)
	}

	var total int
	r.db.Get(&total, "SELECT COUNT(*) FROM tasks WHERE project_id = $1", projectID)

	stats := &models.ProjectStats{
		Total:      total,
		ByStatus:   make(map[string]int),
		ByAssignee: make(map[string]int),
	}
	for _, sc := range statusCounts {
		stats.ByStatus[sc.Status] = sc.Count
	}
	for _, ac := range assigneeCounts {
		stats.ByAssignee[ac.AssigneeID] = ac.Count
	}
	return stats, nil
}
