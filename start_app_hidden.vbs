Option Explicit
Dim fso, shell, scriptPath, rootDir, backendDir, frontendDir, nodeCmd, pyExe, cmd

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

scriptPath = WScript.ScriptFullName
rootDir = fso.GetParentFolderName(scriptPath)
backendDir = fso.BuildPath(rootDir, "backend")
frontendDir = fso.BuildPath(rootDir, "frontend")

' Python from venv
pyExe = fso.BuildPath(backendDir, "venv\Scripts\python.exe")

' npm.cmd absolute path fallback
If fso.FileExists("C:\\Program Files\\nodejs\\npm.cmd") Then
  nodeCmd = "C:\\Program Files\\nodejs\\npm.cmd"
Else
  nodeCmd = "npm.cmd"
End If

' Start Backend (hidden)
cmd = "cmd /c """ & pyExe & "" manage.py runserver"""
shell.CurrentDirectory = backendDir
shell.Run cmd, 0, False

' Start Frontend (hidden)
shell.CurrentDirectory = frontendDir
cmd = "cmd /c """ & nodeCmd & "" start"""
shell.Run cmd, 0, False

' Optional: brief notification (commented out)
' shell.Popup "Started backend and frontend in background.", 2, "PoultrySlaughterhouse", 64


