---
title: BioPrint AI Backend
emoji: 🩸
colorFrom: red
colorTo: pink
sdk: docker
app_port: 7860
pinned: false
---

# BioPrint AI Backend Service

FastAPI-based image classification and processing backend for fingerprint blood group prediction.

## Local Development
```bash
pip install -r requirements.txt
uvicorn api.server:app --reload --port 8000
```
