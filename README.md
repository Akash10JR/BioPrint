# 🩸 BioPrint AI — Biometric Blood Group Prediction & Blood Donor Management System

**BioPrint AI** is a full-stack healthcare platform that combines **non-invasive fingerprint-based blood group prediction** with a complete, role-based **Blood Donor Management System (BDMS)** across Web and Native Mobile (iOS/Android).

> ⚠️ **Clinical Safety Rule:** AI fingerprint blood group predictions are strictly experimental and tagged **`Unverified — Lab confirmation required`**. A separate **Confirmed Blood Group** field (verified via laboratory serological testing) is mandatory for all donations, cold-storage inventory units, and hospital transfusion allocations.

---

## 🚀 Key Features

### 🔬 1. AI Biometric Fingerprint Prediction (`BioPrint-AI`)
* **Deep Learning Classifier**: TensorFlow / Keras **EfficientNetV2S** model predicting 8 ABO/Rh blood groups (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) with confidence scores and threshold bands (`HIGH`, `MEDIUM`, `LOW`).
* **Image Preprocessing & Ridge Analysis**: Sensor-adapted CLAHE contrast enhancement, denoising, MediaPipe fingertip cropping, and topological pattern/minutiae extraction.
* **Donor Profile Linking**: Link prediction results (`predictedBloodGroup`, confidence score, timestamp, model version) directly to a donor profile (`donorId`) without overwriting lab-confirmed records.

### 🏥 2. Role-Based Blood Donor Management System (BDMS)
* **4 Dedicated Role Workspaces** (resolved via Firebase Auth + Firestore `/users/{uid}` & email rules):
  * **Administrator**: Full telemetry dashboard, donor management, inventory, requisitions, emergency SOS, donor matching, CSV audit reports, notifications, and settings.
  * **Blood Bank Staff**: Donor onboarding, phlebotomy intake, eligibility verification, inventory stocking, request approval, and ABO/Rh unit allocation.
  * **Donor**: Personal profile, AI screening prediction, eligibility status, nearest-hospital appointment booking, donation history, and SOS alerts.
  * **Hospital / Requester**: Create standard and emergency blood requests, track request status (`pending`, `approved`, `rejected`, `fulfilled`), and inspect live blood availability.
* **Clinical Eligibility & 90-Day Cooldown Guard**: Automatically validates age ($\ge 18$), weight ($\ge 50\text{ kg}$), hemoglobin ($\ge 12.5\text{ g/dL}$), and medical deferrals, and blocks duplicate donations before the 90-day recovery window expires.
* **Cold-Storage Blood Inventory**: Unit-level tracking (Unit ID, confirmed blood group, component type, volume, collection/expiry dates, storage location, lifecycle status: `available`, `reserved`, `issued`, `expired`, `discarded`) with low-stock and expiring-soon alerts.
* **Emergency SOS & Donor Matching**: High-priority emergency requisitions trigger compatible donor matching (by ABO/Rh compatibility matrix and city, without exposing raw biometrics or sensitive medical records) and automatically deduct allocated units upon fulfillment.

### 📍 3. Geospatial Booking, Multi-Channel Alerts & Reporting
* **Nearest-Hospital Appointments**: Uses device GPS (`expo-location`) and OpenStreetMap/Overpass discovery (with regional fallback) to rank nearby hospitals/blood banks by distance for time-slotted donation booking.
* **Multi-Channel Dispatch**: Sends BioPrint-branded registration receipts, donor cards, appointment confirmations, and emergency SOS alerts via **In-App Notifications**, **Email (SMTP)**, **SMS (Fast2SMS / Twilio)**, and **WhatsApp**.
* **A4 Clinical PDFs & CSV Exports**: Generates formatted A4 PDF screening/requisition reports and exports filtered CSV datasets for donations, inventory, blood requests, and donor registrations.

### 📱 4. Unified Web & Mobile Experience
* **Web Portal**: Responsive animated landing page, Sign-In / Create Account modals, collapsible left sidebar, and top clinical navbar.
* **Mobile App (Expo SDK 54)**: Matching responsive mobile landing page, role-based slide-over drawer, horizontally scrollable clinical tables, and an **auto-hiding floating bottom bar** (`Dashboard`, `Inventory`/`Donate`, `Requests`, `Alerts`, `Settings`) that hides on scroll down and idle inactivity.

---

## 🛠️ Technology Stack

| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **Mobile & Web Client** | React Native, Expo (SDK 54), TypeScript | Cross-platform iOS, Android, and Web UI |
| **Backend API** | Python 3.11, FastAPI, Uvicorn | Biometric inference, PDF/SMTP, SMS & WhatsApp dispatch |
| **AI & Computer Vision** | TensorFlow, Keras, OpenCV, MediaPipe | EfficientNetV2S classification & ridge preprocessing |
| **Auth & Cloud Database** | Firebase Auth, Cloud Firestore, AsyncStorage | Role-based auth, cloud sync, and offline local cache |
| **Geolocation & Printing** | `expo-location`, `expo-print`, `expo-sharing` | Nearest hospital discovery & A4 clinical PDF export |

