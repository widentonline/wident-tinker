function wident_elapsed(float $started): int
{
    return (int) round((microtime(true) - $started) * 1000);
}

function wident_fail(string $message, array $project): array
{
    return [
        'ok' => false,
        'output' => '',
        'format' => 'text',
        'duration_ms' => 0,
        'php' => wident_php_info(),
        'project' => $project,
        'queries' => [],
        'error' => ['message' => $message, 'class' => 'RuntimeException', 'file' => null, 'line' => null],
        'notice' => wident_owner_notice($project),
    ];
}

function wident_result(bool $ok, string $output, array $project, array $queries, ?array $error, int $duration, string $format = 'text'): array
{
    return [
        'ok' => $ok,
        'output' => $output,
        'format' => $format,
        'duration_ms' => $duration,
        'php' => wident_php_info(),
        'project' => $project,
        'queries' => $queries,
        'error' => $error,
        'notice' => wident_owner_notice($project),
    ];
}

function wident_dispatch(array $payload): array
{
    $cwd = $payload['cwd'] ?? getcwd();
    if (is_string($cwd)) {
        $cwd = rtrim($cwd, '/');
    }
    if (!is_string($cwd) || $cwd === '' || !is_dir($cwd)) {
        return wident_fail('directory not found: '.(is_string($cwd) ? $cwd : ''), [
            'kind' => 'plain',
            'path' => is_string($cwd) ? $cwd : '',
            'laravel_version' => null,
            'laravel_constraint' => null,
            'app_name' => null,
            'environment' => null,
        ]);
    }
    chdir($cwd);
    $project = wident_detect($cwd);
    $GLOBALS['wident_project'] = $project;
    $GLOBALS['wident_started'] = microtime(true);
    if (($payload['action'] ?? 'run') === 'probe') {
        return wident_result(true, '', $project, [], null, 0);
    }
    if (($payload['action'] ?? 'run') === 'logs') {
        $target = $payload['target'] ?? '';

        return wident_logs($cwd, $project, is_string($target) ? $target : '');
    }
    $code = $payload['code'] ?? '';
    if (!is_string($code) || trim($code) === '') {
        return wident_fail('code is empty', $project);
    }
    $started = microtime(true);
    try {
        $ran = $project['kind'] === 'laravel'
            ? wident_run_laravel($cwd, $code)
            : ['output' => wident_run_plain($code), 'queries' => []];
        $project = wident_confirm_project($project);
        $format = is_string($ran['format'] ?? null) ? $ran['format'] : 'text';
        if ($format === 'text' && str_contains($ran['output'], 'sf-dump')) {
            $format = 'html';
        }
        return wident_result(true, $ran['output'], $project, $ran['queries'], null, wident_elapsed($started), $format);
    } catch (Throwable $error) {
        return wident_result(false, '', $project, [], wident_error($error), wident_elapsed($started));
    }
}
