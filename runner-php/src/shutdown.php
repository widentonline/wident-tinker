function wident_register_shutdown(): void
{
    if (!empty($GLOBALS['wident_shutdown'])) {
        return;
    }
    $GLOBALS['wident_shutdown'] = true;
    $GLOBALS['wident_done'] = false;
    $GLOBALS['wident_dump'] = '';
    $GLOBALS['wident_queries'] = [];
    register_shutdown_function('wident_shutdown');
}

function wident_shutdown(): void
{
    if (!empty($GLOBALS['wident_done'])) {
        return;
    }
    $parts = [];
    while (ob_get_level() > 0) {
        $parts[] = ob_get_clean();
    }
    $buffered = implode('', array_reverse(array_map(
        static fn ($part) => is_string($part) ? $part : '',
        $parts
    )));
    $dump = is_string($GLOBALS['wident_dump'] ?? null) ? $GLOBALS['wident_dump'] : '';
    $output = rtrim($dump.$buffered);
    $last = error_get_last();
    $fatal = is_array($last) && in_array($last['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true);
    $project = is_array($GLOBALS['wident_project'] ?? null) ? $GLOBALS['wident_project'] : [
        'kind' => 'plain',
        'path' => getcwd() ?: '',
        'laravel_version' => null,
        'laravel_constraint' => null,
        'app_name' => null,
        'environment' => null,
    ];
    $queries = is_array($GLOBALS['wident_queries'] ?? null) ? $GLOBALS['wident_queries'] : [];
    $started = is_float($GLOBALS['wident_started'] ?? null) ? $GLOBALS['wident_started'] : microtime(true);
    $error = null;
    if ($fatal) {
        $file = isset($last['file']) ? (string) $last['file'] : null;
        $line = isset($last['line']) ? (int) $last['line'] : 0;
        $error = [
            'message' => (string) ($last['message'] ?? 'fatal error'),
            'class' => 'Error',
            'file' => wident_error_path($file),
            'line' => $line > 0 ? $line : null,
            'snippet' => wident_error_snippet($file, $line),
            'frames' => [],
            'cause' => null,
        ];
    }
    $format = str_contains($output, 'sf-dump') ? 'html' : 'text';
    $result = wident_result(!$fatal, $output, $project, $queries, $error, wident_elapsed($started), $format);
    $encoded = json_encode($result, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if (is_string($encoded)) {
        echo $encoded;
    }
}

function wident_capture_dumps(): void
{
    if (!class_exists(Symfony\Component\VarDumper\VarDumper::class)) {
        return;
    }
    Symfony\Component\VarDumper\VarDumper::setHandler(static function ($value): void {
        $GLOBALS['wident_dump'] .= wident_present($value);
    });
}
