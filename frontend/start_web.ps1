$fw = 'c:\Users\HP\Documents\Projects\Strip_Chatbot_AI\Generative_AIAgent\frontend'
Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev' -WorkingDirectory $fw -RedirectStandardOutput (Join-Path $fw 'npm_log.txt') -RedirectStandardError (Join-Path $fw 'npm_err.txt')
Write-Output "Frontend dev server started on http://localhost:5173"
