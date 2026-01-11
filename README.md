# Digital Health Wallet

A comprehensive health records management system that allows users to upload, store, retrieve, and share medical reports with vitals tracking over time. Built with React, Node.js, and SQLite.

## Features

- **User Authentication**: Secure registration and login with JWT tokens
- **Report Management**: Upload medical reports (PDF/Images) with metadata
- **Vitals Tracking**: Record and visualize health metrics over time
- **Report Sharing**: Share specific reports with doctors, family, or friends with read-only access
- **Advanced Search**: Filter reports by type, date range, and vital type
- **Charts & Analytics**: Interactive visualizations of vitals trends
- **Access Control**: Role-based permissions (Owner/Viewer)

## Tech Stack

### Frontend
- **React 18+** - UI framework
- **React Router v6** - Navigation
- **Axios** - API communication
- **Chart.js** with react-chartjs-2 - Data visualization
- **React Hook Form** - Form handling
- **date-fns** - Date formatting

### Backend
- **Node.js** with **Express.js** - REST API server
- **SQLite** with **better-sqlite3** - Database
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **Multer** - File upload handling
- **Morgan** - HTTP request logging

## Prerequisites

- Node.js 16+ and npm
- Git
- Modern web browser

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd 2care-ai
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create `.env` file (or copy from `.env.example`):

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRY=7d
DATABASE_PATH=./database/health_wallet.db
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads
FRONTEND_URL=http://localhost:3000
```

Initialize the database:

```bash
npm run init-db
```

Start the backend server:

```bash
npm run dev
```

Backend will run on `http://localhost:5000`

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
```

Create `.env` file (or copy from `.env.example`):

```env
REACT_APP_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm start
```

Frontend will open at `http://localhost:3000`

## Project Structure

```
2care-ai/
├── backend/
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── middleware/     # Auth, upload, error handling
│   │   ├── routes/         # API route definitions
│   │   ├── controllers/    # Business logic
│   │   ├── models/         # Database queries
│   │   ├── utils/          # Helper functions
│   │   └── server.js       # Entry point
│   ├── database/           # SQLite DB and schema
│   ├── uploads/            # Stored report files
│   ├── .env                # Environment variables
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable React components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API service layer
│   │   ├── context/        # React Context (Auth)
│   │   ├── App.jsx         # Main app with routing
│   │   └── index.jsx       # Entry point
│   ├── public/
│   ├── .env                # Environment variables
│   └── package.json
└── README.md
```

## API Documentation

### Authentication Endpoints

