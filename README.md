# Lab Wiki & Management System

This project is an internal **Lab Wiki and Resource Management System** designed to streamline documentation, equipment tracking, and document storage. It is currently a **work in progress** and serves as a **learning project** to explore the integration of a Django backend with a React single-page application (SPA).

### Core Features
* **Hierarchical Lab Wiki**: Organized sections and pages for lab protocols and knowledge sharing with recursive folder navigation.
* **Device & Equipment Tracking**: A centralized dashboard for monitoring equipment status, availability ("Free" vs "In Use"), and scheduling.
* **Internal Document Store**: A dedicated space for uploading, managing, and previewing internal files. 
    * **PDFs**: Integrated browser-native preview.
    * **DOCX**: Client-side rendering using `docx-preview`.
* **Lab Collaboration Tools**: 
    * **WorkTime App**: Tracking research hours.
    * **Personal Calendar**: View personal events, book vacation and worktrips (will auto book 8h for the days)
    * **DICOM Converter**: Research data utility for converting medical imaging formats.
    * **Device Booking Calendar**:  Calendar for booking special devices, apart from the quickbook from the landing page
### Technologies Used

#### Backend
* **Django (Python)**: Robust framework for the core API and authentication logic.
* **uv**: Used for modern, high-performance Python package and environment management.
* **Django Rest Framework (DRF)**: Powers the API endpoints for wiki data and document management.
* **SQLite**: Lightweight development database. (Probably fine for a small lab team, might switch to Postgres later on)

#### Frontend
* **React**: Modern SPA architecture for a fast, fluid user experience.
* **Tailwind CSS**: Utility-first CSS framework for custom lab branding and responsive layouts.
* **Lucide React**: Clean and consistent iconography across the workspace.
* **React Router**: Handles the Single Page Application navigation and protected routing.

---

> **Note**: As this is an active learning project, the codebase is frequently updated and features are being refined.