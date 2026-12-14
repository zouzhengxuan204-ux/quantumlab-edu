$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$cli = Join-Path $PSScriptRoot 'node_modules\.bin\supabase.cmd'
$info = & $cli status -o json | ConvertFrom-Json
if ($info.API_URL -ne 'http://127.0.0.1:56321') {throw 'Start quantumlab-pro first'}
$env:VITE_SUPABASE_URL=$info.API_URL
$env:VITE_SUPABASE_PUBLISHABLE_KEY=$info.ANON_KEY
if (!$env:VITE_SUPABASE_PUBLISHABLE_KEY){$env:VITE_SUPABASE_PUBLISHABLE_KEY=$info.PUBLISHABLE_KEY}
if (!$env:VITE_SUPABASE_PUBLISHABLE_KEY){throw 'Missing public key'}