#### POST `/api/auth/register`
Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "full_name": "John Doe"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "user": { "id": 1, "email": "user@example.com", "full_name": "John Doe" },
  "token": "jwt_token_here"
}
```

#### POST `/api/auth/login`
Authenticate user and receive JWT token.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Report Endpoints

#### POST `/api/reports`
Upload a new medical report with file and metadata.

**Headers:** `Content-Type: multipart/form-data`, `Authorization: Bearer <token>`

**Form Data:**
- `file`: PDF or image file
- `title`: Report title
- `report_type`: One of "Blood Test", "X-Ray", "MRI", "Prescription", "Other"
- `report_date`: ISO date format (YYYY-MM-DD)
- `vitals`: JSON string of vitals array (optional)

#### GET `/api/reports`
Get all reports (owned + shared) with filtering.

**Query Parameters:**
- `report_type`: Filter by type
- `vital_type`: Filter by vital
- `start_date`, `end_date`: Date range
- `page`, `limit`: Pagination

#### GET `/api/reports/:id`
Get detailed information about a specific report.

#### GET `/api/reports/:id/download`
Download report file (PDF or image).

#### DELETE `/api/reports/:id`
Delete a report (owner only).

### Vitals Endpoints

#### GET `/api/vitals/types`
Get list of all vital types tracked by the user.

#### GET `/api/vitals/trends`
Get vitals data over time for charts.

**Query Parameters:**
- `vital_type`: Required - type of vital
- `start_date`, `end_date`: Optional date filters

### Sharing Endpoints

#### POST `/api/share`
Share a report with another user.

**Request:**
```json
{
  "report_id": 10,
  "shared_with_email": "doctor@example.com",
  "expires_at": "2026-02-11T00:00:00Z"
}
```

#### GET `/api/share/report/:reportId`
Get list of users a report is shared with.

#### DELETE `/api/share/:shareId`
Revoke shared access.

## Database Schema

### Users Table
- `id`: Primary key
- `email`: Unique email address
- `password_hash`: Bcrypt hashed password
- `full_name`: User's full name
- `created_at`: Timestamp

### Reports Table
- `id`: Primary key
- `user_id`: Foreign key to users
- `title`: Report title
- `report_type`: Type of report
- `file_path`: Relative path to stored file
- `file_type`: PDF or IMAGE
- `report_date`: Date of the medical report
- `uploaded_at`: Upload timestamp

### Vitals Table
- `id`: Primary key
- `report_id`: Foreign key to reports
- `vital_type`: Type of vital (e.g., "Blood Sugar")
- `value`: Numeric value
- `unit`: Unit of measurement
- `recorded_at`: When vital was measured

### Shared_Access Table
- `id`: Primary key
- `report_id`: Foreign key to reports
- `owner_id`: Foreign key to users (owner)
- `shared_with_user_id`: Foreign key to users (viewer)
- `access_type`: Type of access (default: 'read')
- `shared_at`: When access was granted
- `expires_at`: Optional expiration date

## Usage Guide

### 1. Register and Login
- Navigate to `/register` to create an account
- Login with your credentials

### 2. Upload a Report
- Click "Upload" in navigation or "Upload New Report" button
- Select a PDF or image file (max 10MB)
- Fill in report details (title, type, date)
- Optionally add vitals data
- Click "Upload Report"

### 3. View Reports
- Navigate to "Reports" to see all your reports
- Use filters to search by type, date, or vitals
- Click on a report to view details

### 4. Share a Report
- Open a report detail page
- Click "Share Report" button
- Enter the email of the person to share with
- Optionally set an expiration date
- Click "Share"

### 5. View Vitals Trends
- Navigate to "Vitals" in the navigation
- Select a vital type from the dropdown
- View interactive chart showing trends over time
- Use date filters to narrow the time range

## Security Features

- **JWT Authentication**: Stateless token-based auth with 7-day expiration
- **Password Hashing**: bcrypt with 10 salt rounds
- **Access Control**: Users can only access their own reports or shared reports
- **File Validation**: Type and size validation on uploads
- **CORS Protection**: Configured for specific frontend origin
- **Input Validation**: Server-side validation of all user inputs

## File Storage

- Files stored locally in `backend/uploads/<user_id>/`
- Each file has a unique UUID-based filename
- Maximum file size: 10MB
- Supported formats: PDF, JPG, PNG
- Files served through authenticated API endpoint

## Development

### Backend Development
```bash
cd backend
npm run dev  # Auto-restart with nodemon
```

### Frontend Development
```bash
cd frontend
npm start  # Hot reload enabled
```

### Database Management

View database:
```bash
sqlite3 backend/database/health_wallet.db
```

Reset database:
```bash
rm backend/database/health_wallet.db
npm run init-db
```

## Deployment Considerations

### Backend Deployment
- Set `NODE_ENV=production`
- Generate strong `JWT_SECRET` (32+ characters)
- Update `FRONTEND_URL` to production frontend URL
- Use process manager like PM2
- Set up reverse proxy with Nginx
- Configure SSL/HTTPS

### Frontend Deployment
- Build: `npm run build`
- Deploy `build/` directory to static hosting
- Update `REACT_APP_API_URL` to production backend URL
- Recommended platforms: Netlify, Vercel, Nginx

### Database in Production
- SQLite suitable for low-to-medium traffic
- Implement regular backups
- Consider migrating to PostgreSQL/MySQL for high traffic

## Future Enhancements

- Mobile app (iOS/Android)
- WhatsApp bot integration
- Email notifications
- Password reset functionality
- User profile editing
- Advanced analytics and insights
- Cloud storage (AWS S3, Google Cloud)
- OCR for extracting data from reports
- Multi-language support
- Dark mode

## License

MIT License

## Support

For issues or questions, please open an issue on GitHub.

---

Built with ❤️ using React, Node.js, and SQLite