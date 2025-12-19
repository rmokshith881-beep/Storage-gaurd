# Admin Microservice

**Version:** 1.0.0  
**Purpose:** Dedicated microservice for administrative operations in the AgriHub platform

## Overview

This is a standalone Admin Microservice extracted from the main AgriHub backend. It handles all administrative operations including user management, approvals, invitations, and dashboard analytics.

## Features

### Core Admin Functionality
- ✅ User Management (Create, Read, Update, Delete)
- ✅ User Approval/Rejection Workflow
- ✅ Role-based Access Control (Admin, Super Admin)
- ✅ Multi-role User Invitations
- ✅ Dashboard & Analytics
- ✅ File Upload Management
- ✅ Email Notifications
- ✅ OTP Services

### Supported User Roles
1. **Farmers** - Agricultural producers
2. **Landowners** - Land lease management
3. **Vendors** - Agricultural suppliers
4. **Buyers** - Agricultural product buyers
5. **Agri-Copilots** - Field agents/advisors

## Architecture

```
Backend/
├── app/
│   ├── __init__.py          # FastAPI app initialization
│   ├── main.py              # Application entry point
│   ├── routers/
│   │   ├── admin_routes.py  # Admin endpoints
│   │   └── auth.py          # Authentication endpoints
│   ├── services/
│   │   ├── admin_service.py      # Admin business logic
│   │   ├── auth_service.py       # Auth services
│   │   ├── copilot_services.py   # User management services
│   │   ├── email_service.py      # Email notifications
│   │   └── notifications.py      # Notification service
│   ├── auth/
│   │   ├── auth.py          # Auth helpers
│   │   ├── otp_service.py   # OTP generation/validation
│   │   └── otp.py           # OTP utilities
│   ├── schemas/
│   │   ├── postgres_base.py        # SQLAlchemy models
│   │   └── postgres_base_models.py # Pydantic schemas
│   ├── connections/
│   │   ├── postgres_connection.py  # PostgreSQL connection
│   │   └── mongo_connection.py     # MongoDB connection (optional)
│   └── core/
│       ├── config.py        # Configuration
│       ├── security.py      # Security utilities
│       └── dependencies.py  # Dependency injection
├── uploads/                 # User uploaded files
├── .env                     # Environment variables
├── requirements.txt         # Python dependencies
├── Dockerfile              # Docker configuration
└── create_admin.py         # Admin user creation utility

```

## API Endpoints

### Admin Routes (`/admin`)

#### User Management
- `GET /admin/users` - List all users (paginated)
- `GET /admin/users/{user_id}` - Get user details
- `PUT /admin/users/{user_id}` - Update user
- `DELETE /admin/users/{user_id}` - Delete user
- `GET /admin/users/pending` - List pending approvals

#### Approval System
- `POST /admin/users/{user_id}/approve` - Approve user
- `POST /admin/users/{user_id}/reject` - Reject user
- `GET /admin/approvals/statistics` - Approval statistics

#### User Invitations
- `POST /admin/invite/farmer` - Invite farmer
- `POST /admin/invite/landowner` - Invite landowner
- `POST /admin/invite/vendor` - Invite vendor
- `POST /admin/invite/buyer` - Invite buyer
- `POST /admin/invite/agri-copilot` - Invite agri-copilot

#### Registration (Token-based)
- `POST /admin/register/farmer` - Complete farmer registration
- `POST /admin/register/landowner` - Complete landowner registration
- `POST /admin/register/vendor` - Complete vendor registration
- `POST /admin/register/buyer` - Complete buyer registration
- `POST /admin/register/agri-copilot` - Complete agri-copilot registration

#### Dashboard & Analytics
- `GET /admin/dashboard` - Admin dashboard data
- `GET /admin/statistics` - System statistics
- `GET /admin/users/export` - Export users to CSV

### Authentication Routes (`/auth`)
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `POST /auth/forgot-password` - Request password reset
- `POST /auth/reset-password` - Reset password with token
- `POST /auth/verify-otp` - Verify OTP

## Setup & Installation

### Prerequisites
- Python 3.11+
- PostgreSQL 14+
- MongoDB 6+ (optional)

### Environment Variables

Create a `.env` file in the Backend directory:

```env
# Server Configuration
HOST=0.0.0.0
PORT=8000
FRONTEND_URL=http://localhost:3000

# Database Configuration
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=agrihub_admin

# MongoDB (Optional)
MONGODB_URL=mongodb://localhost:27017
MONGODB_DB=agrihub

# JWT Configuration
SECRET_KEY=your-secret-key-here-change-this-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Email Configuration (SendGrid)
SENDGRID_API_KEY=your-sendgrid-api-key
FROM_EMAIL=noreply@agrihub.com
FROM_NAME=AgriHub Admin

# Security
ENABLE_CORS=true
ALLOWED_ORIGINS=http://localhost:3000,https://beta.agrihublife.ai
```

