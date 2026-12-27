<?php

declare(strict_types=1);

use Symfony\Component\Dotenv\Dotenv;

require dirname(__DIR__).'/vendor/autoload.php';

if (method_exists(Dotenv::class, 'bootEnv')) {
    (new Dotenv())->bootEnv(dirname(__DIR__).'/.env');
}

$process = getenv('TEST_TOKEN');
if (false !== $process && '' !== $process) {
    $_SERVER['APP_SHARE_DIR'] = $_ENV['APP_SHARE_DIR'] = 'var/share/test-'.$process;
    $_SERVER['APP_CACHE_DIR'] = $_ENV['APP_CACHE_DIR'] = 'var/cache/test-'.$process;
}

if ($_SERVER['APP_DEBUG']) {
    umask(0000);
}
