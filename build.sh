#!/bin/bash
set -e
cd "$(dirname "$0")"
{ cat src/head.html; echo '<script>'; cat dsp.js; echo "</script>"; echo "<script>"; cat src/lessons.js; echo "</script>"; echo "<script>"; cat src/ui.js; echo '</script>'; echo '</body>'; echo '</html>'; } > app/index.html
node --check src/ui.js && wc -c app/index.html
