# PowerShell script to set up environment variables
# Run this script to create your .env file

Write-Host "Setting up environment variables for Somalia Attendance System" -ForegroundColor Green

# Check if .env already exists
if (Test-Path ".env") {
    Write-Host ".env file already exists. Backing up to .env.backup" -ForegroundColor Yellow
    Copy-Item ".env" ".env.backup"
}

# Create .env file
Write-Host "Creating .env file..." -ForegroundColor Blue

$envContent = @"
# Supabase Configuration
# Replace these with your actual Supabase project credentials

# Your Supabase project URL
VITE_SUPABASE_URL=your_supabase_project_url_here

# Your Supabase anonymous key  
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
"@

$envContent | Out-File -FilePath ".env" -Encoding UTF8

Write-Host "✅ .env file created successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Edit .env file and add your Supabase credentials" -ForegroundColor White
Write-Host "2. Get your credentials from: https://supabase.com/dashboard" -ForegroundColor White
Write-Host "3. Run 'npm run dev' to start the development server" -ForegroundColor White
Write-Host ""
Write-Host "⚠️  IMPORTANT: Never commit .env file to version control!" -ForegroundColor Red
