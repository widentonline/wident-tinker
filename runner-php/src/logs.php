function wident_logs(string $cwd, array $project, string $wanted): array
{
    $started = microtime(true);
    try {
        if ($project['kind'] === 'laravel') {
            wident_boot_laravel($cwd);
            $project = wident_confirm_project($project);
            $index = wident_log_index();
        } else {
            $index = wident_plain_logs();
        }
        $read = wident_log_body($index['files'], $wanted);
        $public = [];
        foreach ($index['files'] as $file) {
            unset($file['real'], $file['mtime']);
            $public[] = $file;
        }
        $result = wident_result(true, $read['text'], $project, [], null, wident_elapsed($started), 'log');
        $result['logs'] = [
            'channel' => $index['channel'],
            'files' => $public,
            'notes' => $index['notes'],
            'selected' => $read['selected'],
            'truncated' => $read['truncated'],
        ];

        return $result;
    } catch (Throwable $error) {
        return wident_result(false, '', $project, [], wident_error($error), wident_elapsed($started));
    }
}

function wident_log_index(): array
{
    $config = config('logging');
    $channels = is_array($config['channels'] ?? null) ? $config['channels'] : [];
    $default = is_string($config['default'] ?? null) ? $config['default'] : '';
    $active = [];
    wident_log_active($default, $channels, $active);
    $deprecations = $config['deprecations']['channel'] ?? null;
    if (is_string($deprecations) && $deprecations !== '' && $deprecations !== 'null') {
        wident_log_active($deprecations, $channels, $active);
    }
    $files = [];
    $notes = [];
    $seen = [];
    foreach ($channels as $name => $channel) {
        if (!is_string($name) || !is_array($channel)) {
            continue;
        }
        $driver = is_string($channel['driver'] ?? null) ? $channel['driver'] : '';
        if ($driver === 'single' || $driver === 'daily') {
            wident_log_paths($name, $driver, (string) ($channel['path'] ?? ''), $files, $seen);
            continue;
        }
        if (!isset($active[$name]) || $driver === 'stack') {
            continue;
        }
        if ($driver === 'errorlog') {
            wident_log_errorlog($name, $files, $notes, $seen);
            continue;
        }
        $notes[] = $name.' uses '.$driver.' and does not write a file in this project.';
    }
    usort($files, static fn (array $a, array $b): int => ($b['mtime'] <=> $a['mtime']));

    return [
        'channel' => $default,
        'files' => array_slice($files, 0, 40),
        'notes' => $notes,
    ];
}

function wident_plain_logs(): array
{
    $files = [];
    $notes = ['This directory has no Laravel logging.php.'];
    $seen = [];
    wident_log_errorlog('errorlog', $files, $notes, $seen);

    return ['channel' => 'errorlog', 'files' => $files, 'notes' => $notes];
}

function wident_log_active(string $name, array $channels, array &$active): void
{
    if ($name === '' || isset($active[$name]) || !is_array($channels[$name] ?? null)) {
        return;
    }
    $active[$name] = true;
    $channel = $channels[$name];
    if (($channel['driver'] ?? '') !== 'stack' || !is_array($channel['channels'] ?? null)) {
        return;
    }
    foreach ($channel['channels'] as $child) {
        if (is_string($child)) {
            wident_log_active($child, $channels, $active);
        }
    }
}

function wident_log_paths(string $channel, string $driver, string $path, array &$files, array &$seen): void
{
    if ($path === '') {
        return;
    }
    $candidates = [];
    if ($driver === 'single' && is_file($path)) {
        $candidates[] = $path;
    }
    if ($driver === 'daily') {
        $info = pathinfo($path);
        $dir = $info['dirname'] ?? '';
        $name = $info['filename'] ?? '';
        $ext = isset($info['extension']) ? '.'.$info['extension'] : '';
        $pattern = '/^'.preg_quote($name, '/').'-\d{4}-\d{2}-\d{2}(?:-\d{2})?'.preg_quote($ext, '/').'$/';
        if (is_dir($dir)) {
            foreach (scandir($dir) ?: [] as $entry) {
                if (is_string($entry) && preg_match($pattern, $entry) === 1 && is_file($dir.'/'.$entry)) {
                    $candidates[] = $dir.'/'.$entry;
                }
            }
        }
        if (is_file($path)) {
            $candidates[] = $path;
        }
    }
    foreach ($candidates as $candidate) {
        wident_log_add($channel, $driver, $candidate, $files, $seen);
    }
}

function wident_log_errorlog(string $channel, array &$files, array &$notes, array &$seen): void
{
    $path = ini_get('error_log');
    if (!is_string($path) || $path === '' || !is_file($path)) {
        $notes[] = 'errorlog writes through PHP error_log. No readable file is configured.';

        return;
    }
    wident_log_add($channel, 'errorlog', $path, $files, $seen);
}

function wident_log_add(string $channel, string $driver, string $path, array &$files, array &$seen): void
{
    $real = realpath($path);
    if ($real === false || isset($seen[$real]) || !is_readable($real)) {
        return;
    }
    $seen[$real] = true;
    $display = wident_error_path($real) ?? $real;
    $files[] = [
        'name' => basename($real),
        'path' => $display,
        'bytes' => (int) filesize($real),
        'driver' => $driver,
        'channel' => $channel,
        'real' => $real,
        'mtime' => (int) filemtime($real),
    ];
}

function wident_log_body(array $files, string $wanted): array
{
    $empty = ['text' => '', 'selected' => '', 'truncated' => false];
    if ($files === []) {
        return $empty;
    }
    $chosen = wident_log_wanted($files, $wanted);
    usort($chosen, static fn (array $a, array $b): int => ($a['mtime'] <=> $b['mtime']));
    $parts = [];
    $paths = [];
    $truncated = false;
    foreach ($chosen as $file) {
        $read = wident_log_read($file);
        $paths[] = $file['path'];
        $truncated = $truncated || $read['truncated'];
        $parts[] = '# wident-log '.$file['path']."\n".$read['text'];
    }

    return [
        'text' => implode("\n", $parts),
        'selected' => implode("\n", $paths),
        'truncated' => $truncated,
    ];
}

function wident_log_wanted(array $files, string $wanted): array
{
    $paths = array_values(array_filter(
        array_map('trim', explode("\n", $wanted)),
        static fn (string $path): bool => $path !== ''
    ));
    if ($paths === []) {
        return [$files[0]];
    }
    $chosen = [];
    foreach ($files as $file) {
        if (in_array($file['path'], $paths, true)) {
            $chosen[] = $file;
        }
    }

    return $chosen === [] ? [$files[0]] : $chosen;
}

function wident_log_read(array $file): array
{
    $real = file_real($file);
    if ($real === null) {
        return ['text' => '', 'truncated' => false];
    }
    $size = (int) filesize($real);
    $limit = 140000;
    $handle = fopen($real, 'rb');
    if ($handle === false) {
        return ['text' => '', 'truncated' => false];
    }
    $truncated = $size > $limit;
    if ($truncated) {
        fseek($handle, -$limit, SEEK_END);
        fgets($handle);
    }
    $text = stream_get_contents($handle);
    fclose($handle);

    return ['text' => is_string($text) ? $text : '', 'truncated' => $truncated];
}

function file_real(array $file): ?string
{
    $real = $file['real'] ?? null;

    return is_string($real) && is_file($real) ? $real : null;
}
