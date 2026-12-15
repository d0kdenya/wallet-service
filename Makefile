.PHONY: up down restart logs ps build reset

up:
	docker compose up --build -d

down:
	docker compose down

restart:
	docker compose restart

logs:
	docker compose logs -f

ps:
	docker compose ps -a

build:
	docker compose build

reset:
	docker compose down --volumes
	docker compose up --build -d
