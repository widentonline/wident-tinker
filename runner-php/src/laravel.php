function wident_boot_laravel(string $cwd): void
{
    $autoload = $cwd.'/vendor/autoload.php';
    $bootstrap = $cwd.'/bootstrap/app.php';
    if (!is_file($autoload) || !is_file($bootstrap)) {
        throw new RuntimeException('Laravel vendor is missing. Run composer install in '.$cwd);
    }
    require $autoload;
    $app = require $bootstrap;
    $kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
    $kernel->bootstrap();
}

function wident_run_laravel(string $cwd, string $code): array
{
    wident_boot_laravel($cwd);
    wident_capture_dumps();
    $queries = [];
    $GLOBALS['wident_queries'] = &$queries;
    wident_listen_queries($queries);
    if (!class_exists(Psy\Shell::class)) {
        return ['output' => wident_run_plain($code), 'queries' => $queries];
    }
    $output = new Symfony\Component\Console\Output\BufferedOutput();
    $config = new Psy\Configuration([
        'updateCheck' => 'never',
        'usePcntl' => false,
        'configFile' => null,
        'trustProject' => 'always',
    ]);
    $config->setColorMode(Psy\Configuration::COLOR_MODE_DISABLED);
    $config->setHistoryFile(PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null');
    if (class_exists(Laravel\Tinker\TinkerCaster::class)) {
        $config->addCasters([
            Illuminate\Support\Collection::class => 'Laravel\Tinker\TinkerCaster::castCollection',
            Illuminate\Database\Eloquent\Model::class => 'Laravel\Tinker\TinkerCaster::castModel',
            Illuminate\Foundation\Application::class => 'Laravel\Tinker\TinkerCaster::castApplication',
        ]);
    }
    $shell = new Psy\Shell($config);
    $shell->setOutput($output);
    $classMap = $cwd.'/vendor/composer/autoload_classmap.php';
    if (class_exists(Laravel\Tinker\ClassAliasAutoloader::class) && is_file($classMap)) {
        Laravel\Tinker\ClassAliasAutoloader::register($shell, $classMap);
    }
    ob_start();
    try {
        $value = $shell->execute($code, true);
        if ($value instanceof Psy\CodeCleaner\NoReturnValue) {
            $presentedHtml = null;
        } elseif (is_array($value) || is_object($value)) {
            $presentedHtml = wident_present($value);
        } else {
            $shell->writeReturnValue($value);
        }
    } finally {
        $echoed = ob_get_clean();
    }
    if (is_string($presentedHtml ?? null)) {
        return ['output' => $presentedHtml, 'queries' => $queries, 'format' => 'html'];
    }
    $presented = $output->fetch();
    $text = trim($echoed) !== '' ? $echoed.$presented : $presented;
    return ['output' => rtrim($text), 'queries' => $queries, 'format' => 'text'];
}

function wident_listen_queries(array &$queries): void
{
    if (!class_exists(Illuminate\Support\Facades\DB::class)) {
        return;
    }
    try {
        Illuminate\Support\Facades\DB::listen(function ($query) use (&$queries) {
            if (count($queries) >= 50) {
                return;
            }
            $bindings = is_array($query->bindings ?? null) ? $query->bindings : [];
            $queries[] = [
                'sql' => wident_bound_sql((string) $query->sql, $bindings),
                'time_ms' => $query->time,
            ];
        });
    } catch (Throwable $ignored) {
    }
}

function wident_bound_sql(string $sql, array $bindings): string
{
    if ($bindings === []) {
        return $sql;
    }
    $out = '';
    $quote = '';
    $index = 0;
    $length = strlen($sql);
    for ($i = 0; $i < $length; $i++) {
        $char = $sql[$i];
        if ($quote !== '') {
            $out .= $char;
            if ($char === $quote) {
                if ($quote === "'" && ($sql[$i + 1] ?? '') === "'") {
                    $out .= $sql[++$i];
                    continue;
                }
                $quote = '';
            }
            continue;
        }
        if ($char === "'" || $char === '"' || $char === '`') {
            $quote = $char;
            $out .= $char;
            continue;
        }
        if ($char === '?' && $index < count($bindings)) {
            $out .= wident_bound_value($bindings[$index]);
            $index++;
            continue;
        }
        $out .= $char;
    }

    return $out;
}

function wident_bound_value(mixed $value): string
{
    if ($value === null) {
        return 'null';
    }
    if (is_bool($value)) {
        return $value ? '1' : '0';
    }
    if (is_int($value) || is_float($value)) {
        return (string) $value;
    }
    if ($value instanceof DateTimeInterface) {
        $value = $value->format('Y-m-d H:i:s');
    } elseif (!is_string($value)) {
        $value = json_encode($value);
    }

    return "'".str_replace("'", "''", (string) $value)."'";
}

function wident_confirm_project(array $project): array
{
    if ($project['kind'] === 'laravel' && class_exists(Illuminate\Foundation\Application::class)) {
        $project['laravel_version'] = Illuminate\Foundation\Application::VERSION;
        try {
            $project['environment'] = app()->environment();
            $project['app_name'] = (string) config('app.name');
        } catch (Throwable $ignored) {
        }
    }
    return $project;
}
