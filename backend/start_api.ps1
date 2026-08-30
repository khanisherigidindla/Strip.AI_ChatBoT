$root = 'c:\Users\HP\Documents\Projects\Strip_Chatbot_AI\Generative_AIAgent\backend'
Start-Process -FilePath (Join-Path $root '.venv\Scripts\python.exe') -ArgumentList '-m','uvicorn','api:app','--port','8000' -WorkingDirectory $root -RedirectStandardOutput (Join-Path $root 'api_log.txt') -RedirectStandardError (Join-Path $root 'api_err.txt')
Write-Output "API started on http://127.0.0.1:8000"
