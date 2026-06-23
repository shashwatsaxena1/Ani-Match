# AniMatch Production Database Plan

Phase 1 now hardens authentication, roles, sessions, rate limits, and audit logs while keeping local JSON storage so the app stays easy to run on a laptop.

For real launch, migrate the same models to PostgreSQL using `schema.sql` or Prisma. The important production tables are:

- users
- sessions
- audit_logs
- media/content tables
- creator channels
- activity/recommendation events

Do not launch licensed streaming with JSON files as the permanent database.
