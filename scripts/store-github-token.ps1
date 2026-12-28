# Store a GitHub Personal Access Token in Windows Credential Manager for Git.
# Run this in your own PowerShell window; the token is read hidden and never printed.
$username = Read-Host "GitHub username"
$secure = Read-Host "GitHub token (hidden)" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $token = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  $payload = @(
    "protocol=https",
    "host=github.com",
    "username=$username",
    "password=$token",
    ""
  ) -join "`n"
  $payload | git credential-manager-core store
  if ($LASTEXITCODE -eq 0) {
    Write-Host "GitHub credential stored in Windows Credential Manager."
  } else {
    Write-Host "Failed to store GitHub credential." -ForegroundColor Red
  }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  Remove-Variable token, secure, payload -ErrorAction SilentlyContinue
}
