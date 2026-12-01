You are on the same Windows PC as the Task 10 test. The project is in `%USERPROFILE%\Documents\Video corsi à\videocorsi`.

The «fedeltà del corso» test was stopping with `ERR_UNSUPPORTED_ESM_URL_SCHEME`. That was a bug in the project's test, not in the engine, and it has been fixed. Update only the project's tests and rerun them. This is a **check**:
- do not change any code;
- do not commit or push;
- work in PowerShell as the normal user.

```
$base = Join-Path $env:USERPROFILE 'Documents\Video corsi à'
$zip = Join-Path $base 'videocorsi-per-windows-bis.zip'
Invoke-WebRequest 'https://github.com/r-liciotti/os-engine/releases/download/prova-windows-videocorsi/videocorsi-per-windows.zip' -OutFile $zip
(Get-FileHash $zip -Algorithm SHA256).Hash   # expected: E5AD5C1E3586FEFAF1E4D1D71C45FF7C81CFA24A1D980014E1150B502BCCFFD4
$tmp = Join-Path $env:TEMP 'videocorsi-bis'
Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
Expand-Archive -Path $zip -DestinationPath $tmp -Force
Copy-Item -Recurse -Force (Join-Path $tmp 'videocorsi\test-motore\*') (Join-Path $base 'videocorsi\test-motore\')
Set-Location (Join-Path $base 'videocorsi')
npm run test:motore *> test-motore-bis.txt
Get-Content test-motore-bis.txt
```

What to expect:
- «fedeltà del corso» renders 44 frames (a few tens of seconds), then prints a line `SSIM elite-aziende: minimo … medio …; peggiori: …`.
- It may still fail afterwards with an error saying the `elite` threshold for `win32-x64` was never measured. That is expected: this is the first measurement.
- The «anteprima: Ctrl+C …» test is skipped.
- Every other test must pass, and the warning `DEP0190` should no longer appear.

Append a section «Seconda esecuzione dei test» to `risultati-windows-task10.md` with:
- the final summary (`ℹ tests / pass / fail / skipped`);
- the **SSIM line copied exactly**;
- the full error block of every test marked ✖;
- whether `DEP0190` appears.

Then tell me where the file is. Include no images or text taken from the course.
