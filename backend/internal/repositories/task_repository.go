package repositories

import (
	"database/sql"
	"errors"
	"fmt"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	"taskflow/internal/models"
)

type TaskRepository struct {
	db *sqlx.DB
}

func NewTaskRepository(db *sqlx.DB) *TaskRepository {
	return &TaskRepository{db: db}
}

func (r *TaskRepository) Create(task *models.Task) error {
	query := `
		INSERT INTO tasks (id, title, description, status, priority, project_id, assignee_id, due_date, creator_id, created_at, updated_at)
		VALUES (:id, :title, :description, :status, :priority, :project_id, :assignee_id, :due_date, :creator_id, :created_at, :updated_at)
	`
	_, err := r.db.NamedExec(query, task)
	if err != nil {
		return fmt.Errorf("create task: %w", err)
	}
	return nil
}

func (r *TaskRepository) FindByID(id uuid.UUID) (*models.Task, error) {
	var task models.Task
	err := r.db.Get(&task, "SELECT * FROM tasks WHERE id = $1", id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, fmt.Errorf("find task by id: %w", err)
	}
	return &task, nil
}

type TaskFilter struct {
	Status     *models.TaskStatus
	AssigneeID *uuid.UUID
}

func (r *TaskRepository) FindByProject(projectID uuid.UUID, filter TaskFilter, params models.PaginationParams) ([]models.Task, int, error) {
	baseWhere := "WHERE project_id = $1"
	args := []interface{}{projectID}
	argIdx := 2

	if filter.Status != nil {
		baseWhere += fmt.Sprintf(" AND status = $%d", argIdx)
		args = append(args, string(*filter.Status))
		argIdx++
	}
	if filter.AssigneeID != nil {
		baseWhere += fmt.Sprintf(" AND assignee_id = $%d", argIdx)
		args = append(args, *filter.AssigneeID)
		argIdx++
	}

	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM tasks %s", baseWhere)
	var total int
	if err := r.db.QueryRowx(countQuery, args...).Scan(&total); err != nil {
		return nil, 0, fmt.Errorf("count tasks: %w", err)
	}

	listQuery := fmt.Sprintf(
		"SELECT * FROM tasks %s ORDER BY created_at DESC LIMIT $%d OFFSET $%d",
		baseWhere, argIdx, argIdx+1,
	)
	args = append(args, params.Limit, params.Offset())

	var tasks []models.Task
	if err := r.db.Select(&tasks, listQuery, args...); err != nil {
		return nil, 0, fmt.Errorf("list tasks: %w", err)
	}
	return tasks, total, nil
}

func (r *TaskRepository) Update(id uuid.UUID, req models.UpdateTaskRequest) (*models.Task, error) {
	task, err := r.FindByID(id)
	if err != nil {
		return nil, err
	}

	if req.Title != nil {
		task.Title = *req.Title
	}
	if req.Description != nil {
		task.Description = req.Description
	}
	if req.Status != nil {
		task.Status = *req.Status
	}
	if req.Priority != nil {
		task.Priority = *req.Priority
	}
	if req.AssigneeID != nil {
		task.AssigneeID = req.AssigneeID
	}
	if req.DueDate != nil {
		task.DueDate = req.DueDate
	}

	query := `
		UPDATE tasks
		SET title=$1, description=$2, status=$3, priority=$4, assignee_id=$5, due_date=$6, updated_at=NOW()
		WHERE id=$7
		RETURNING updated_at
	`
	err = r.db.QueryRowx(query,
		task.Title, task.Description, task.Status, task.Priority,
		task.AssigneeID, task.DueDate, id,
	).Scan(&task.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("update task: %w", err)
	}
	return task, nil
}

func (r *TaskRepository) Delete(id uuid.UUID) error {
	result, err := r.db.Exec("DELETE FROM tasks WHERE id = $1", id)
	if err != nil {
		return fmt.Errorf("delete task: %w", err)
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *TaskRepository) FindByProjectIDs(projectIDs []uuid.UUID) ([]models.Task, error) {
	if len(projectIDs) == 0 {
		return nil, nil
	}
	query, args, err := sqlx.In("SELECT * FROM tasks WHERE project_id IN (?) ORDER BY created_at DESC", projectIDs)
	if err != nil {
		return nil, err
	}
	query = r.db.Rebind(query)
	var tasks []models.Task
	if err := r.db.Select(&tasks, query, args...); err != nil {
		return nil, fmt.Errorf("find tasks by project ids: %w", err)
	}
	return tasks, nil
}
