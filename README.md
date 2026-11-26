# Finance Tracker

Personal finance tracker: Spring Boot REST API (React front end planned).

## Requirements

- JDK 21
- Node 22 (front end, later)
- Docker (PostgreSQL for development, Testcontainers for tests)

## Run

```bash
docker compose up -d db
cd backend && ./mvnw spring-boot:run
curl http://localhost:8080/actuator/health
```

If you override values in `.env`, export them before starting the backend:
`set -a; source .env; set +a`

## Test

```bash
cd backend && ./mvnw verify   # requires a running Docker daemon
```
