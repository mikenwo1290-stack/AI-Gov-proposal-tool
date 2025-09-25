# Authentication & Authorization System

This document describes the authentication and authorization system implemented for the Gov Proposal AI application.

## Overview

The system uses NextAuth.js with email magic links for authentication and implements role-based access control (RBAC) with three user roles: admin, editor, and viewer.

## Authentication Flow

### 1. Email Magic Links
- Users sign in by entering their email address
- A magic link is sent to their email
- Clicking the link authenticates the user
- No passwords required - secure and user-friendly

### 2. Session Management
- Sessions are stored in the database using Prisma adapter
- JWT tokens are generated for API authentication
- Sessions persist across browser sessions

## User Roles & Permissions

### Admin Role
- **Full system access**
- Upload and manage templates
- Create and manage instruction sets
- Create and edit proposals
- Upload documents
- Manage users and roles
- View all content

### Editor Role
- **Content creation and editing**
- Create and edit proposals
- Upload documents
- View templates and instruction sets
- View all content
- Cannot manage templates or instruction sets

### Viewer Role
- **Read-only access**
- View proposals
- View templates
- View instruction sets
- View documents
- Cannot create or edit content

## API Authentication

### JWT Token System
- Frontend generates JWT tokens for API calls
- Tokens include user ID, email, and role
- Tokens expire after 24 hours
- API endpoints validate tokens and enforce role-based access

### RBAC Middleware
The API includes comprehensive middleware for role-based access control:

```typescript
// Require specific roles
app.post('/api/templates', authenticateJWT, requireAdmin, upload.single('file'), createTemplate)
app.post('/api/draft', authenticateJWT, requireEditor, createDraft)
app.get('/api/proposals', authenticateJWT, requireViewer, getProposals)
```

### Middleware Functions
- `authenticateJWT`: Validates JWT tokens
- `requireAdmin`: Requires admin role
- `requireEditor`: Requires editor or admin role
- `requireViewer`: Requires any authenticated role
- `optionalAuth`: Optional authentication (doesn't fail if no token)

## Database Integration

### User Model Extensions
The system extends the NextAuth user model to include roles:

```typescript
interface User {
  id: string
  email: string
  role: 'admin' | 'editor' | 'viewer'
  createdAt: Date
  updatedAt: Date
}
```

### CreatedBy Fields
All major entities now track the creating user:
- Documents: `ownerId`
- Templates: `createdBy`
- Proposals: `createdBy`
- Instruction Sets: `createdBy`

## Frontend Integration

### Session Provider
The app is wrapped with NextAuth's SessionProvider for authentication state management.

### Authentication Hook
Custom hook for getting API tokens:

```typescript
const { token, isLoading, isAuthenticated, user } = useAuthToken()
```

### API Client Updates
All API functions now accept an optional token parameter for authentication:

```typescript
const templates = await templateApi.getTemplates(token)
const result = await documentApi.uploadDocuments(files, token)
```

### UI Components
- Navigation shows user email and role
- Role-based UI elements (admin-only sections)
- Authentication state indicators
- Sign in/out functionality

## Security Features

### 1. Token Security
- JWT tokens signed with secret key
- Tokens include expiration time
- Secure token transmission via Authorization header

### 2. Role Validation
- Server-side role validation on all protected endpoints
- Frontend role checks for UI elements
- Consistent permission enforcement

### 3. Session Security
- Secure session storage in database
- Session invalidation on sign out
- Magic link expiration (24 hours)

## Configuration

### Environment Variables

#### Web App (.env.local)
```bash
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret-key-here

# Email Configuration
EMAIL_SERVER_HOST=smtp.gmail.com
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER=your-email@gmail.com
EMAIL_SERVER_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourdomain.com

# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001
```

#### API (.env)
```bash
JWT_SECRET=your-jwt-secret-key-here
DATABASE_URL="postgresql://username:password@localhost:5432/gov_proposal_ai"
```

## User Management

### Admin Interface
Admins can access the user management interface at `/admin/users` to:
- View all users and their roles
- Add new users
- Update user roles
- Delete users
- View role permissions

### Role Assignment
- New users default to 'viewer' role
- Only admins can change user roles
- Role changes take effect immediately

## API Endpoints

### Authentication Endpoints
- `POST /api/auth/token` - Generate JWT token
- `GET /api/auth/verify` - Verify JWT token

### Protected Endpoints
All API endpoints now require authentication and appropriate roles:

#### Document Management (Viewer+)
- `POST /api/upload` - Upload documents
- `GET /api/documents` - List documents
- `POST /api/ingest/:id` - Ingest document

#### Template Management
- `GET /api/templates` - List templates (Viewer+)
- `POST /api/templates` - Create template (Admin only)

#### Instruction Sets
- `GET /api/instructions` - List instruction sets (Viewer+)
- `POST /api/instructions` - Create instruction set (Admin only)

#### Proposal Management
- `POST /api/draft` - Generate proposal draft (Editor+)
- `POST /api/finalize/:id` - Finalize proposal (Editor+)
- `GET /api/proposals` - List proposals (Viewer+)

## Error Handling

### Authentication Errors
- 401 Unauthorized: No token or invalid token
- 403 Forbidden: Valid token but insufficient permissions

### User Feedback
- Clear error messages for authentication failures
- Role-based UI elements show/hide appropriately
- Loading states during authentication

## Development Setup

### 1. Install Dependencies
```bash
# Web app
cd apps/web
pnpm install

# API
cd apps/api
pnpm install
```

### 2. Configure Environment
Copy the example environment files and configure:
- Email server settings for magic links
- JWT secrets
- Database connection

### 3. Database Setup
Ensure your Prisma schema includes the NextAuth tables and role extensions.

### 4. Start Development Servers
```bash
# Terminal 1 - API
cd apps/api
pnpm dev

# Terminal 2 - Web
cd apps/web
pnpm dev
```

## Testing Authentication

### 1. Sign In Flow
1. Navigate to `/auth/signin`
2. Enter email address
3. Check email for magic link
4. Click link to authenticate

### 2. Role Testing
1. Sign in with different role users
2. Verify UI elements show/hide based on role
3. Test API endpoints with different roles
4. Confirm permission enforcement

### 3. Admin Functions
1. Sign in as admin user
2. Access `/admin/users` page
3. Test user management functions
4. Verify role changes take effect

## Security Considerations

### Production Deployment
- Use strong, unique secrets for JWT and NextAuth
- Configure proper email server with authentication
- Use HTTPS for all authentication flows
- Implement rate limiting on auth endpoints
- Regular security audits and updates

### Email Security
- Use app-specific passwords for email
- Consider using dedicated email service (SendGrid, etc.)
- Implement email verification for new accounts
- Monitor for suspicious authentication attempts

This authentication system provides a secure, user-friendly way to manage access to the Gov Proposal AI application while maintaining clear role-based permissions throughout the system.
