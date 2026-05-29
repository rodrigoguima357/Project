# KALIRR Test Credentials

## Admin
- Email: admin@kalirr.com
- Password: admin123
- Role: admin

## Test User (created during testing)
- Email: testuser@kalirr.com
- Password: test1234

## Auth Endpoints
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET  /api/auth/me
- POST /api/auth/forgot-password (returns `demo_token` in response body)
- POST /api/auth/reset-password

## Notes
- JWT stored in httpOnly cookies (access_token, refresh_token)
- Forgot-password returns the token directly in the response (`demo_token`) for demo purposes
