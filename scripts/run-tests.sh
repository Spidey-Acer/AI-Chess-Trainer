#!/bin/bash

# ChessMind AI Test Runner Script
# Comprehensive testing pipeline for local development

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions
print_header() {
    echo -e "${BLUE}============================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}============================================${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Parse command line arguments
SKIP_INSTALL=false
SKIP_LINT=false
SKIP_TYPE_CHECK=false
SKIP_UNIT=false
SKIP_E2E=false
COVERAGE=false
WATCH=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-install)
            SKIP_INSTALL=true
            shift
            ;;
        --skip-lint)
            SKIP_LINT=true
            shift
            ;;
        --skip-type-check)
            SKIP_TYPE_CHECK=true
            shift
            ;;
        --skip-unit)
            SKIP_UNIT=true
            shift
            ;;
        --skip-e2e)
            SKIP_E2E=true
            shift
            ;;
        --coverage)
            COVERAGE=true
            shift
            ;;
        --watch)
            WATCH=true
            shift
            ;;
        --help|-h)
            echo "ChessMind AI Test Runner"
            echo ""
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Options:"
            echo "  --skip-install     Skip dependency installation"
            echo "  --skip-lint        Skip linting"
            echo "  --skip-type-check  Skip type checking"
            echo "  --skip-unit        Skip unit tests"
            echo "  --skip-e2e         Skip E2E tests"
            echo "  --coverage         Generate coverage report"
            echo "  --watch            Run tests in watch mode"
            echo "  --help, -h         Show this help message"
            exit 0
            ;;
        *)
            print_error "Unknown option: $1"
            exit 1
            ;;
    esac
done

# Start testing pipeline
print_header "ChessMind AI Testing Pipeline"

# Step 1: Install dependencies
if [ "$SKIP_INSTALL" = false ]; then
    print_info "Installing dependencies..."
    if pnpm install --frozen-lockfile; then
        print_success "Dependencies installed"
    else
        print_error "Failed to install dependencies"
        exit 1
    fi
else
    print_warning "Skipping dependency installation"
fi

# Step 2: Linting
if [ "$SKIP_LINT" = false ]; then
    print_info "Running linting..."
    if pnpm lint; then
        print_success "Linting passed"
    else
        print_error "Linting failed"
        exit 1
    fi
else
    print_warning "Skipping linting"
fi

# Step 3: Type checking
if [ "$SKIP_TYPE_CHECK" = false ]; then
    print_info "Running type checking..."
    if pnpm type-check; then
        print_success "Type checking passed"
    else
        print_error "Type checking failed"
        exit 1
    fi
else
    print_warning "Skipping type checking"
fi

# Step 4: Unit and Integration tests
if [ "$SKIP_UNIT" = false ]; then
    print_info "Running unit and integration tests..."

    if [ "$WATCH" = true ]; then
        print_info "Starting tests in watch mode..."
        pnpm test:watch
        exit 0
    elif [ "$COVERAGE" = true ]; then
        print_info "Running tests with coverage..."
        if pnpm test:coverage; then
            print_success "Unit tests passed with coverage"
            print_info "Coverage report generated in ./coverage/"
        else
            print_error "Unit tests failed"
            exit 1
        fi
    else
        if pnpm test:unit; then
            print_success "Unit tests passed"
        else
            print_error "Unit tests failed"
            exit 1
        fi
    fi
else
    print_warning "Skipping unit tests"
fi

# Step 5: Build the application
print_info "Building application..."
if pnpm build; then
    print_success "Application built successfully"
else
    print_error "Build failed"
    exit 1
fi

# Step 6: E2E tests
if [ "$SKIP_E2E" = false ]; then
    print_info "Running E2E tests..."

    # Install Playwright browsers if needed
    if ! command -v playwright &> /dev/null; then
        print_info "Installing Playwright browsers..."
        pnpm playwright install
    fi

    if pnpm test:e2e; then
        print_success "E2E tests passed"
    else
        print_error "E2E tests failed"
        print_info "Check playwright-report/ for detailed results"
        exit 1
    fi
else
    print_warning "Skipping E2E tests"
fi

# Step 7: Security audit
print_info "Running security audit..."
if pnpm audit --audit-level moderate; then
    print_success "Security audit passed"
else
    print_warning "Security audit found issues (not failing build)"
fi

# Success!
print_header "All Tests Passed! 🎉"

# Print summary
echo ""
print_info "Test Summary:"
echo "  - Linting: $([ "$SKIP_LINT" = true ] && echo "Skipped" || echo "✅ Passed")"
echo "  - Type Check: $([ "$SKIP_TYPE_CHECK" = true ] && echo "Skipped" || echo "✅ Passed")"
echo "  - Unit Tests: $([ "$SKIP_UNIT" = true ] && echo "Skipped" || echo "✅ Passed")"
echo "  - Build: ✅ Passed"
echo "  - E2E Tests: $([ "$SKIP_E2E" = true ] && echo "Skipped" || echo "✅ Passed")"
echo "  - Security: ✅ Checked"

if [ "$COVERAGE" = true ]; then
    echo ""
    print_info "Coverage report: ./coverage/index.html"
fi

echo ""
print_success "Ready for deployment! 🚀"