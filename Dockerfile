# Future server-side deployment Dockerfile
# This is a placeholder for when the server component (Axum) is added

FROM rust:1.95-slim-bookworm AS builder
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src-server/ ./src-server/
RUN cargo build --release --bin server

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
RUN adduser --disabled-password --gecos '' appuser
COPY --from=builder /app/target/release/server /usr/local/bin/server
EXPOSE 3000
USER appuser
CMD ["server"]
