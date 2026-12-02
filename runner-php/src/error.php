function wident_error(Throwable $error): array
{
    $file = $error->getFile();
    $line = $error->getLine();
    $previous = $error->getPrevious();
    $cause = null;
    if ($previous instanceof Throwable && $previous->getMessage() !== $error->getMessage()) {
        $cause = ['class' => $previous::class, 'message' => $previous->getMessage()];
    }

    return [
        'message' => $error->getMessage(),
        'class' => $error::class,
        'file' => wident_error_path($file),
        'line' => $line > 0 ? $line : null,
        'snippet' => wident_error_snippet($file, $line),
        'frames' => wident_error_frames($error->getTrace()),
        'cause' => $cause,
    ];
}

function wident_error_snippet(?string $file, int $line): array
{
    if (!is_string($file) || $line < 1 || !is_file($file) || !is_readable($file)) {
        return [];
    }
    $rows = file($file);
    if (!is_array($rows)) {
        return [];
    }
    $from = max(1, $line - 2);
    $to = min(count($rows), $line + 2);
    $snippet = [];
    for ($number = $from; $number <= $to; $number++) {
        $text = rtrim((string) $rows[$number - 1], "\r\n");
        if (strlen($text) > 180) {
            $text = substr($text, 0, 180).'…';
        }
        $snippet[] = ['line' => $number, 'text' => $text, 'hit' => $number === $line];
    }

    return $snippet;
}

function wident_error_frames(array $trace): array
{
    $frames = [];
    $vendor = 0;
    $shown = 0;
    foreach ($trace as $frame) {
        $file = is_string($frame['file'] ?? null) ? $frame['file'] : '';
        $call = wident_error_call($frame);
        if ($file === '' || wident_error_hidden($file, $call)) {
            if ($file !== '' && str_contains($file, 'vendor')) {
                $vendor++;
            }
            continue;
        }
        if ($vendor > 0) {
            $frames[] = ['vendor' => $vendor];
            $vendor = 0;
        }
        if ($shown >= 8) {
            break;
        }
        $shown++;
        $frames[] = [
            'file' => wident_error_path($file),
            'line' => isset($frame['line']) ? (int) $frame['line'] : null,
            'call' => $call !== '' ? $call.'()' : null,
        ];
    }
    if ($vendor > 0) {
        $frames[] = ['vendor' => $vendor];
    }

    return $frames;
}

function wident_error_call(array $frame): string
{
    $function = is_string($frame['function'] ?? null) ? $frame['function'] : '';
    $class = is_string($frame['class'] ?? null) ? $frame['class'] : '';
    if ($class !== '') {
        return $class.($frame['type'] ?? '::').$function;
    }

    return $function;
}

function wident_error_hidden(string $file, string $call): bool
{
    if (str_contains($file, '/vendor/') || str_contains($file, '\\vendor\\')) {
        return true;
    }
    if (str_starts_with($call, 'wident_') || str_contains($call, '\\wident_')) {
        return true;
    }

    return str_contains($file, 'Standard input code');
}

function wident_error_path(?string $file): ?string
{
    if (!is_string($file) || $file === '') {
        return null;
    }
    if (str_contains($file, "eval()'d code")) {
        return "eval()'d code";
    }
    $cwd = getcwd();
    if (is_string($cwd) && $cwd !== '' && str_starts_with($file, $cwd.'/')) {
        return substr($file, strlen($cwd) + 1);
    }

    return $file;
}
