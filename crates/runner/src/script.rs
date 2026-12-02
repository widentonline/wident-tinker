use base64::{engine::general_purpose::STANDARD, Engine};

use crate::protocol::Payload;

const DETECT: &str = include_str!("../../../runner-php/src/detect.php");
const PLAIN: &str = include_str!("../../../runner-php/src/plain.php");
const LARAVEL: &str = include_str!("../../../runner-php/src/laravel.php");
const ERROR_REPORT: &str = include_str!("../../../runner-php/src/error.php");
const LOGS: &str = include_str!("../../../runner-php/src/logs.php");
const DISPATCH: &str = include_str!("../../../runner-php/src/dispatch.php");
const SHUTDOWN: &str = include_str!("../../../runner-php/src/shutdown.php");
const PRESENT: &str = include_str!("../../../runner-php/src/present.php");

pub fn render(payload: &Payload) -> String {
    let encoded = STANDARD.encode(serde_json::to_vec(payload).expect("payload serializes"));
    let mut script = String::new();
    script.push_str("<?php\ndeclare(strict_types=1);\n");
    script.push_str("ini_set('memory_limit', '512M');\nset_time_limit(0);\n");
    script.push_str("$payload = json_decode(base64_decode('");
    script.push_str(&encoded);
    script.push_str("'), true);\n");
    script.push_str("if (!is_array($payload)) {\n");
    script.push_str("    fwrite(STDERR, \"wident: bad payload\\n\");\n    exit(2);\n}\n");
    script.push_str("ob_start();\n");
    for source in [DETECT, PLAIN, LARAVEL, ERROR_REPORT, LOGS, DISPATCH, SHUTDOWN, PRESENT] {
        script.push_str(source);
        script.push('\n');
    }
    script.push_str("wident_register_shutdown();\n");
    script.push_str("$result = wident_dispatch($payload);\n");
    script.push_str("$buffer = ob_get_clean();\n");
    script.push_str("if (is_string($buffer) && trim($buffer) !== '') {\n");
    script.push_str("    $result['notice'] = trim(($result['notice'] ?? '').\"\\n\".$buffer);\n");
    script.push_str("}\n");
    script.push_str("$encoded = json_encode($result, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);\n");
    script.push_str("$GLOBALS['wident_done'] = true;\n");
    script.push_str("if ($encoded === false) {\n");
    script.push_str("    fwrite(STDERR, \"wident: result was not valid json\\n\");\n    exit(3);\n}\n");
    script.push_str("echo $encoded;\n");
    script
}
