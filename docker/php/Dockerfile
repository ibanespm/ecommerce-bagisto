FROM php:8.3-fpm

ADD https://github.com/mlocati/docker-php-extension-installer/releases/latest/download/install-php-extensions /usr/local/bin/
RUN chmod +x /usr/local/bin/install-php-extensions \
    && install-php-extensions bcmath calendar exif gd intl mbstring pdo_mysql zip opcache redis \
    && apt-get update && apt-get install -y --no-install-recommends git unzip curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

RUN { echo "memory_limit=512M"; echo "upload_max_filesize=20M"; echo "post_max_size=25M"; } > /usr/local/etc/php/conf.d/app.ini

WORKDIR /var/www/html

RUN { echo "opcache.enable=1"; echo "opcache.memory_consumption=256"; echo "opcache.max_accelerated_files=30000"; echo "opcache.validate_timestamps=1"; echo "opcache.revalidate_freq=2"; echo "realpath_cache_size=4096K"; echo "realpath_cache_ttl=600"; } > /usr/local/etc/php/conf.d/perf.ini
