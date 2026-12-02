function wident_present(mixed $value): string
{
    if (!class_exists(Symfony\Component\VarDumper\Cloner\VarCloner::class)) {
        return wident_present_plain($value);
    }
    $cloner = new Symfony\Component\VarDumper\Cloner\VarCloner();
    $cloner->setMaxItems(2000);
    $cloner->setMaxString(160);
    if (class_exists(Laravel\Tinker\TinkerCaster::class)) {
        $cloner->addCasters([
            Illuminate\Support\Collection::class => 'Laravel\Tinker\TinkerCaster::castCollection',
            Illuminate\Database\Eloquent\Model::class => 'Laravel\Tinker\TinkerCaster::castModel',
            Illuminate\Foundation\Application::class => 'Laravel\Tinker\TinkerCaster::castApplication',
        ]);
    }
    $data = $cloner->cloneVar($value)->withMaxItemsPerDepth(20);
    $dumper = new Symfony\Component\VarDumper\Dumper\HtmlDumper();
    $dumper->setDisplayOptions(['maxDepth' => 2, 'maxStringLength' => 160]);
    $dumper->setDumpHeader('');
    $dumper->setDumpBoundaries('<pre class="sf-dump">', '</pre>');
    $html = $dumper->dump($data, true);
    if (!is_string($html) || $html === '') {
        return wident_present_plain($value);
    }
    return preg_replace('#<script\b[^>]*>.*?</script>#is', '', $html) ?? $html;
}

function wident_present_plain(mixed $value): string
{
    if (!is_array($value)) {
        return print_r($value, true);
    }
    $shown = array_slice($value, 0, 20, true);
    $text = print_r($shown, true);
    $hidden = count($value) - count($shown);
    if ($hidden > 0) {
        $text .= "\n… ".$hidden." more";
    }
    return $text;
}
