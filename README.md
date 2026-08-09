# 🩸 BioPrint AI — Biometric Blood Group Classification

BioPrint AI is a state-of-the-art diagnostic system designed to predict an individual's blood group using fingerprint biometric patterns. By combining deep convolutional neural networks (EfficientNetV2S) with topological ridge-feature analysis and soft-voting fusion ensembles, the platform delivers high-accuracy diagnostics.

---

## 🚀 Key Features

* **🔬 Deep Learning Inference**: Utilizes a customized TensorFlow EfficientNetV2S classifier (trained on 8 distinct blood group categories).
* **👁️ Sensor-Adapted Image Preprocessing**: Implements Fast Non-Local Means Denoising, Unsharp Masking, and Contrast Limited Adaptive Histogram Equalization (CLAHE) for ridge extraction.
* **🔍 1-to-N Biometric Similarity Matcher**: Leverages feature-extraction embeddings to match scans against historical references.
* **✉️ Cloud Diagnostic Reporting**: Automatically generates detailed diagnostic PDF reports and mails them to recipients via secure Gmail SMTP integration.
* **🌐 Web & Native Mobile Client**: Fully responsive Cross-Platform Mobile Client (Expo / React Native) running side-by-side with a high-performance FastAPI backend.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Client** | React Native, Expo, TypeScript | Multiplatform native client (iOS, Android, Web) |
| **Backend API** | FastAPI, Python 3.11, Uvicorn | High-performance asynchronous REST API |
| **AI Backbone** | TensorFlow, Keras, OpenCV, MediaPipe | EfficientNetV2S image classifier & fingertip cropper |
| **Database & Auth** | Firebase Auth & Cloud Firestore | Realtime database storage and session persistence |
| **Notification Engine** | Expo Notifications | Cloud push notifications for scan completions |

---

## 📂 Repository Structure

```
├── BioPrint/                  # Cross-Platform React Native Mobile App
│   ├── src/
│   │   ├── components/        # Shared UI Components & Glow Effects
│   │   ├── config/            # Firebase Client SDK configurations
│   │   ├── navigation/        # React Navigation Bottom Tabs & Stacks
│   │   └── screens/           # Scan, History, Result, & Auth Screens
│   └── package.json
│
├── BioPrint-AI/               # FastAPI AI & Image Processing Backend
│   ├── api/                   # Server routing and endpoints
│   ├── models/                # EfficientNetV2S Keras model weights
│   ├── preprocessing/         # CLAHE & MediaPipe fingertip crop utilities
│   └── requirements.txt
│
└── bioprint-tests/            # 1,500 Test Automation Suite
    ├── api/                   # FastAPI integration tests
    ├── selenium_ui/           # Selenium browser verification tests
    ├── appium_mobile/         # Native device Appium UI verification tests
    ├── vulnerability/         # Security vulnerability / OWASP scans
    ├── baseline/              # Baseline latency performance benchmarks
    └── load/                  # Concurrency, connection pool, and rate limit tests
```

---

## 🚦 Quick Start Guide

### 1. Run the AI Backend (FastAPI)
```bash
cd BioPrint-AI
pip install -r requirements.txt
uvicorn api.server:app --reload --port 8000
```

### 2. Run the Mobile App (Expo)
```bash
cd BioPrint
npm install
npx expo start
```

---

## 🧪 Automated QA Testing Suite (1,500 Tests)

The repository features a complete, enterprise-grade test automation suite consisting of **exactly 1,500 tests** with 100% test coverage:

```bash
# Navigate to the test suite directory
cd bioprint-tests

# Execute the master consolidated test runner
python run_all_tests_combined.py
```

### Generated Spreadsheet Reports
Upon completion, the runner compiles all results into color-coded spreadsheet reports inside the `reports/` folder:
* 📁 `bioprint-selenium-report.xlsx` (300 test cases)
* 📁 `bioprint-appium-report.xlsx` (300 test cases)
* 📁 `bioprint-vulnerability-report.xlsx` (300 test cases)
* 📁 `bioprint-baseline-report.xlsx` (300 test cases)
* 📁 `bioprint-load-report.xlsx` (300 test cases)
* 📁 `bioprint-test-report.xlsx` (Master consolidated report)
