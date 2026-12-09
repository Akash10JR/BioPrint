# 🩸 BioPrint — Blood Donor Management System (BDMS) & AI Biometrics

BioPrint is an end-to-end clinical platform combining **fingerprint pattern recognition for experimental blood group prediction** with a full-scale, life-saving **Blood Donor Management System (BDMS)**.

---

## 🚀 Quick Start / Local Setup

### 1. Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### 2. Installation
```bash
# Navigate to BioPrint directory
cd BioPrint

# Install dependencies (already pre-installed)
npm install
```

### 3. Running the Web Platform
```bash
# Start Expo Web Development Server
npm run web
# Or: npx expo start --web
```
Once Metro Bundler finishes compiling, open [http://localhost:8081](http://localhost:8081) in your browser.

---

## 👥 Multi-Role Access Control & 1-Click Evaluator Switcher

The application features a convenient **Demo Role Switcher** at the top right of the top navigation bar. With one click, evaluators can experience the platform from all 4 stakeholder perspectives:

| Role | Target User | Permitted Capabilities |
|---|---|---|
| **Admin** | Blood Bank Administrator | Complete telemetry, audit reports, CSV downloads, inventory, user and donor management |
| **Blood Bank Staff** | Phlebotomists & Lab Techs | Donor registration, donation intake (with 90-day cooldown enforcement), inventory stocking, requisition fulfillment |
| **Donor** | Registered Blood Donor | View dual blood group (predicted vs confirmed), donation history, eligibility self-assessment, schedule donation appointments, view emergency requests |
| **Hospital** | Transfusion Coordinators | Create emergency and routine blood requisitions, track fulfillment status, check real-time blood group availability |

---

## 🧭 Role Navigation & Sidebars

### 1. Admin & Staff Sidebar
- **MAIN**
  - Dashboard (KPIs, Monthly Donation Trends Bar Chart, Blood Group Distribution Grid)
  - Blood Group Prediction (Direct link to the fingerprint scanner)
- **DONOR MANAGEMENT**
  - Donors (Searchable donor directory by blood group, city, eligibility)
  - Register Donor (Comprehensive onboarding with demographics, medical deferral check, fingerprint upload)
  - Donation History (Phlebotomy logs with strict 90-day cooldown interval enforcement)
  - Eligibility Check (Interactive WHO/NBTC clinical criteria evaluator)
  - Appointments (Donation clinic appointment schedule manager)
- **BLOOD BANK**
  - Blood Inventory (Cold storage tracking by unit ID, component type, expiration, status)
  - Blood Requests (Hospital orders with approve, reject, and auto-allocate fulfillment)
  - Emergency Requests (Red high-priority SOS requisitions with donor broadcast)
  - Donor Matching (Scientific ABO/Rh compatibility transfusion matrix search)
- **ADMIN**
  - Reports (Audit summaries with 1-click **Export to CSV**)
  - Notifications (Emergency alerts and system logs)
  - Settings (System parameters & Reload Demo Data button)
  - Logout

### 2. Donor Sidebar
- Dashboard (Personal lifetime donations, lives saved, next eligible date)
- My Profile (Personal details, edit contact, view biometric records)
- My Prediction (Latest fingerprint scan result with confidence score)
- Donate Blood (Schedule appointment at nearby blood center)
- My Donations (Past donation certificates and logs)
- Eligibility Status (Interactive clinical self-assessment quiz)
- Appointments (View and reschedule upcoming clinic slots)
- Blood Requests (Community blood requirements & emergency SOS needs)
- Notifications (Transfusion alerts and appointment reminders)
- Settings & Logout

### 3. Hospital Sidebar
- Dashboard (Active requests, units received, live inventory summary)
- New Blood Request (Standard or Emergency requisition form)
- My Requests (Real-time order tracking)
- Blood Availability (Live cold storage stock by blood group and component)
- Request History (Past fulfilled orders)
- Notifications & Settings & Logout

---

## 🔬 Non-Breaking Fingerprint Prediction Integration

The original fingerprint blood group prediction workflow remains **100% intact**:
1. **Camera / Upload**: `ScannerScreen` captures high-resolution fingerprint images.
2. **AI Model Telemetry**: Communicates with the FastAPI backend (`http://localhost:8000/predict` or failover cloud URL) via `aiService.ts`.
3. **Minutiae Analysis**: Extracts ridge count, core, delta points, and similarity matrix.
4. **Clinical Segregation of Blood Groups**:
   - **`Predicted Blood Group`**: Marked prominently as **`"⚠️ Unverified — Lab confirmation required"`**.
   - **`Confirmed Blood Group`**: Serologically verified ABO/Rh blood type. **Only confirmed blood groups are permitted for clinical donation, cold storage inventory, and hospital transfusion allocations.**
5. **CTA Bridge**: After completing a scan on the Result page, donors can click:
   - **Save Prediction**: Links the prediction record to their profile.
   - **Register as Donor**: Pre-fills the predicted blood group into the registration form with unverified caution labels.
   - **Search Donors / Post SOS**: Navigates into the BDMS compatibility engine.

---

## 📊 Database Collections & Local Hybrid Storage

Data is automatically synchronized between Firebase Firestore and high-speed local offline storage:
- `users`: User profiles and assigned role.
- `donors`: Comprehensive donor directory with demographics, dual blood groups, and eligibility states.
- `predictions`: Biometric AI scan history with minutiae, confidence, and model version.
- `bloodInventory`: Individual units with unique barcode/ID, component type, storage bin, and expiration.
- `bloodRequests`: Hospital orders with urgency level and allocated unit references.
- `donations`: Official collection ledger enforcing the 90-day cooldown interval.
- `appointments`: Scheduled donor visits across regional blood centers.
- `notifications`: Real-time emergency SOS and inventory alerts.

---

## 🧪 Demo Seed Data

To reload realistic mock data at any time:
1. Navigate to **Settings** in the sidebar.
2. Click **Reset & Populate Full Demo Seed Data** (or click the refresh icon in the top navbar).
3. The system will instantly seed 8+ diverse donors, 8+ inventory units across all blood groups (including low-stock and expiring-soon alerts), active emergency hospital requisitions, and historical donations.
