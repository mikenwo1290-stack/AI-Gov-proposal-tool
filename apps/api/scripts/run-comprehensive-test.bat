@echo off
REM Test Runner for Comprehensive Workflow E2E Test
REM This script runs the comprehensive workflow test with proper environment setup

echo 🚀 Starting Comprehensive Workflow E2E Test...
echo ===============================================

REM Set environment variables for test
set NODE_ENV=test
if not defined API_URL set API_URL=http://localhost:3001
if not defined WEB_URL set WEB_URL=http://localhost:3000

echo 📋 Test Configuration:
echo    - API URL: %API_URL%
echo    - Web URL: %WEB_URL%
echo    - Test File: tests/e2e/comprehensive-workflow.spec.ts
echo    - Config File: playwright.config.ts
echo.

REM Run the specific test
echo 🔧 Executing Playwright test...
echo.

npx playwright test tests/e2e/comprehensive-workflow.spec.ts --config=playwright.config.ts --reporter=list,html

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✅ Comprehensive Workflow E2E Test completed successfully!
    echo 📊 Check test-results/ directory for detailed reports
) else (
    echo.
    echo ❌ Test execution failed with error code %ERRORLEVEL%
    echo.
    echo 🔍 Troubleshooting tips:
    echo    1. Ensure API server is running on port 3001
    echo    2. Ensure Web server is running on port 3000
    echo    3. Check database connection
    echo    4. Verify test fixtures exist
    echo    5. Check API authentication setup
    exit /b %ERRORLEVEL%
)
