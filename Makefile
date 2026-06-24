.PHONY: run build swagger tidy test

run:
	go run cmd/main.go

build:
	go build -o bin/dataset-api cmd/main.go

swagger:
	swag init -g cmd/main.go --output docs

tidy:
	go mod tidy

test:
	go test ./... -v

lint:
	golangci-lint run ./...
