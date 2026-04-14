package tests

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-migrate/migrate/v4"
	_ "github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	_ "github.com/lib/pq"
	"go.uber.org/zap"

	"taskflow/internal/handlers"
	"taskflow/internal/middleware"
	"taskflow/internal/repositories"
	"taskflow/internal/services"
)

var testDB *sqlx.DB
var testRouter *gin.Engine

func TestMain(m *testing.M) {
	os.Setenv("JWT_SECRET", "test-secret-key-for-integration-tests")

	dsn := fmt.Sprintf(
		"host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		getEnv("TEST_DB_HOST", "localhost"),
		getEnv("TEST_DB_PORT", "5432"),
		getEnv("TEST_DB_USER", "taskflow"),
		getEnv("TEST_DB_PASSWORD", "taskflow"),
		getEnv("TEST_DB_NAME", "taskflow_test"),
	)

	var err error
	for i := 0; i < 5; i++ {
		testDB, err = sqlx.Connect("postgres", dsn)
		if err == nil {
			break
		}
		time.Sleep(2 * time.Second)
	}
	if err != nil {
		fmt.Printf("Could not connect to test database: %v\n", err)
		os.Exit(1)
	}

	// Run migrations
	dbURL := fmt.Sprintf(
		"postgres://%s:%s@%s:%s/%s?sslmode=disable",
		getEnv("TEST_DB_USER", "taskflow"),
		getEnv("TEST_DB_PASSWORD", "taskflow"),
		getEnv("TEST_DB_HOST", "localhost"),
		getEnv("TEST_DB_PORT", "5432"),
		getEnv("TEST_DB_NAME", "taskflow_test"),
	)
	mig, err := migrate.New("file://../migrations", dbURL)
	if err == nil {
		mig.Up()
		mig.Close()
	}

	testRouter = setupRouter()
	code := m.Run()
	testDB.Close()
	os.Exit(code)
}

func setupRouter() *gin.Engine {
	gin.SetMode(gin.TestMode)
	logger, _ := zap.NewNop().Sugar().Desugar(), nil

	userRepo := repositories.NewUserRepository(testDB)
	projectRepo := repositories.NewProjectRepository(testDB)
	taskRepo := repositories.NewTaskRepository(testDB)

	authSvc := services.NewAuthService(userRepo)
	projectSvc := services.NewProjectService(projectRepo, taskRepo)
	taskSvc := services.NewTaskService(taskRepo, projectRepo)

	authH := handlers.NewAuthHandler(authSvc)
	projectH := handlers.NewProjectHandler(projectSvc)
	taskH := handlers.NewTaskHandler(taskSvc)

	r := gin.New()
	r.Use(middleware.RecoveryMiddleware(logger))

	r.POST("/auth/register", authH.Register)
	r.POST("/auth/login", authH.Login)

	api := r.Group("/")
	api.Use(middleware.AuthMiddleware())
	api.GET("/projects", projectH.List)
	api.POST("/projects", projectH.Create)
	api.GET("/projects/:id", projectH.GetByID)
	api.PATCH("/projects/:id", projectH.Update)
	api.DELETE("/projects/:id", projectH.Delete)
	api.GET("/projects/:id/tasks", taskH.ListByProject)
	api.POST("/projects/:id/tasks", taskH.Create)
	api.PATCH("/tasks/:id", taskH.Update)
	api.DELETE("/tasks/:id", taskH.Delete)

	return r
}

// ── Test helpers ──────────────────────────────────────────────────────────────

func doRequest(t *testing.T, method, path string, body interface{}, token string) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		json.NewEncoder(&buf).Encode(body)
	}
	req, _ := http.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rr := httptest.NewRecorder()
	testRouter.ServeHTTP(rr, req)
	return rr
}

func registerAndLogin(t *testing.T) (string, string) {
	t.Helper()
	email := fmt.Sprintf("test-%s@example.com", uuid.New().String()[:8])
	body := map[string]string{"name": "Test User", "email": email, "password": "password123"}
	rr := doRequest(t, "POST", "/auth/register", body, "")
	if rr.Code != http.StatusCreated {
		t.Fatalf("register failed: %d %s", rr.Code, rr.Body.String())
	}
	var resp map[string]interface{}
	json.NewDecoder(rr.Body).Decode(&resp)
	return resp["token"].(string), email
}