---

## 📂 Repository Structure

```text
├── BioPrint/                        # Cross-Platform Expo / React Native App (Web + Mobile)
│   ├── src/
│   │   ├── components/
│   │   │   ├── AmbientBackground.tsx
│   │   │   └── donor/               # DonorAppShell, DonorUIComponents, & 12 BDMS Views
│   │   ├── config/                  # Firebase client SDK setup
│   │   ├── context/                 # AuthContext, ThemeContext, NotificationContext
│   │   ├── navigation/              # AppNavigator, BottomTabs (mobile), BottomTabs.web
│   │   ├── screens/                 # Auth/Landing, BDMSScreen, Scanner, Result, Settings, History
│   │   ├── services/                # donorService, alertDispatchService, hospitalLocationService, pdfService
│   │   └── utils/                   # tabBarEvents (auto-hide scroll & idle behavior)
│   ├── README.md                    # Frontend & BDMS setup notes
│   └── package.json
│
├── BioPrint-AI/                     # FastAPI AI Inference & Alert Backend
│   ├── api/server.py                # Prediction, health, email, SMS, & WhatsApp endpoints
│   ├── preprocessing/               # CLAHE & MediaPipe fingertip crop utilities
│   ├── pipeline/                    # Data loader, analyzer, and matcher
│   ├── models/                      # Local trained .keras/.h5 model weights (gitignored)
│   ├── Dockerfile                   # Container config for Hugging Face Spaces / cloud deploy
│   └── requirements.txt
│
├── bioprint-tests/                  # Automated QA & Load Test Suite (1,500 Tests)
│   ├── api/                         # FastAPI integration tests
│   ├── selenium_ui/                 # Selenium browser verification tests
│   ├── appium_mobile/               # Mobile UI verification tests
│   ├── vulnerability/               # Security & OWASP checks
│   ├── baseline/                    # Latency benchmarks
│   └── load/                        # Concurrency & rate-limit tests
│
├── patent_figures/                  # Patent-style architecture & workflow diagrams (FIG. 1–5)
└── .github/workflows/               # GitHub Actions CI/CD & Test Suite workflows
```

---

## ⚙️ Environment & Firebase Configuration

### 1. Backend Secrets (`BioPrint-AI/.env` — never committed to Git)
Create `BioPrint-AI/.env` if you want live external Email, SMS, or WhatsApp delivery:
```env
# Email (Gmail / SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM="BioPrint <your-email@gmail.com>"

# Indian SMS (Fast2SMS or Twilio)
FAST2SMS_API_KEY=your-fast2sms-key
# TWILIO_ACCOUNT_SID=...
# TWILIO_AUTH_TOKEN=...
# TWILIO_FROM_NUMBER=+1...

# WhatsApp Business / Twilio WhatsApp
# WHATSAPP_ACCESS_TOKEN=...
# WHATSAPP_PHONE_NUMBER_ID=...
# TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

### 2. Firebase Firestore Rules
Enable **Email/Password** and **Google** providers in Firebase Authentication, and publish Firestore rules for authenticated access:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{collection}/{docId} {
      allow read, write: if request.auth != null && collection in [
        'users',
        'donors',
        'predictions',
        'donations',
        'bloodInventory',
        'bloodRequests',
        'appointments',
        'notifications'
      ];
    }
  }
}
```

---

## 🚦 Running Locally

### 1. Start the AI & Alert Backend (`BioPrint-AI`)
```bash
cd BioPrint-AI
pip install -r requirements.txt
uvicorn api.server:app --reload --host 0.0.0.0 --port 8000
```

### 2. Start the Frontend (`BioPrint`)
```bash
cd BioPrint
npm install
npx expo start
```
* Press **`w`** to open the **Web Portal** (`http://localhost:8081`).
* Scan the QR code with **Expo Go (SDK 54)** on Android/iOS to run the **Mobile App**.
* Run TypeScript checks anytime with:
  ```bash
  npm run typecheck
  ```

---

## 🧪 CI/CD & Automated QA Suite

The repository includes two GitHub Actions workflows in `.github/workflows/`:
1. **`bioprint-ci.yml` (`BioPrint AI -- CI/CD Pipeline`)**: Runs Semgrep SAST, `pip-audit`, `npm audit`, Gitleaks secret scanning, CLAHE/backend unit tests, and Mobile TypeScript checks.
2. **`bioprint-tests.yml` (`BioPrint Test Suite CI`)**: Boots FastAPI + Expo Web + headless Chrome and executes the 300-case Selenium & API test suite, uploading `bioprint-selenium-report.xlsx`.

To run the full local 1,500-test suite:
```bash
cd bioprint-tests
python run_all_tests_combined.py
```
