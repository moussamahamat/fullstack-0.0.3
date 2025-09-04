# Overview

MediCore is a comprehensive healthcare management system built with Django REST Framework backend and React/Vite frontend. The application provides end-to-end medical practice management including patient records, doctor appointments, billing, prescriptions, lab results, and administrative tools. It's designed for hospitals, clinics, and medical practitioners to streamline their operations and improve patient care.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Backend Architecture (Django REST Framework)

### Core Framework
- **Django 5.1.5** with Django REST Framework 3.15.2 for API development
- **PostgreSQL** database with psycopg2-binary driver for production data storage
- **JWT Authentication** using djangorestframework-simplejwt for secure token-based auth
- **CORS Headers** configured for cross-origin requests from frontend

### Authentication & Security
- Custom user model with role-based access control (admin, doctor, patient, employee)
- Enhanced security features including rate limiting, account lockout, and IP blocking
- Password strength validation and secure token generation
- JWT token refresh mechanism with automatic re-authentication

### Database Design
- Comprehensive medical data models covering users, appointments, prescriptions, lab results, billing
- Timestamped models with audit trails for all critical operations
- Relationship mapping between patients, doctors, hospitals, departments, and services
- Support for complex medical records including vital signs, allergies, surgical histories

### API Structure
- RESTful API design with ViewSets for consistent CRUD operations
- Nested serializers for complex data relationships
- Custom permissions for role-based access control
- Bulk operations support for efficiency (e.g., bulk allergy creation)

### Key Features
- Appointment scheduling with availability checking and conflict resolution
- **Enterprise-grade working hours management** with automatic cache invalidation and real-time consistency
- Billing system with itemized charges and payment tracking
- Lab results management with status tracking
- Prescription management with medication details

### Enterprise Schedule Management System
- **Django Signals Integration**: Automatic cache invalidation when schedules change via post_save/post_delete signals
- **Multi-level Data Hierarchy**: Day offs → Date overrides → Regular schedules → Default unavailable
- **Real-time Cache Management**: Bulletproof caching with automatic versioning and invalidation
- **Comprehensive Error Handling**: Production-ready availability calculations with fallback mechanisms
- **Data Consistency**: Database transactions and conflict resolution for schedule modifications

## Frontend Architecture (React/Vite)

### Core Framework
- **React 19.1.0** with modern hooks and functional components
- **Vite** build tool for fast development and optimized production builds
- **TailwindCSS** for utility-first styling with custom design system
- **TypeScript-ready** configuration with ESLint for code quality

### State Management
- **Redux Toolkit (RTK)** for centralized state management
- **RTK Query** for efficient API data fetching and caching
- Normalized state structure for complex relational data
- Optimistic updates for better user experience

### UI/UX Design
- Professional medical-grade interface with accessibility considerations
- Responsive design optimized for desktop and tablet use
- Component library with standardized form inputs and styling utilities
- Dark/light mode support with system preference detection

### Key Libraries
- **React Router Dom** for client-side routing and navigation
- **React Hook Form** for efficient form handling and validation
- **Ant Design** components for complex UI elements
- **Framer Motion** for smooth animations and transitions
- **Chart.js/Recharts** for data visualization and reporting
- **React-PDF** for document generation and viewing

### Data Visualization
- Interactive dashboards for medical data insights
- Calendar components for appointment scheduling
- PDF generation for reports, prescriptions, and medical records
- QR code generation for patient identification

## External Dependencies

### Backend Services
- **PostgreSQL Database** - Primary data storage with ACID compliance
- **Django Admin Interface** - Built-in administrative panel for system management
- **Email Services** - SMTP configuration for notifications and confirmations
- **File Storage** - Support for medical document and image uploads

### Frontend Integrations
- **PDF Generation Services** - html2canvas, jsPDF, and react-pdf for document creation
- **Date/Time Libraries** - date-fns, dayjs, and moment.js for temporal data handling
- **Icon Libraries** - Heroicons, Lucide React, and React Icons for comprehensive iconography
- **Development Tools** - Hot Module Replacement (HMR) with Vite for rapid development

### Authentication Flow
- JWT token-based authentication with refresh mechanism
- Cookie-based session management for enhanced security
- Cross-origin authentication support for development and production environments

### Deployment Considerations
- Environment-based configuration for development, staging, and production
- Docker-ready setup with proper security headers for production
- CORS configuration for frontend-backend communication
- SSL/TLS support with security middleware