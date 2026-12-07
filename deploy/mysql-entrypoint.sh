#!/bin/sh
set -eu

# Compose file secrets retain host ownership. Copy the private key into a
# container-local tmpfs so only the MySQL account can read the working key.
install -d -m 0700 -o mysql -g mysql /run/mysql-keys
install -m 0600 -o mysql -g mysql /run/secrets/mysql_private_key /run/mysql-keys/private.pem
install -m 0644 -o mysql -g mysql /run/secrets/mysql_public_key /run/mysql-keys/public.pem

exec /usr/local/bin/docker-entrypoint.sh "$@"
