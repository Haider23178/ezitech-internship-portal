Ezitech Internship Application System

A React-based internship application portal built with React.js and Supabase. The portal allows applicants to submit internship applications through a multi-step form, upload PDF resumes, securely store application information, and track their application status through a personal dashboard.

1. Technologies Used

- React.js
- JavaScript
- HTML
- CSS
- Yup (Form Validation)
- Supabase
- PostgreSQL
- Supabase Authentication
- Supabase Storage
- Supabase Edge Functions
- Node.js
- Git and GitHub

2. Project Features

- Multi-step application form
- Personal information section
- Education details section
- Resume upload section
- Progress bar
- Client-side form validation using Yup
- PDF resume validation
- Maximum resume file size of 5MB
- Application submission through Supabase Edge Function
- Private resume storage
- Application data saved in Supabase
- Resume metadata stored in database
- Submission success message
- Duplicate email protection
- IP-based submission rate-limiting mechanism
- Applicant login using email and password
- Applicant dashboard
- Application status badge
- Application status timeline
- Applicant profile editing
- Automatic status-log entry after profile updates
- Logout functionality
- Protected dashboard requiring authentication

3. Database Design

The Supabase database contains the following main tables:

Applicants

Stores applicant information:

- Applicant ID
- User ID
- Full Name
- Email
- Phone
- University
- Degree
- Resume URL
- Application Status
- Created At

Resumes

Stores resume file metadata:

- Resume ID
- Applicant ID
- File Name
- Storage Path
- Uploaded At

Status Logs

Stores application status history and profile update activity:

- Log ID
- Applicant ID
- Previous Status
- New Status
- Changed By
- Changed At

Submission Rate Limits

Stores hashed IP identifiers and submission timestamps to support rate limiting.

4. Entity Relationship Diagram (ERD)

Applicants
    |
    | 1:M
    |
   +----+----+
   |         |
 Resumes  Status Logs

- One applicant can have multiple resume records.
- One applicant can have multiple status history records.

5. Supabase Storage

A private Storage bucket named "resumes" stores applicant resume PDF files.

Resume files are uploaded through the Supabase Edge Function during application submission.

The bucket is private to help protect applicant documents.

6. Application Submission

The application form guides applicants through three steps:

1. Personal Information
2. Education Details
3. Resume Upload

After completing the form, applicants submit their information.

The Supabase Edge Function:

- Processes application submissions.
- Validates submission-related conditions.
- Inserts applicant information into the database.
- Uploads the resume PDF to private Supabase Storage.
- Saves resume metadata.
- Returns a success response to the React application.

7. Applicant Authentication

Supabase Authentication is used for applicant login.

Features include:

- Email and password authentication.
- Secure login through Supabase.
- Authentication state management.
- Logout functionality.
- Protected applicant dashboard.
- Applicant-specific data access.

Applicants must log in before accessing their dashboard.

8. Applicant Dashboard and Status Tracking

The applicant dashboard allows authenticated applicants to view and manage their application information.

Dashboard features include:

- View applicant details.
- View application status.
- Status badge displaying Pending, Approved, or Rejected.
- Application status timeline.
- Edit applicant profile.
- Update full name, phone, university, and degree.
- Save profile changes to Supabase.

Status Timeline

The dashboard retrieves status history from the "status_logs" table and displays entries chronologically.

A database trigger automatically creates a status-log entry when an applicant updates their profile.

The application status remains unchanged during a profile update.

9. Security

Security features implemented include:

- Row Level Security (RLS).
- Private resume Storage bucket.
- Supabase Authentication.
- Applicant-specific database access.
- Protected applicant dashboard.
- Supabase Edge Function for application submission.
- Service-role key restricted to the server-side Edge Function.
- Duplicate email protection.
- IP-based rate-limiting mechanism.
- PDF file validation.
- Maximum file size validation.
- Restricted applicant profile update permissions.

The Supabase service-role key must never be exposed in the React frontend or committed to GitHub.

10. Rate Limiting

A database-based rate-limiting mechanism is implemented to restrict submission attempts.

The system is designed to allow a maximum of three submission attempts per IP address within one hour.

IP addresses are hashed before being stored in the rate-limit table.

11. Sample Data

A Node.js script generates sample applicant records.

Script location:

"scripts/seedApplicants.js"

Run the script using:

node scripts/seedApplicants.js

The script uses local environment variables.

Never upload environment files containing secret keys to GitHub.

12. Project Structure

internship-portal/
│
├── public/
│
├── src/
│   ├── pages/
│   │   ├── Dashboard.js
│   │   └── Login.js
│   │
│   ├── ApplicationForm.js
│   ├── App.js
│   ├── App.css
│   └── supabaseClient.js
│
├── scripts/
│   └── seedApplicants.js
│
├── supabase/
│   ├── functions/
│   │   └── submit-application/
│   │       └── index.ts
│   ├── schema.sql
│   └── policies.sql
│
├── .gitignore
├── package.json
└── README.md

13. Local Setup

1. Install Node.js.
2. Clone the repository.
3. Open the project folder in VS Code.
4. Install dependencies:

npm install

5. Configure the required local environment variables.
6. Start the React application:

npm start

The application normally runs at:

"http://localhost:3000"

14. Task Deliverables

Task 1: Database Design and Supabase Configuration

- Supabase database schema.
- Applicants, resumes, and status logs tables.
- Row Level Security configuration.
- Private resumes Storage bucket.
- Sample applicant data.
- SQL schema and policy files.

Task 2: Multi-Step Application Form

- Three-step application form.
- Progress bar.
- Personal information.
- Education details.
- Resume PDF upload.
- Yup validation.
- Supabase Edge Function integration.
- Applicant information saved to database.
- Resume uploaded to private Storage.
- Resume metadata saved in database.
- Submission success message.

Task 3: Applicant Dashboard and Status Tracking

- Supabase email/password authentication.
- Applicant-specific dashboard.
- Application status badge.
- Application status timeline.
- Applicant profile editing.
- Updated applicant details saved to Supabase.
- Automatic status-log entry after profile updates.
- Logout functionality.
- Protected dashboard access.

15. Security Note

Never commit the following to GitHub:

- ".env"
- ".env.local"
- ".env.seed"
- Supabase service-role keys
- Passwords
- Private credentials

Always keep sensitive credentials in secure environment variables.

Task 4 – Admin Console with Filters, CSV Export, and Email Alerts

The Admin Console allows authorized administrators to manage internship applications.

Features Implemented

- Admin Authentication: Secure admin login with role-based access.
- Protected Dashboard: Only users with the admin role can access the admin dashboard.
- Application Management: Admin can view all submitted internship applications.
- Status Filters: Applications can be filtered by Pending, Approved, and Rejected status.
- Date Filters: Admin can filter applications by application date.
- Status Updates: Admin can change an applicant's status.
- Status Logs: Every status change is recorded in the Supabase database.
- CSV Export: Admin can download filtered application records as a CSV file.
- Email Notifications: A mock email notification is generated when an application status changes. The notification details appear in the browser console.

Technologies Used

React.js, JavaScript, Supabase Authentication, Supabase PostgreSQL, and CSV Export.