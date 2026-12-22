#!/bin/bash
# يشغّل كل الاختبارات: الخادم على الكود الأصلي وعلى نسخة النشر (بعد التحويل البنائي للقياس)، ثم اختبارات المتصفح.
# الاستخدام: bash tests/run.sh   (يحتاج Node و Playwright)
set -u
R=$(cd "$(dirname "$0")/.." && pwd); B=$R/tests/.build; mkdir -p $B
T0=$(date +%s); fail=0; n=0
cp $R/apps-script/Code.gs $B/deploy.gs
( cd $R && NODE_PATH=/opt/node-tools/node_modules node .github/scripts/instrument-functions.js $B/deploy.gs >/dev/null && PERF_REPORT_SECRET=test-only node .github/scripts/inject-perf-secret.js $B/deploy.gs >/dev/null ) || { echo "❌ بناء نسخة النشر فشل"; exit 1; }
cp $B/deploy.gs $B/deploy.js && node --check $B/deploy.js || { echo "❌ نسخة النشر فيها خطأ صياغة"; exit 1; }
run() { n=$((n+1)); local out; out=$(timeout 900 "$@" 2>&1); local rc=$?; local last=$(echo "$out" | tail -n 1); if [ $rc -ne 0 ]; then fail=$((fail+1)); echo "$out" | grep -E "^❌|FAIL|Error" | head -8; echo "❌ $*"; else echo "$last"; fi; }
for t in $R/tests/server/*.test.js; do
  run env CODE_GS=$R/apps-script/Code.gs node $t
  run env CODE_GS=$B/deploy.gs node $t
done
for t in $R/tests/ui/*.ui.js; do run node $t; done
echo "—— أطقم: $n، فشل: $fail، الزمن: $(( $(date +%s) - T0 )) ث"
[ $fail -eq 0 ]
