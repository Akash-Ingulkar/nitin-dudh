FROM mcr.microsoft.com/devcontainers/php:1-8.2-bookworm

# PHP extensions used by the app: MySQL, PDF invoices (gd), Excel import/export (zip, gd), money maths (bcmath)
# (the base image's Yarn apt source has an expired signing key and breaks apt-get — Yarn isn't needed, npm is used)
RUN rm -f /etc/apt/sources.list.d/yarn.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends libpng-dev libjpeg62-turbo-dev libfreetype6-dev libzip-dev mariadb-client \
 && docker-php-ext-configure gd --with-freetype --with-jpeg \
 && docker-php-ext-install -j"$(nproc)" pdo_mysql gd zip bcmath exif \
 && apt-get clean && rm -rf /var/lib/apt/lists/*
