function wident_run_plain(string $code): string
{
    $code = trim($code);
    $startsWithStatement = preg_match('/^(if|for|foreach|while|switch|function|class|echo|print|return|\$|namespace|use)\b/', $code) === 1;
    $hasSemicolon = str_contains($code, ';');
    ob_start();
    try {
        if (!$startsWithStatement && !$hasSemicolon) {
            $value = eval('return '.$code.';');
        } else {
            $value = eval(str_ends_with(rtrim($code), ';') || str_ends_with(rtrim($code), '}') ? $code : $code.';');
        }
    } finally {
        $echoed = ob_get_clean();
    }
    if (is_string($echoed) && $echoed !== '') {
        return $echoed;
    }
    if ($value === null) {
        return '';
    }
    if (is_scalar($value)) {
        return var_export($value, true);
    }
    return wident_present($value);
}
