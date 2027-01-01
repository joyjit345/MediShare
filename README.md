
# MediShare

### AI-Powered Medicine Redistribution Platform

<p align="center">
  <strong>Less Wastage. Better Coordination. Smarter Healthcare.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white" />
</p>

<p align="center">
  <a href="https://medi-share-rho.vercel.app"><strong>Explore Live Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://medishare-ml.onrender.com/docs"><strong>API Documentation</strong></a>
</p>

---

## The Problem

Healthcare organisations often accumulate surplus medicine inventory,
while charitable healthcare organisations face resource shortages.

Traditional inventory and redistribution systems lack predictive
intelligence, real-time coordination and transparent tracking.

This creates several challenges:

- Avoidable medicine wastage.
- Inefficient utilisation of available inventory.
- Limited coordination between donors and healthcare NGOs.
- Lack of demand forecasting and regional insights.
- Difficulty tracking medicine requests and transfers.

## Our Solution

**MediShare** is an AI-powered platform that connects medicine-donating
organisations with healthcare NGOs through an intelligent, centralised
redistribution coordination system.

By integrating machine learning, inventory management, geospatial
analytics and transparent administrative workflows, MediShare
demonstrates a proactive approach to reducing wastage and improving
healthcare resource utilisation.

> Moving from reactive inventory management to predictive,
> data-driven resource coordination.

---

## Key Features

| Feature | Description |
|---|---|
| Intelligent Demand Forecasting | Predict monthly regional medicine demand using Random Forest Regression. |
| Wastage Risk Prediction | Identify synthetic inventory with potential wastage risk using a Decision Tree Classifier. |
| Regional Hotspot Mapping | Visualise regional demand and inventory patterns through interactive geographical maps. |
| Smart Medicine Matching | Generate inventory-to-request recommendations using quantity compatibility and FIFO. |
| Role-Based Dashboards | Dedicated interfaces for medicine donors, NGOs and administrators. |
| Inventory Management | Manage medicine stock, expiry dates, batch details and review status. |
| Organisation Verification | Administrative verification and role-based access control. |
| Transparent Workflows | Track requests, simulated transfers and administrative audit history. |

---

## What Makes MediShare Different?

MediShare goes beyond conventional medicine inventory management
by combining predictive intelligence with redistribution coordination.

| Conventional Approach | MediShare |
|---|---|
| Reactive inventory management | Predictive inventory analytics |
| Manual demand estimation | ML-based demand forecasting |
| Limited wastage visibility | Automated risk classification |
| Manual inventory matching | Intelligent matching recommendations |
| Static reports | Interactive analytics and geographical maps |
| Fragmented coordination | Centralised role-based platform |

The platform brings together four intelligent modules within
a single full-stack application.

---

## Machine Learning

MediShare integrates three machine learning models and one
rule-based recommendation algorithm.

| Module | Algorithm | Objective |
|---|---|---|
| Demand Forecasting | Random Forest Regression | Estimate future medicine demand |
| Wastage Prediction | Decision Tree Classifier | Identify potential inventory wastage risk |
| Regional Hotspots | K-Means Clustering | Discover regional demand and stock patterns |
| Smart Matching | Quantity Fit + FIFO | Rank compatible inventory-request pairs |

The models are developed using **Scikit-learn** and deployed
through an independent **FastAPI microservice**.

All models use synthetic demonstration data. Predictions
and recommendations are advisory rather than clinical decisions.

---

## Screenshots

<img width="1898" height="906" alt="image" src="https://github.com/user-attachments/assets/94b2c324-350f-4082-beab-c2732d97ee4b" /><img width="1896" height="906" alt="image" src="https://github.com/user-attachments/assets/2abc8400-d012-4caa-8426-c5cea010b87c" />
<img width="1892" height="902" alt="image" src="https://github.com/user-attachments/assets/e3ae3498-75a0-4d12-a346-a99bdea49ebc" />






## System Architecture

```mermaid
flowchart TD
    U[Donor / NGO / Administrator]
    F[React Frontend]
    B[Node.js + Express Backend]
    D[(MongoDB Atlas)]
    M[FastAPI ML Microservice]

    U --> F
    F <-->|REST API + JWT| B
    B <-->|Mongoose| D
    B <-->|HTTP / JSON| M

    M --> RF[Random Forest Regression]
    M --> DT[Decision Tree Classifier]
    M --> KM[K-Means Clustering]
    M --> SM[Quantity Fit + FIFO]

    style F fill:#0891b2,color:#fff
    style B fill:#15803d,color:#fff
    style D fill:#166534,color:#fff
    style M fill:#0d9488,color:#fff
```

The modular architecture separates the user interface,
business logic, database operations and machine learning
services, supporting independent development and deployment.

---

## How It Works

