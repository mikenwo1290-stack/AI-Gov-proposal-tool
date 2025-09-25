# Test Runner for Comprehensive Workflow E2E Test
# This script runs the comprehensive workflow test with proper environment setup

Write-Host "🚀 Starting Comprehensive Workflow E2E Test..." -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Green

# Set environment variables for test
$env:NODE_ENV = "test"
if (-not $env:API_URL) { $env:API_URL = "http://localhost:3001" }
if (-not $env:WEB_URL) { $env:WEB_URL = "http://localhost:3000" }

Write-Host "📋 Test Configuration:" -ForegroundColor Cyan
Write-Host "   - API URL: $($env:API_URL)" -ForegroundColor White
Write-Host "   - Web URL: $($env:WEB_URL)" -ForegroundColor White
Write-Host "   - Test File: tests/e2e/comprehensive-workflow.spec.ts" -ForegroundColor White
Write-Host "   - Config File: playwright.config.ts" -ForegroundColor White
Write-Host ""

try {
    Write-Host "🔧 Executing Playwright test..." -ForegroundColor Yellow
    Write-Host ""
    
    # Run the specific test
    npx playwright test tests/e2e/comprehensive-workflow.spec.ts --config=playwright.config.ts --reporter=list,html
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Comprehensive Workflow E2E Test completed successfully!" -ForegroundColor Green
        Write-Host "📊 Check test-results/ directory for detailed reports" -ForegroundColor Cyan
    } else {
        throw "Test execution failed with exit code $LASTEXITCODE"
    }
} catch {
    Write-Host ""
    Write-Host "❌ Test execution failed:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host ""
    Write-Host "🔍 Troubleshooting tips:" -ForegroundColor Yellow
    Write-Host "   1. Ensure API server is running on port 3001" -ForegroundColor White
    Write-Host "   2. Ensure Web server is running on port 3000" -ForegroundColor White
    Write-Host "   3. Check database connection" -ForegroundColor White
    Write-Host "   4. Verify test fixtures exist" -ForegroundColor White
    Write-Host "   5. Check API authentication setup" -ForegroundColor White
    exit 1
}
