-- Seed: test user (password: password123, bcrypt cost 12)
INSERT INTO users (id, name, email, password, created_at)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'Test User',
    'test@example.com',
    '$2a$12$C6UzMDM.H6dfI/f/IKcEe.7jZQ6VykBLL8GMDJ9ZhuttW5Ag7P3cu',
    NOW()
) ON CONFLICT DO NOTHING;

-- Seed: project
INSERT INTO projects (id, name, description, owner_id, created_at)
VALUES (
    'b0000000-0000-0000-0000-000000000001',
    'TaskFlow Demo Project',
    'A sample project to get you started',
    'a0000000-0000-0000-0000-000000000001',
    NOW()
) ON CONFLICT DO NOTHING;

-- Seed: tasks with different statuses
INSERT INTO tasks (id, title, description, status, priority, project_id, creator_id, created_at, updated_at)
VALUES
(
    'c0000000-0000-0000-0000-000000000001',
    'Set up project structure',
    'Initialize the repository, set up CI/CD pipeline, and configure environments.',
    'done',
    'high',
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '3 days',
    NOW() - INTERVAL '1 day'
),
(
    'c0000000-0000-0000-0000-000000000002',
    'Design the database schema',
    'Define all tables, relationships, and indexes needed for the application.',
    'in_progress',
    'high',
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '2 hours'
),
(
    'c0000000-0000-0000-0000-000000000003',
    'Build the frontend UI',
    'Implement the React frontend with all required pages and components.',
    'todo',
    'medium',
    'b0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '1 day'
) ON CONFLICT DO NOTHING;
