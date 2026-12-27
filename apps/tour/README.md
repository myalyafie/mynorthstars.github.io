# tour.northstars.my – static reference page

Standalone static page for staff reference, served by the Cloudflare Pages
project **`northstars-tour`** at https://tour.northstars.my.

It is separate from the main `northstars-my` Pages project so it can be
updated independently of the Next.js site.

## Deploy

```powershell
$cred = ("protocol=https`nhost=api.cloudflare.com`n`n" | git credential-manager-core get) -split "`n"
$env:CLOUDFLARE_EMAIL   = ($cred | Where-Object { $_ -like 'username=*' }) -replace '^username=', ''
$env:CLOUDFLARE_API_KEY = ($cred | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''

& "$env:APPDATA\npm\wrangler.cmd" pages deploy apps/tour --project-name=northstars-tour --branch=main
```

`index.html` is the page; `_headers` adds basic security headers.
