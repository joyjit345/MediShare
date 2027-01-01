
# 💊 MediShare — AI-Powered Medicine Redistribution Platform

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs)
![Express](https://img.shields.io/badge/Express.js-REST_API-black?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb)
![Python](https://img.shields.io/badge/Python-Machine_Learning-3776AB?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-ML_Service-009688?logo=fastapi)
![Scikit Learn](https://img.shields.io/badge/Scikit--learn-ML_Models-F7931E?logo=scikitlearn)
![Vercel](https://img.shields.io/badge/Vercel-Frontend_Deployment-black?logo=vercel)
![Render](https://img.shields.io/badge/Render-Backend_Deployment-46E3B7?logo=render)

> Reducing medicine wastage through intelligent inventory management,
> predictive analytics and responsible redistribution coordination.

---

## 🌐 Live Demo

| Service | URL |
|---|---|
| Live Website | [MediShare](https://medi-share-rho.vercel.app) |
| Backend API | [Express API](https://medishare-backend-r3vv.onrender.com/) |
| Machine Learning API | [FastAPI Service](https://medishare-ml.onrender.com/) |
| ML API Documentation | [Swagger UI](https://medishare-ml.onrender.com/docs) |
| GitHub Repository | [Source Code](https://github.com/joyjit345/MediShare) |

> MediShare is a hackathon prototype using synthetic demonstration data.
> Cloud services may experience cold-start delays.

---

## 📖 About the Project

MediShare is an AI-powered, full-stack web application designed
to address medicine wastage and improve coordination between
medicine-donating organisations and healthcare NGOs.

The platform provides a centralised system for managing surplus
medicine inventory, monitoring expiry dates, forecasting demand,
identifying potential wastage risks and generating intelligent
redistribution recommendations.

MediShare combines the MERN stack with Python-based machine
learning models and a dedicated FastAPI microservice.

The platform is intended for organisation-to-organisation
coordination rather than direct medicine distribution to patients.

---

## 🚨 Problem Statement

Healthcare organisations may have surplus medicine inventory
while charitable healthcare organisations face resource shortages.

Some major challenges include:

- Unused and surplus medicine inventory.
- Potential wastage caused by approaching expiry dates.
- Limited coordination between donors and NGOs.
- Lack of demand forecasting tools.
- Inefficient inventory management.
- Limited visibility into regional demand.
- Lack of transparent redistribution workflows.
- Difficulty tracking medicine requests and transfers.

MediShare demonstrates how software engineering and machine
learning can help address these challenges.

---

## 🎯 Project Objectives

- Reduce avoidable medicine inventory wastage.
- Improve coordination between verified organisations.
- Predict future regional medicine demand.
- Identify inventory requiring administrative review.
- Visualise regional demand and wastage patterns.
- Generate inventory matching recommendations.
- Maintain transparent request and transfer histories.
- Provide secure role-based dashboards.
- Support responsible, professionally reviewed redistribution.

---

## ✨ Key Features

### 🔐 Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control.
- Protected API endpoints.
- Organisation verification workflow.
- Administrator-controlled review.
- Protected dashboard routes.

### 💊 Medicine Inventory Management

- Add medicine inventory records.
- Manage existing inventory.
- Track available quantities.
- Monitor expiry dates.
- Record batch and manufacturer information.
- Maintain storage information.
- Submit inventory for administrative review.
- Track approval and rejection status.

### 🤝 Medicine Request Management

- Browse approved synthetic inventory.
- Submit medicine requests.
- Track request status.
- View incoming requests.
- Cancel eligible pending requests.
- Administrative request review.
- Inventory reservation during approved demo workflows.

### 🚚 Transfer Management

- Track reserved inventory.
- Maintain transfer history.
- Simulate transfer completion.
- Support transfer cancellation.
- Restore reserved stock when applicable.
- Maintain workflow audit records.

### 🤖 AI and Machine Learning

- Medicine demand forecasting.
- Wastage risk classification.
- Regional hotspot clustering.
- Intelligent inventory matching.
- Interactive analytics dashboards.
- Prediction visualisations.
- Regional demand and stock comparison.
- Wastage confidence gauge.
- Smart matching charts.

### 🗺️ Interactive Regional Hotspot Map

- Interactive Leaflet map.
- OpenStreetMap integration.
- Regional demand markers.
- Cluster-based marker colours.
- Regional inventory information.
- Synthetic wastage risk statistics.
- Interactive tooltips and popups.

---

## 👥 User Roles

MediShare provides three role-specific dashboards.

### 1. Medicine Donor

Designed for pharmacies, hospitals and other authorised
medicine-donating organisations.

Features:

- Organisation verification application.
- Medicine inventory management.
- Add surplus medicine records.
- Monitor inventory review status.
- View incoming medicine requests.
- Track transfer history.
- Access machine learning analytics.

### 2. NGO / Healthcare Organisation

Designed for charitable healthcare organisations.

Features:

- Organisation verification application.
- Browse available synthetic medicine inventory.
- Submit medicine requests.
- Track request progress.
- Cancel eligible pending requests.
- View transfer history.
- Access machine learning analytics.

### 3. Administrator

Designed for authorised platform administrators.

Features:

- Review organisation applications.
- Approve or reject synthetic verification applications.
- Review medicine inventory.
- Review medicine requests.
- Monitor transfer workflows.
- Access smart matching recommendations.
- View workflow audit logs.
- Monitor platform analytics.

> Administrative approval features are restricted synthetic
> demonstration workflows. They do not constitute clinical,
> pharmaceutical or regulatory approval.

---

## 🧠 Machine Learning Models

MediShare integrates three trained machine learning models
and one rule-based matching algorithm.

| Module | Algorithm | Purpose |
|---|---|---|
| Demand Forecasting | Random Forest Regression | Predict monthly medicine demand |
| Wastage Prediction | Decision Tree Classifier | Classify synthetic inventory wastage risk |
| Regional Hotspots | K-Means Clustering | Group regions with similar inventory and demand patterns |
| Smart Matching | Quantity Fit + FIFO | Rank compatible inventory-request pairs |

### 1. Demand Forecasting

**Algorithm:** Random Forest Regression

The demand prediction model estimates monthly medicine demand
using synthetic historical demand information.

#### Input Features

- Region.
- Medicine category.
- Month.
- Previous month's demand.

#### Output

- Predicted monthly demand.

#### Example

```json
{
  "region": "Garia",
  "medicine_category": "Analgesic",
  "month": 12,
  "previous_month_demand": 150
}
```

An example result from local testing:

```json
{
  "predicted_monthly_demand": 162
}
```

### 2. Wastage Risk Prediction

**Algorithm:** Decision Tree Classifier

The model classifies synthetic inventory records according to
potential wastage risk.

#### Input Features

- Stock quantity.
- Days remaining before expiry.
- Previous month's demand.

#### Output

- Predicted wastage risk category.
- Model confidence.
- Administrative review recommendation.

#### Example

```json
{
  "stock_quantity": 500,
  "days_to_expiry": 30,
  "previous_month_demand": 50
}
```

Example prediction:

```json
{
  "risk": "HIGH",
  "confidence": 100
}
```

Model confidence is not equivalent to model accuracy,
clinical safety or a validated real-world probability.

### 3. Regional Hotspot Analysis

**Algorithm:** K-Means Clustering

The clustering model groups synthetic regional records
according to similarities in demand, stock and wastage patterns.

The dashboard visualises six Kolkata regions:

- Garia
- Jadavpur
- Behala
- Dum Dum
- Salt Lake
- Tollygunge

The visualisation includes:

- Average medicine demand.
- Average available stock.
- Synthetic wastage risk rate.
- Cluster membership.
- Interactive geographical markers.

Cluster identifiers are arbitrary labels and do not represent
a ranking of regional risk.

### 4. Intelligent Medicine Matching

**Algorithm:** Quantity Fit + First In, First Out (FIFO)

The matching module generates recommendations using pending
synthetic requests and eligible demonstration inventory.

The algorithm considers:

- Pending request status.
- Available inventory quantity.
- Requested quantity.
- Inventory expiry date.
- Administrative review status.
- Verified organisation status.
- Donor and NGO roles.
- Request creation time.

The current database-backed implementation recommends full
quantity matches and ranks valid recommendations using FIFO.

Matching recommendations do not automatically reserve stock,
approve requests or establish medicine eligibility.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    U[Donor / NGO / Administrator]
    F[React + Vite Frontend]
    B[Node.js + Express Backend]
    DB[(MongoDB Atlas)]
    ML[Python FastAPI ML Service]

    RF[Random Forest Regression]
    DT[Decision Tree Classifier]
    KM[K-Means Clustering]
    SM[Quantity Fit + FIFO]

    U --> F
    F <-->|REST API / JWT| B
    B <-->|Mongoose| DB
    B <-->|HTTP / JSON| ML

    ML --> RF
    ML --> DT
    ML --> KM
    ML --> SM
```

### Architecture Overview

| Layer | Responsibility |
|---|---|
| Presentation Layer | React dashboards and user interface |
| API Layer | Express REST API and business logic |
| Authentication Layer | JWT and role-based authorization |
| Database Layer | MongoDB Atlas and Mongoose |
| Intelligence Layer | FastAPI and machine learning models |
| Visualisation Layer | Recharts, Leaflet and OpenStreetMap |
| Deployment Layer | Vercel and Render |

---

## 🔄 Application Workflow

```mermaid
flowchart TD
    A[Organisation Registration]
    B[Verification Application]
    C[Administrative Review]
    D[Verified Demo Organisation]
    E[Donor Adds Medicine]
    F[Inventory Review]
    G[NGO Browses Inventory]
    H[NGO Submits Request]
    I[Matching Recommendation]
    J[Administrative Request Review]
    K[Inventory Reservation]
    L[Simulated Transfer Completion]
    M[Audit History]

    A --> B
    B --> C
    C -->|Approved| D
    D --> E
    E --> F
    F -->|Approved| G
    G --> H
    H --> I
    I --> J
    J -->|Approved| K
    K --> L
    L --> M
```

This diagram represents the intended synthetic demonstration
workflow. Production deployment restricts approval operations.

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | User interface |
| Vite | Development and build tooling |
| Tailwind CSS | UI styling |
| React Router | Client-side navigation |
| Axios | HTTP API communication |
| Lucide React | Icons |
| Recharts | Data visualisation |
| Leaflet | Interactive maps |
| React Leaflet | React map integration |
| OpenStreetMap | Map tiles |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| MongoDB Atlas | Cloud database |
| Mongoose | Database modelling |
| JSON Web Token | Authentication |
| bcryptjs | Password hashing |
| dotenv | Environment configuration |
| CORS | Cross-origin request handling |
| Nodemon | Development server |

### Machine Learning

| Technology | Purpose |
|---|---|
| Python | Machine learning development |
| Scikit-learn | Model training |
| NumPy | Numerical computation |
| Pandas | Data processing |
| Joblib | Model persistence |
| FastAPI | ML REST API |
| Uvicorn | ASGI server |
| Google Colab | Model development environment |

### Deployment

| Platform | Service |
|---|---|
| GitHub | Source code management |
| Vercel | Frontend hosting |
| Render | Express backend hosting |
| Render | FastAPI ML hosting |
| MongoDB Atlas | Cloud database |

---

## 📁 Project Structure

```text
MediShare/
│
├── backend/
│   ├── controllers/
│   │   ├── medicineController.js
│   │   ├── requestController.js
│   │   ├── verificationController.js
│   │   └── workflowController.js
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── verificationMiddleware.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── Medicine.js
│   │   ├── MedicineRequest.js
│   │   ├── Verification.js
│   │   ├── Transfer.js
│   │   ├── AuditLog.js
│   │   └── WorkflowAudit.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── medicineRoutes.js
│   │   ├── requestRoutes.js
│   │   ├── verificationRoutes.js
│   │   ├── workflowRoutes.js
│   │   └── mlRoutes.js
│   │
│   ├── scripts/
│   │   ├── createAdmin.js
│   │   ├── resetAdminPassword.js
│   │   └── seedDemoData.js
│   │
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── portal/
│   │   │   ├── api.js
│   │   │   ├── AuthContext.jsx
│   │   │   ├── AuthPage.jsx
│   │   │   ├── Brand.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── MLPage.jsx
│   │   │   ├── HotspotMap.jsx
│   │   │   ├── WastageGauge.jsx
│   │   │   ├── RegionalRiskChart.jsx
│   │   │   ├── MatchingChart.jsx
│   │   │   ├── dashboard.css
│   │   │   ├── ml.css
│   │   │   ├── advanced-ml.css
│   │   │   └── hotspot-map.css
│   │   │
│   │   ├── App.jsx
│   │   ├── Home.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── .env.example
│   ├── vercel.json
│   ├── vite.config.js
│   └── package.json
│
├── ml-service/
│   ├── datasets/
│   │   ├── medishare_dataset.csv
│   │   └── regional_clusters.csv
│   │
│   ├── models/
│   │   ├── demand_model.joblib
│   │   ├── wastage_model.joblib
│   │   └── hotspot_model.joblib
│   │
│   ├── .python-version
│   ├── main.py
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

---

## 🗄️ Database Design

MediShare uses seven main MongoDB models.

| Collection | Description |
|---|---|
| Users | User accounts and organisation information |
| Medicines | Medicine inventory records |
| MedicineRequests | Medicine request information |
| Verifications | Organisation verification applications |
| Transfers | Inventory reservation and transfer records |
| AuditLogs | Organisation verification audit history |
| WorkflowAudits | Medicine and transfer workflow history |

### Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ MEDICINE : donates
    USER ||--o{ VERIFICATION : submits
    USER ||--o{ MEDICINE_REQUEST : requests
    MEDICINE ||--o{ MEDICINE_REQUEST : receives
    MEDICINE_REQUEST ||--o| TRANSFER : generates
    MEDICINE ||--o{ TRANSFER : contains
    USER ||--o{ AUDIT_LOG : performs
    VERIFICATION ||--o{ AUDIT_LOG : records
    USER ||--o{ WORKFLOW_AUDIT : performs
    MEDICINE ||--o{ WORKFLOW_AUDIT : tracks
```

---

## 📊 Synthetic Demonstration Dataset

The project includes a dedicated synthetic database for
hackathon demonstrations.

| Record Type | Initial Seed Count |
|---|---:|
| Donor organisations | 5 |
| NGO organisations | 5 |
| Administrator | 1 |
| Organisation verifications | 10 |
| Medicine records | 30 |
| Medicine requests | 15 |
| Transfers | 8 |
| Workflow audit records | 41 |
| Verification audit records | 10 |
| **Total seeded records** | **125** |

The demonstration database is isolated from other application
databases.

Database name:

```text
medishare_hackathon_demo
```

All demonstration records are synthetic and are not intended
to represent real patients, medicine stock or clinical outcomes.

---

## 🚀 Getting Started

### Prerequisites

Install the following:

- Node.js compatible with the project dependencies.
- npm.
- Python 3.13.
- Git.
- MongoDB Atlas account.
- Visual Studio Code (recommended).

### Step 1 — Clone the Repository

```bash
git clone https://github.com/joyjit345/MediShare.git
cd MediShare
```

Access to the repository is required if it is private.

### Step 2 — Backend Setup

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example` as a template.

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the following environment variables:

```dotenv
PORT=5000
NODE_ENV=development

MONGODB_URI=YOUR_MONGODB_CONNECTION_STRING
MONGODB_DATABASE=medishare_hackathon_demo

JWT_SECRET=YOUR_PRIVATE_JWT_SECRET
JWT_EXPIRES_IN=1h

MEDISHARE_DEMO_VERIFICATION=true
MEDISHARE_ML_DEMO=true

ML_SERVICE_URL=http://127.0.0.1:8000

DEMO_SEED_PASSWORD=YOUR_PRIVATE_DEMO_PASSWORD
DEMO_ADMIN_PASSWORD=YOUR_PRIVATE_ADMIN_PASSWORD
```

Use a dedicated synthetic database and strong, unique passwords.

Never commit actual environment variables or credentials.

Start the backend:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

### Step 3 — Machine Learning Service Setup

Open a new terminal from the project root.

```powershell
cd ml-service
py -3.13 -m venv .venv313
.\.venv313\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Start FastAPI:

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

ML service URL:

```text
http://127.0.0.1:8000
```

Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

The trained models are included in the repository.
Retraining is not required for the existing demonstration.

### Step 4 — Frontend Setup

Open another terminal from the project root.

```bash
cd frontend
npm ci
```

Create a frontend `.env` file:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Start the development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### Local Service Ports

| Service | Port |
|---|---:|
| React frontend | 5173 |
| Express backend | 5000 |
| FastAPI ML service | 8000 |

Keep all three services running during local development.

---

## 🌱 Seed Demonstration Data

The project includes a synthetic database seeding script.

Configure the required demo environment variables and use
an empty, isolated demonstration database.

From the backend directory:

```bash
node scripts/seedDemoData.js
```

The script creates synthetic organisations, medicine inventory,
requests, transfers and audit records.

The script is designed to refuse seeding an already populated
demonstration database.

Do not run the seed script against real healthcare data.

### Demonstration Accounts

| Role | Email |
|---|---|
| Donor | donor1@medishare.example |
| NGO | ngo1@medishare.example |
| Administrator | admin@medishare.example |

Passwords are configured privately during database seeding
and are not included in this repository.

---

## 📡 API Reference

### Health Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Backend health |
| GET | /api/db-status | Database connectivity |
| GET | /api/ml/health | ML service health |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Authenticate user |
| GET | /api/auth/me | Current user profile |

### Medicine Management

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/medicines | Add medicine |
| GET | /api/medicines | Admin inventory list |
| GET | /api/medicines/my-inventory | Donor inventory |
| GET | /api/medicines/available | Available inventory |
| GET | /api/medicines/:id | Medicine details |
| PATCH | /api/medicines/:id | Update medicine |
| DELETE | /api/medicines/:id | Withdraw medicine |

### Organisation Verification

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/verifications/apply | Submit application |
| GET | /api/verifications/my-status | Application status |
| GET | /api/verifications | Admin application list |

### Medicine Requests

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/requests | Submit medicine request |
| GET | /api/requests/my-requests | NGO request history |
| GET | /api/requests/incoming | Incoming donor requests |
| GET | /api/requests | Admin request list |
| GET | /api/requests/:id | Request details |
| PATCH | /api/requests/:id/cancel | Cancel pending request |

### Workflow Management

| Method | Endpoint | Description |
|---|---|---|
| PATCH | /api/workflow/medicines/:id/approve | Demo inventory approval |
| PATCH | /api/workflow/medicines/:id/reject | Demo inventory rejection |
| PATCH | /api/workflow/requests/:id/approve | Demo request approval |
| PATCH | /api/workflow/requests/:id/reject | Demo request rejection |
| PATCH | /api/workflow/transfers/:id/complete | Simulated transfer completion |
| PATCH | /api/workflow/transfers/:id/cancel | Cancel transfer |
| GET | /api/workflow/transfers | Transfer history |
| GET | /api/workflow/audits | Workflow audit history |

### Machine Learning Integration

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/ml/health | ML service health |
| POST | /api/ml/demand | Predict monthly demand |
| POST | /api/ml/wastage | Predict wastage risk |
| GET | /api/ml/hotspots | Regional cluster information |
| GET | /api/ml/matches | Admin matching recommendations |

### FastAPI Microservice

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Service information |
| GET | /health | Model loading status |
| POST | /predict-demand | Demand prediction |
| POST | /predict-wastage | Wastage classification |
| GET | /hotspots | Regional hotspot analysis |
| POST | /match | Matching recommendations |
| GET | /docs | Swagger documentation |

Protected Express endpoints require authentication and
appropriate role permissions.

---

## ☁️ Cloud Deployment

### Deployment Architecture

```mermaid
flowchart TD
    GH[GitHub Repository]
    V[Vercel Frontend]
    R[Render Express Backend]
    P[Render FastAPI Service]
    M[(MongoDB Atlas)]

    GH --> V
    GH --> R
    GH --> P
    V <-->|HTTPS REST API| R
    R <-->|HTTP JSON| P
    R <-->|Database Connection| M
```

### Frontend — Vercel

| Configuration | Value |
|---|---|
| Root directory | frontend |
| Framework | Vite |
| Install command | npm ci |
| Build command | npm run build |
| Output directory | dist |

Environment variable:

```dotenv
VITE_API_URL=https://medishare-backend-r3vv.onrender.com/api
```

### Backend — Render

| Configuration | Value |
|---|---|
| Root directory | backend |
| Runtime | Node |
| Build command | npm ci |
| Start command | npm start |

Required production configuration includes:

- NODE_ENV
- MONGODB_URI
- MONGODB_DATABASE
- JWT_SECRET
- JWT_EXPIRES_IN
- MEDISHARE_ML_DEMO
- MEDISHARE_DEMO_VERIFICATION
- ML_SERVICE_URL

ML service URL:

```dotenv
ML_SERVICE_URL=https://medishare-ml.onrender.com
```

Production approval workflows remain restricted.
Do not enable unrestricted synthetic approval operations
on a public deployment.

### Machine Learning Service — Render

| Configuration | Value |
|---|---|
| Root directory | ml-service |
| Runtime | Python |
| Python version | 3.13.5 |
| Build command | pip install -r requirements.txt |

Start command:

```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

---

## 🔒 Security and Responsible Design

The project incorporates:

- JWT authentication.
- Password hashing.
- Role-based authorization.
- Protected API routes.
- Organisation verification.
- Request body validation.
- Inventory quantity validation.
- Expiry-date validation.
- Ownership checks.
- Administrator-only matching recommendations.
- Environment-based secret management.
- Workflow audit logging.
- Isolated synthetic demonstration database.

The current implementation is a prototype and requires
additional security testing, access restrictions, monitoring
and regulatory review before real-world use.

---

## 🌍 Sustainable Development Goals

MediShare is conceptually aligned with the following
United Nations Sustainable Development Goals:

| SDG | Potential Contribution |
|---|---|
| SDG 3 — Good Health and Well-being | Support healthcare resource coordination |
| SDG 10 — Reduced Inequalities | Improve visibility of resource availability |
| SDG 12 — Responsible Consumption and Production | Reduce avoidable inventory wastage |
| SDG 17 — Partnerships for the Goals | Encourage collaboration between organisations |

These are intended project contributions rather than measured
real-world outcomes.

---

## 💡 Innovation and Unique Selling Proposition

Unlike a basic inventory management system, MediShare combines:

- Medicine inventory management.
- Organisation verification.
- Role-based dashboards.
- Predictive demand forecasting.
- Wastage risk classification.
- Regional hotspot visualisation.
- Intelligent matching recommendations.
- Transparent request and transfer tracking.
- Administrative audit history.

The combination of full-stack development, machine learning,
geospatial visualisation and responsible workflow management
creates an integrated demonstration platform.

---

## 📈 Potential Impact

MediShare aims to demonstrate how technology could:

- Reduce avoidable medicine inventory wastage.
- Improve inventory planning.
- Support demand-aware redistribution coordination.
- Improve visibility of surplus stock.
- Strengthen collaboration between healthcare organisations.
- Provide transparent administrative workflows.
- Support data-driven resource management.

Actual impact would require real-world validation and
appropriate professional and regulatory oversight.

---

## 🔮 Future Enhancements

- Real-world model validation with authorised datasets.
- Improved demand forecasting using time-series models.
- Automated inventory expiry notifications.
- Email and SMS notifications.
- Barcode and QR code scanning.
- Geographic distance-aware matching.
- Transportation and logistics coordination.
- Multilingual user interface.
- Mobile application.
- Advanced explainable AI.
- Enhanced analytics reports.
- Stronger organisation identity verification.
- Improved monitoring and security testing.
- Automated testing and CI/CD pipelines.
- Restricted hosted demonstration environments.
- Professional and regulatory compliance workflows.

---

## ⚠️ Limitations and Disclaimer

MediShare is an educational hackathon prototype.

- All included demonstration data is synthetic.
- Machine learning models are trained on synthetic data.
- Predictions are not clinically validated.
- Model confidence does not represent medical safety.
- Matching recommendations are advisory only.
- Administrative demo approval does not establish medicine
  eligibility or regulatory compliance.
- The platform does not prescribe or dispense medicines.
- The platform is not intended for direct patient use.
- Actual redistribution requires authorised professionals,
  appropriate storage and quality checks, and compliance
  with applicable laws and regulations.

MediShare must not be used to distribute expired, unsafe,
unverified or legally restricted medicines.

---

## 📌 Project Status

- [x] React frontend development
- [x] Express backend development
- [x] MongoDB database integration
- [x] JWT authentication
- [x] Role-based dashboards
- [x] Organisation verification implementation
- [x] Medicine inventory management
- [x] Medicine request management
- [x] Synthetic transfer workflow implementation
- [x] Machine learning model development
- [x] FastAPI integration
- [x] Regional hotspot visualisation
- [x] Synthetic database seeding
- [x] GitHub repository setup
- [x] Frontend deployment
- [x] Backend deployment
- [x] ML service deployment
- [ ] Final cloud ML integration verification
- [ ] Complete hosted workflow verification
- [ ] Comprehensive automated testing
- [ ] Production security and compliance review

---

## 👨‍💻 Developer

### Joyjit Das

**B.Tech — Computer Science and Engineering
(Artificial Intelligence and Machine Learning)**

Netaji Subhash Engineering College

- GitHub: [joyjit345](https://github.com/joyjit345)
- Project: [MediShare](https://github.com/joyjit345/MediShare)

Interests:

- Full-Stack Development
- Artificial Intelligence
- Machine Learning
- Data Analytics
- Software Engineering

---

## 🙏 Acknowledgements

- React and Vite communities.
- Node.js and Express.js communities.
- MongoDB Atlas.
- Scikit-learn developers.
- FastAPI developers.
- OpenStreetMap contributors.
- Leaflet and Recharts communities.
- Google Colab.
- Vercel and Render.

---

## 📜 License

No open-source license has been specified for this project.

Please contact the repository owner regarding reuse,
modification or redistribution.

---

<div align="center">

### 💊 MediShare

**Less Wastage. Better Coordination. Smarter Healthcare.**

Built with React, Node.js, MongoDB, Python and Machine Learning.

⭐ If you find this project interesting, consider starring
the repository when it becomes publicly available.

</div>
