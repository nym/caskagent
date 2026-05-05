-- The seed user created in V1 was a placeholder ("stub user"); rename to a
-- real-sounding identity now that the personal-shelf and portfolio views are
-- being shown to humans.
UPDATE app_user SET display_name = 'Craig McPeat' WHERE id = 1;
