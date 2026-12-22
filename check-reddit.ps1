$js=Get-Content extension/filter.js -Raw
$js.Replace("location.hostname","'www.reddit.com'").Replace("location.pathname","'/r/test/comments/abc/thread/'") | Set-Content filter-test.js -Encoding utf8
$url=([uri](Resolve-Path reddit-test.html).Path).AbsoluteUri
& "C:/Program Files/Google/Chrome/Application/chrome.exe" --headless --disable-gpu --no-first-run "--user-data-dir=$env:TEMP\sd-test-74261" --virtual-time-budget=3000 --dump-dom $url 2>&1 | Select-String 'output>|ERROR' | Select-Object -First 5

