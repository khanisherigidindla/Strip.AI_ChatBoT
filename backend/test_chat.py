import json
import urllib.request

req = urllib.request.Request(
    "http://127.0.0.1:8000/api/chat",
    data=json.dumps({"message": "Say hi in five words"}).encode(),
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req, timeout=60) as r:
    print(json.loads(r.read())["reply"])
