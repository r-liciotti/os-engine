You are on the same Windows PC as the Task 10 test. The project is in `%USERPROFILE%\Documents\Video corsi à\videocorsi`.

os-engine v0.1.2 now includes the Windows `elite` threshold, measured in the previous run. Update the project's dependencies and tests, then rerun the tests. This is a **check**: do not change any code, do not commit any project file, and work in PowerShell as the normal user.

```
$base = Join-Path $env:USERPROFILE 'Documents\Video corsi à'
$zip = Join-Path $base 'videocorsi-per-windows-ter.zip'
Invoke-WebRequest 'https://github.com/r-liciotti/os-engine/releases/download/prova-windows-videocorsi/videocorsi-per-windows.zip' -OutFile $zip
(Get-FileHash $zip -Algorithm SHA256).Hash   # expected: 6A721E14F3CC92175BBBE5F0B30EA2CFF78F8B6544008088DFBE28FE9C07894B
$tmp = Join-Path $env:TEMP 'videocorsi-ter'
Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
Expand-Archive -Path $zip -DestinationPath $tmp -Force
$v = Join-Path $base 'videocorsi'
Copy-Item -Force (Join-Path $tmp 'videocorsi\package.json'), (Join-Path $tmp 'videocorsi\package-lock.json') $v
Copy-Item -Recurse -Force (Join-Path $tmp 'videocorsi\test-motore\*') (Join-Path $v 'test-motore\')
Set-Location $v
npm ci
(Get-Content node_modules\os-engine\package.json | ConvertFrom-Json).version   # expected: 0.1.2
npm run test:motore *> test-motore-ter.txt
Get-Content test-motore-ter.txt
```

Expected:
- 5 tests pass, including «fedeltà del corso» with an SSIM minimum near 0.9938, above the 0.98878 threshold;
- 1 test skipped: «anteprima: Ctrl+C …».

Add a section «Terza esecuzione dei test (os-engine 0.1.2)» to `piani/risultati-windows-task10.md` in the os-engine repository (the one you used for the previous results), with:
- the final summary;
- the SSIM line;
- any ✖ test with its error.

Commit and push only that file, as before.
