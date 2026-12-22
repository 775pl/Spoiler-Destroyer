$url=([uri](Resolve-Path popup-test.html).Path).AbsoluteUri
& "C:/Program Files/Google/Chrome/Application/chrome.exe" --headless --disable-gpu --no-first-run "--user-data-dir=$env:TEMP\sd-test-74261" --virtual-time-budget=3000 --dump-dom $url 2>&1 | Select-String 'output>|ERROR' | Select-Object -First 5