### Installation Steps

1. **Clone and Navigate**
```powershell
cd "c:\Users\Mani\OneDrive\Desktop\ADMIN MODULE\Backend"
```

2. **Create Virtual Environment**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

3. **Install Dependencies**
```powershell
pip install -r requirements.txt
```

4. **Setup Database**
```powershell
# Initialize database and create tables
python create_admin.py
```

5. **Run the Service**
```powershell
python -m app.main
```

The service will be available at `http://localhost:8000`

### API Documentation

Once running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Docker Deployment

### Build Image
```powershell
docker build -t agrihub-admin-microservice .
```

### Run Container
```powershell
docker run -d `
  -p 8000:8000 `
  --env-file .env `
  --name admin-service `
  agrihub-admin-microservice
```

### Docker Compose
```yaml
version: '3.8'

services:
  admin-api:
    build: ./Backend
    ports:
      - "8000:8000"
    environment:
      - DB_HOST=postgres
      - MONGODB_URL=mongodb://mongo:27017
    depends_on:
      - postgres
      - mongo
    volumes:
      - ./Backend/uploads:/app/uploads

  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: agrihub_admin
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  mongo:
    image: mongo:6
    volumes:
      - mongo_data:/data/db

volumes:
  postgres_data:
  mongo_data:
```

## Testing

### Run Tests
```powershell
# Admin approval tests
python test_api_approval.py

# Frontend integration tests
python test_frontend_approval.py

# Agri-copilot integrity tests
python test_agri_copilot_integrity.py
```

## Database Schema

### Key Tables
- `users` - Base user information
- `admins` - Admin-specific data
- `farmers` - Farmer profiles
- `landowners` - Landowner profiles
- `vendors` - Vendor profiles
- `buyers` - Buyer profiles
- `agri_copilots` - Agri-copilot profiles

### User Lifecycle
1. **Invitation** - Admin sends invitation email
2. **Registration** - User completes registration via token
3. **Pending** - User awaits admin approval
4. **Approved/Rejected** - Admin reviews and decides
5. **Active** - User can access the system

## Security Features

- ✅ JWT-based authentication
- ✅ Password hashing (bcrypt)
- ✅ Role-based access control
- ✅ Token expiration
- ✅ CORS protection
- ✅ SQL injection prevention (SQLAlchemy ORM)
- ✅ Input validation (Pydantic)

## Monitoring & Logging

Logs are written to console with structured logging:
- 🚀 Startup events
- ✅ Successful operations
- ❌ Error conditions
- ⚠️ Warning messages

## Integration with Frontend

### Frontend URL Configuration
The microservice expects the frontend to handle these routes:
- `/admin/register/farmer?token={token}`
- `/admin/register/landowner?token={token}`
- `/admin/register/vendor?token={token}`
- `/admin/register/buyer?token={token}`
- `/admin/register/agri-copilot?token={token}`

### CORS Configuration
Ensure frontend URL is in `ALLOWED_ORIGINS` in `.env`

## Production Considerations

### Performance
- Use PostgreSQL connection pooling
- Enable Redis caching for session management
- Set up CDN for uploaded files

### Scalability
- Deploy multiple instances behind load balancer
- Use managed database services (AWS RDS, Azure Database)
- Implement rate limiting

### Security
- Use HTTPS in production
- Rotate JWT secrets regularly
- Implement API rate limiting
- Enable audit logging
- Use environment-specific secrets

### Monitoring
- Set up health check endpoint
- Monitor response times
- Track error rates
- Log all admin actions

## Troubleshooting

### Database Connection Issues
```powershell
# Test PostgreSQL connection
python -c "from app.connections.postgres_connection import test_connection; test_connection()"
```

### Import Errors
```powershell
# Verify Python path
python -c "import sys; print('\n'.join(sys.path))"
```

### Port Already in Use
```powershell
# Find and kill process using port 8000
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

## Migration Guide

### From Monolithic Backend
This microservice was extracted from a larger monolithic application. Key changes:
1. Removed AI/ML components
2. Removed irrigation, weather, and crop modules
3. Kept only admin and auth functionality
4. Cleaned dependencies to essential packages only

## Contributing

### Code Style
- Follow PEP 8
- Use type hints
- Write docstrings
- Add unit tests

### Commit Messages
```
feat: Add new admin endpoint
fix: Resolve approval workflow bug
docs: Update API documentation
refactor: Simplify user service
```

## License

Proprietary - AgriHub Platform

## Support

For issues or questions:
- Email: support@agrihub.com
- Documentation: https://docs.agrihub.com/admin-api

---

**Last Updated:** December 6, 2025  
**Maintained By:** AgriHub Development Team