```mermaid
flowchart LR
    A[Donor Adds Inventory]
    B[Administrative Review]
    C[NGO Submits Request]
    D[Smart Matching]
    E[Authorised Review]
    F[Simulated Transfer]

    A --> B --> C --> D --> E --> F
```

MediShare supports a structured synthetic demonstration workflow,
from inventory submission to simulated transfer completion.

Machine learning provides recommendations, while administrative
decisions remain separate from the prediction system.

---

## Application Preview

<!--
Add your actual application screenshots to assets/screenshots/
and uncomment the following sections.

### Landing Page

![Landing Page](assets/screenshots/homepage.png)

### Role-Based Dashboard

![Dashboard](assets/screenshots/dashboard.png)

### AI and ML Analytics

![ML Analytics](assets/screenshots/ml-analytics.png)

### Regional Hotspot Map

![Regional Hotspot Map](assets/screenshots/hotspot-map.png)
-->

Explore the application through the
[Live Demo](https://medi-share-rho.vercel.app).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Machine Learning | Python, Scikit-learn, NumPy, Pandas |
| ML Microservice | FastAPI, Uvicorn |
| Authentication | JWT, bcrypt |
| Data Visualisation | Recharts, Leaflet, OpenStreetMap |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

---

## Project Structure

```text
MediShare/
├── frontend/          # React application
│   ├── public/
│   └── src/
│
├── backend/           # Express REST API
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── scripts/
│
├── ml-service/        # Machine learning microservice
│   ├── datasets/
│   ├── models/
│   ├── main.py
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js and npm
- Python 3.13
- MongoDB Atlas
- Git

### Clone the Repository

```bash
git clone https://github.com/joyjit345/MediShare.git
cd MediShare
```

### Backend

```bash
cd backend
npm ci
```

Create a `.env` file using `.env.example` and configure
the required database, authentication and ML service variables.

Use an isolated synthetic database for demonstration workflows.

```bash
npm run dev
```

### Machine Learning Service

Open a separate terminal from the project root.

```powershell
cd ml-service
py -3.13 -m venv .venv313
.\.venv313\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn main:app --port 8000 --reload
```

### Frontend

Open another terminal from the project root.

```bash
cd frontend
npm ci
```

Configure the frontend environment variables using `.env.example`.

```bash
npm run dev
```

### Local Services

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| ML Service | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |

---

## Deployment

MediShare uses a distributed cloud deployment architecture.

| Component | Platform | Access |
|---|---|---|
| Frontend | Vercel | [Live Application](https://medi-share-rho.vercel.app) |
| Backend | Render | [REST API](https://medishare-backend-r3vv.onrender.com/) |
| ML Service | Render | [Machine Learning API](https://medishare-ml.onrender.com/) |
| Database | MongoDB Atlas | Cloud Database |

The application components are deployed. Final cloud ML
integration and complete hosted workflow verification are ongoing.

---

## Social Impact

MediShare aims to contribute towards:

- Reducing avoidable medicine inventory wastage.
- Improving healthcare resource coordination.
- Supporting charitable healthcare organisations.
- Encouraging responsible inventory utilisation.
- Enabling data-driven administrative decisions.

### Sustainable Development Goals

| SDG | Alignment |
|---|---|
| SDG 3 — Good Health and Well-being | Healthcare resource coordination |
| SDG 10 — Reduced Inequalities | Improved visibility of resource availability |
| SDG 12 — Responsible Consumption and Production | Reduction of avoidable wastage |
| SDG 17 — Partnerships for the Goals | Collaboration between healthcare organisations |

These represent intended contributions rather than measured
real-world outcomes.

---

## Future Roadmap

- [ ] Automated medicine expiry notifications.
- [ ] Geographic distance-aware matching.
- [ ] Barcode and QR code integration.
- [ ] Advanced time-series demand forecasting.
- [ ] Logistics and transportation coordination.
- [ ] Mobile application.
- [ ] Real-world model validation.
- [ ] Enhanced security and regulatory compliance workflows.

---

## Responsible AI & Disclaimer

MediShare is an educational hackathon prototype developed
using synthetic demonstration data.

Machine learning predictions and matching recommendations
are advisory only. The platform does not prescribe medicines
or establish medicine safety, quality or eligibility.

Actual medicine redistribution requires authorised professional
review and compliance with applicable laws and regulations.

---

## Developer

**Joyjit Das**

B.Tech — Computer Science and Engineering  
Artificial Intelligence and Machine Learning

Netaji Subhash Engineering College

[GitHub Profile](https://github.com/joyjit345)

---

<p align="center">
  <strong>MediShare</strong>
  <br/>
  Technology for a more responsible healthcare ecosystem.
  <br/><br/>
  If you find this project interesting, consider giving it a star.
</p>
