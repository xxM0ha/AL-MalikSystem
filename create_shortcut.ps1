# Create icon from logo and create shortcut
$src = "frontend\public\logo.jpg"
$dst = "$env:USERPROFILE\Desktop\logo.ico"

# Generate icon from logo
Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::FromFile($src)
$icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
$fs = [System.IO.File]::Open($dst, 'Create')
$icon.Save($fs)
$fs.Close()
$bmp.Dispose()
$icon.Dispose()

Write-Host "Icon created at: $dst"

# Create shortcut with temporary name first
$tempShortcutPath = "$env:USERPROFILE\Desktop\temp_shortcut.lnk"
$targetPath = "$env:USERPROFILE\Desktop\الملك.bat"

$ws = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut($tempShortcutPath)
$lnk.TargetPath = $targetPath
$lnk.WorkingDirectory = "$env:USERPROFILE\Desktop"
$lnk.IconLocation = $dst
$lnk.Save()

# Rename to Arabic name
$finalShortcutPath = "$env:USERPROFILE\Desktop\الملك.lnk"
Rename-Item -Path $tempShortcutPath -NewName $finalShortcutPath

Write-Host "Shortcut created: $finalShortcutPath"
Write-Host "Done! You can now double-click the shortcut to run the application."
