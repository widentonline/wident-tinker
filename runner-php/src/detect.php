function wident_read_json(string $path): ?array
{
    if (!is_readable($path)) {
        return null;
    }
    $decoded = json_decode((string) file_get_contents($path), true);
    return is_array($decoded) ? $decoded : null;
}

function wident_env_value(string $path, string $key): ?string
{
    if (!is_readable($path)) {
        return null;
    }
    $lines = @file($path, FILE_IGNORE_NEW_LINES);
    foreach ($lines ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }
        [$found, $raw] = explode('=', $line, 2);
        if (trim($found) !== $key) {
            continue;
        }
        return wident_unquote(trim($raw));
    }
    return null;
}

function wident_unquote(string $value): string
{
    $length = strlen($value);
    if ($length >= 2) {
        $quote = $value[0];
        if (($quote === '"' || $quote === "'") && $value[$length - 1] === $quote) {
            return substr($value, 1, -1);
        }
    }
    return $value;
}

function wident_locked_laravel_version(string $cwd): ?string
{
    $installed = $cwd.'/vendor/composer/installed.php';
    if (is_readable($installed)) {
        $packages = require $installed;
        $meta = $packages['versions']['laravel/framework'] ?? null;
        if (is_array($meta)) {
            $version = $meta['pretty_version'] ?? $meta['version'] ?? null;
            if (is_string($version) && $version !== '') {
                return ltrim($version, 'v');
            }
        }
    }
    $lock = wident_read_json($cwd.'/composer.lock');
    if (!is_array($lock)) {
        return null;
    }
    foreach (['packages', 'packages-dev'] as $section) {
        foreach ($lock[$section] ?? [] as $package) {
            if (($package['name'] ?? null) === 'laravel/framework') {
                $version = $package['version'] ?? null;
                return is_string($version) ? ltrim($version, 'v') : null;
            }
        }
    }
    return null;
}

function wident_detect(string $cwd): array
{
    $composer = wident_read_json($cwd.'/composer.json');
    $constraint = $composer['require']['laravel/framework'] ?? null;
    $constraint = is_string($constraint) ? $constraint : null;
    $hasFramework = is_dir($cwd.'/vendor/laravel/framework');
    $kind = is_file($cwd.'/artisan') && ($constraint !== null || $hasFramework)
        ? 'laravel'
        : ($composer !== null ? 'composer' : 'plain');
    $name = wident_env_value($cwd.'/.env', 'APP_NAME');
    if ($name === null || $name === '') {
        $package = $composer['name'] ?? null;
        $name = is_string($package) ? $package : null;
    }
    return [
        'kind' => $kind,
        'path' => $cwd,
        'laravel_version' => $kind === 'laravel' ? wident_locked_laravel_version($cwd) : null,
        'laravel_constraint' => $kind === 'laravel' ? $constraint : null,
        'app_name' => $name,
        'environment' => wident_env_value($cwd.'/.env', 'APP_ENV'),
        'user' => wident_process_user(),
        'owner' => wident_path_owner($cwd),
    ];
}

function wident_process_user(): ?string
{
    if (function_exists('posix_geteuid') && function_exists('posix_getpwuid')) {
        $info = posix_getpwuid(posix_geteuid());
        if (is_array($info) && is_string($info['name'] ?? null) && $info['name'] !== '') {
            return $info['name'];
        }
    }
    $name = getenv('USER') ?: getenv('LOGNAME');
    return is_string($name) && $name !== '' ? $name : null;
}

function wident_path_owner(string $path): ?string
{
    if (!function_exists('posix_getpwuid')) {
        return null;
    }
    $uid = @fileowner($path);
    if (!is_int($uid)) {
        return null;
    }
    $info = posix_getpwuid($uid);
    return is_array($info) && is_string($info['name'] ?? null) ? $info['name'] : null;
}

function wident_owner_notice(array $project): ?string
{
    $user = $project['user'] ?? null;
    $owner = $project['owner'] ?? null;
    if (!is_string($user) || !is_string($owner) || $user === '' || $owner === '' || $user === $owner) {
        return null;
    }
    return "PHP is running as {$user}, but this folder is owned by {$owner}.";
}

function wident_php_info(): array
{
    return [
        'version' => PHP_VERSION,
        'binary' => PHP_BINARY,
        'ini' => php_ini_loaded_file() ?: null,
        'sapi' => PHP_SAPI,
        'xdebug' => extension_loaded('xdebug'),
    ];
}