// ── Auth Tests ────────────────────────────────────────────────────────────────

func TestRegister_Success(t *testing.T) {
	email := fmt.Sprintf("reg-%s@example.com", uuid.New().String()[:8])
	rr := doRequest(t, "POST", "/auth/register", map[string]string{
		"name": "Jane Doe", "email": email, "password": "secret123",
	}, "")

	if rr.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", rr.Code, rr.Body.String())
	}
	var resp map[string]interface{}
	json.NewDecoder(rr.Body).Decode(&resp)
	if resp["token"] == nil {
		t.Error("expected token in response")
	}
}

func TestRegister_DuplicateEmail(t *testing.T) {
	email := fmt.Sprintf("dup-%s@example.com", uuid.New().String()[:8])
	doRequest(t, "POST", "/auth/register", map[string]string{
		"name": "First", "email": email, "password": "pass123",
	}, "")
	rr := doRequest(t, "POST", "/auth/register", map[string]string{
		"name": "Second", "email": email, "password": "pass123",
	}, "")
	if rr.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for duplicate email, got %d", rr.Code)
	}
}

func TestLogin_InvalidCredentials(t *testing.T) {
	rr := doRequest(t, "POST", "/auth/login", map[string]string{
		"email": "nobody@example.com", "password": "wrongpass",
	}, "")
	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}

func TestProtectedRoute_NoToken(t *testing.T) {
	rr := doRequest(t, "GET", "/projects", nil, "")
	if rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rr.Code)
	}
}

// ── Project Tests ─────────────────────────────────────────────────────────────

func TestCreateAndGetProject(t *testing.T) {
	token, _ := registerAndLogin(t)

	rr := doRequest(t, "POST", "/projects", map[string]string{
		"name": "My Test Project", "description": "desc",
	}, token)
	if rr.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", rr.Code, rr.Body.String())
	}

	var project map[string]interface{}
	json.NewDecoder(rr.Body).Decode(&project)
	id := project["id"].(string)

	rr2 := doRequest(t, "GET", "/projects/"+id, nil, token)
	if rr2.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rr2.Code)
	}
}

func TestDeleteProject_Forbidden(t *testing.T) {
	token1, _ := registerAndLogin(t)
	token2, _ := registerAndLogin(t)

	rr := doRequest(t, "POST", "/projects", map[string]string{"name": "Owner's Project"}, token1)
	var project map[string]interface{}
	json.NewDecoder(rr.Body).Decode(&project)
	id := project["id"].(string)

	rr2 := doRequest(t, "DELETE", "/projects/"+id, nil, token2)
	if rr2.Code != http.StatusForbidden {
		t.Fatalf("expected 403, got %d", rr2.Code)
	}
}

// ── Task Tests ────────────────────────────────────────────────────────────────

func TestCreateTask_Success(t *testing.T) {
	token, _ := registerAndLogin(t)

	rr := doRequest(t, "POST", "/projects", map[string]string{"name": "Task Test Project"}, token)
	var project map[string]interface{}
	json.NewDecoder(rr.Body).Decode(&project)
	pid := project["id"].(string)

	rr2 := doRequest(t, "POST", "/projects/"+pid+"/tasks", map[string]interface{}{
		"title": "My Task", "priority": "high",
	}, token)
	if rr2.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", rr2.Code, rr2.Body.String())
	}
}

func TestUpdateTaskStatus(t *testing.T) {
	token, _ := registerAndLogin(t)

	rr := doRequest(t, "POST", "/projects", map[string]string{"name": "Status Test"}, token)
	var project map[string]interface{}
	json.NewDecoder(rr.Body).Decode(&project)
	pid := project["id"].(string)

	rr2 := doRequest(t, "POST", "/projects/"+pid+"/tasks", map[string]interface{}{
		"title": "Status Task",
	}, token)
	var task map[string]interface{}
	json.NewDecoder(rr2.Body).Decode(&task)
	tid := task["id"].(string)

	rr3 := doRequest(t, "PATCH", "/tasks/"+tid, map[string]string{"status": "done"}, token)
	if rr3.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rr3.Code, rr3.Body.String())
	}
	var updated map[string]interface{}
	json.NewDecoder(rr3.Body).Decode(&updated)
	if updated["status"] != "done" {
		t.Errorf("expected status=done, got %v", updated["status"])
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
