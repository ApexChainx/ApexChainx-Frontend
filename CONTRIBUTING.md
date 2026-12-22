# Contributing to ApexChain

First off, thank you for considering contributing to ApexChain! It's people like you that make ApexChain such a great tool for network operations teams.

## 🌊 Participating in Stellar Wave

ApexChain is part of the [Stellar Wave Program](https://www.drips.network/wave/stellar)! If you're here from the Wave:

1. **Browse Issues**: Look for issues tagged with `Stellar Wave`
2. **Apply to Work**: Comment on the issue you want to work on
3. **Get Assigned**: Wait for a maintainer to assign you
4. **Submit PR**: Create a pull request when ready

**Important**: Only one contributor per issue. First to apply and get assigned gets the work.

## 🤝 Ways to Contribute

There are many ways to contribute to ApexChain:

- **Report bugs** and issues
- **Suggest new features** or enhancements
- **Fix bugs** and implement features
- **Improve documentation**
- **Write tests** to increase coverage
- **Review pull requests**
- **Help answer questions** in discussions

## 🚀 Getting Started

### Prerequisites

**For Frontend (apexchainx-frontend):**
- Node.js 20.9+ (use `nvm use` to read `.nvmrc`)
- npm 9+
- Git
- Freighter wallet (for Stellar features)

**For Backend (apexchainx-backend):**
- Python 3.9 or higher
- pip and virtualenv
- Git

**For Smart Contracts (apexchainx-contracts):**
- Rust and Cargo
- Soroban CLI
- Stellar CLI

### Fork and Clone

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/ApexChainx-Frontend.git
   # or
   git clone https://github.com/YOUR_USERNAME/ApexChainx-Backend.git
   # or
   git clone https://github.com/YOUR_USERNAME/ApexChainx-Contracts.git
   ```
3. **Add upstream remote**:
   ```bash
   git remote add upstream https://github.com/ApexChainx/ApexChainx-Frontend.git
   ```

### Setup Development Environment

**Frontend:**
```bash
cd ApexChainx-Frontend
nvm use # uses the Node version pinned in .nvmrc (20.x)
npm install
cp .env.example .env.local
# Edit .env.local with your config
npm run dev
```

**Backend:**
```bash
cd ApexChainx-Backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your config
uvicorn main:app --reload
```

**Smart Contracts:**
```bash
cd ApexChainx-Contracts
# Install Soroban CLI if you haven't
cargo install --locked soroban-cli
# Build contracts
make build
# Run tests
make test
```

## 📝 Development Workflow

### 1. Create a Branch

Always create a new branch for your work:

```bash
git checkout -b feature/wallet-integration
# or
git checkout -b fix/payment-bug
# or
git checkout -b docs/stellar-guide
```

**Branch naming convention:**
- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation
- `test/description` - Adding tests
- `refactor/description` - Code refactoring

### 2. Make Your Changes

- Write clean, readable code
- Follow the project's code style (see below)
- Add tests for new functionality
- Update documentation as needed
- Keep commits focused and atomic

### Architecture Decision Records (ADRs)

For significant architectural decisions, add or update an ADR in `docs/adr/`. Use the MADR template format. ADRs are reviewed as part of pull requests and help maintain institutional context for future contributors.

### 3. Test Your Changes

**Frontend:**
```bash
npm run format:check
npm run test
npm run lint
npm run typecheck
```

Formatting standard (Issue #1151): two-space indentation, LF line endings,
UTF-8, no trailing whitespace outside Markdown, and a single final newline.
`npm run format` normalizes changed/untracked files; pass `-- --all` to format
the whole repository, or `-- <paths...>` to target specific files. The command
uses local Prettier when installed (matching `.prettierrc.json`) and otherwise
runs a zero-dependency fallback in `scripts/format.mjs`.

**Backend:**
```bash
pytest
pytest --cov=app --cov-report=html
black app/
flake8 app/
mypy app/
```

**Smart Contracts:**
```bash
cargo test
cargo clippy -- -D warnings
```

### 4. Commit Your Changes

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```bash
git commit -m "feat: add wallet balance display"
git commit -m "fix: resolve payment timeout issue"
git commit -m "docs: update stellar integration guide"
git commit -m "test: add unit tests for SLA calculator"
```

**Commit message format:**
```
<type>: <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, semicolons, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks
- `perf`: Performance improvements

### 5. Push and Create Pull Request

```bash
git push origin feature/wallet-integration
```

Then open a pull request on GitHub with:
- **Clear title** following conventional commit format
- **Description** of what you changed and why
- **Screenshots** (for UI changes)
- **Testing notes** (how you tested the changes)
- **Related issue**: `Closes #123` or `Fixes #456`

## 🎨 Code Style Guidelines

### Frontend (TypeScript/React)

- Use **TypeScript** for all new files
- Follow **React hooks** best practices
- Use **functional components** over class components
- Use **Tailwind CSS** for styling (no inline styles)
- Use **shadcn/ui** components when available
- **Extract reusable logic** into custom hooks
- **PropTypes or TypeScript interfaces** for all components
- **Formatting:** run `npm run format` before committing and verify with
  `npm run format:check` (see the formatting standard in the testing section)

### Modifying Services

The frontend's service layer (`src/services/`) acts as the **API boundary** between the frontend application and the backend API. All API communication must flow through these service modules - no direct API calls from components.

**Key References**:
- [docs/api-types.md](./docs/api-types.md) - Comprehensive type synchronization strategy and type safety rules
- [docs/API.md](./docs/API.md) - Complete backend API documentation with request/response schemas
- [docs/EXPORTS.md](./docs/EXPORTS.md) - CSV and JSON export schemas for outages and payments

#### Type Safety Rules for API Responses

**❌ BANNED: Type assertions on raw API responses**
Never use `as SomeType` casts to force TypeScript to accept raw API responses. This bypasses TypeScript's type checking and can lead to silent runtime failures when API shapes change.

```typescript
// ❌ NEVER DO THIS
const data = await api.get('/outages') as Outage[];
```

**✅ DO: Use typed generics**
Always use the API client's built-in generic support to let TypeScript enforce type safety at compile time:

```typescript
// ✅ Correct approach - TypeScript validates the response shape
const data = await api.get<Outage[]>('/outages');
```

#### Type Source of Truth
The backend (`apexchainx-backend`) owns the **canonical API contract**. Frontend types must mirror the backend's response shapes.

1. **Generated types (preferred)**: When the backend's OpenAPI spec is available, run `npm run codegen` to automatically generate types in `src/types/api.generated.ts`
2. **Manual sync (fallback)**: Until OpenAPI codegen is fully implemented, manually update types in `src/types/` when backend response shapes change
3. **CI enforcement**: The codegen-check.yml workflow automatically detects type drift between frontend and backend

#### Always Re-export Generated Types
Manual type files in `src/types/` should re-export from the generated types module to maintain consistency:

```typescript
// src/types/outages.ts
export type { components } from "./api.generated";
export type Outage = components["schemas"]["Outage"];
```

#### Checklist for Service Modifications
Before submitting any changes to service modules:
- [ ] All API responses use typed generics, never `as` type assertions
- [ ] Types match the current backend API schema (see [docs/API.md](./docs/API.md))
- [ ] Optional fields are correctly marked with `?`
- [ ] New fields are added to types before using them in components
- [ ] `npm run build` and `npm run type-check` pass with no errors
- [ ] `npm run codegen` has been run if backend schema changed

**Example:**
```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface WalletConnectProps {
  onConnect: (publicKey: string) => void;
}

export function WalletConnect({ onConnect }: WalletConnectProps) {
  const [connected, setConnected] = useState(false);
  
  // Component logic here
  
  return (
    <Button onClick={handleConnect}>
      {connected ? 'Disconnect' : 'Connect Wallet'}
    </Button>
  );
}
```

### Backend (Python/FastAPI)

- Follow **PEP 8** style guide
- Use **type hints** for all functions
- Write **docstrings** for all public functions
- Use **async/await** for I/O operations
- **Pydantic models** for request/response validation
- **Dependency injection** for services
- **Environment variables** for configuration

**Example:**
```python
from fastapi import APIRouter, Depends, HTTPException
from app.models.payment import PaymentCreate, PaymentResponse
from app.services.stellar.payment_service import PaymentService
from app.api.deps import get_current_user

router = APIRouter()

@router.post("/payments", response_model=PaymentResponse)
async def create_payment(
    payment: PaymentCreate,
    current_user = Depends(get_current_user)
) -> PaymentResponse:
    """
    Create a new payment transaction on Stellar network.
    
    Args:
        payment: Payment details including amount and destination
        current_user: Currently authenticated user
        
    Returns:
        PaymentResponse with transaction hash and status
        
    Raises:
        HTTPException: If payment creation fails
    """
    service = PaymentService()
    result = await service.create_payment(payment)
    return result
```

### Smart Contracts (Rust/Soroban)

- Follow **Rust best practices**
- **Document all public functions**
- Use **proper error handling**
- **Test all functions** thoroughly
- Keep **gas costs** in mind
- Use **clippy** for linting

**Example:**
```rust
#[contractimpl]
impl SLAContract {
    /// Calculate SLA result for an outage
    /// 
    /// # Arguments
    /// * `outage_id` - Unique identifier for the outage
    /// * `severity` - Severity level (Critical, High, Medium, Low)
    /// * `mttr_minutes` - Mean time to repair in minutes
    /// 
    /// # Returns
    /// SLAResult containing status and payment information
    pub fn calculate_sla(
        env: Env,
        outage_id: Symbol,
        severity: Severity,
        mttr_minutes: u32,
    ) -> SLAResult {
        // Implementation here
    }
}
```

## ✅ Pull Request Guidelines

### Before Submitting

- [ ] Code follows the style guidelines
- [ ] Self-review completed
- [ ] Tests added/updated and passing
- [ ] Documentation updated
- [ ] No console.log or print statements
- [ ] Environment variables in .env.example
- [ ] Breaking changes clearly documented

### PR Description Template

```markdown
## Description
Brief description of the changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issue
Closes #123

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] Tests pass locally

## Screenshots (if applicable)
[Add screenshots here]

## Additional Notes
Any additional information for reviewers
```

### For Stellar Wave Contributors

Include in your PR description:
- **Testnet transaction hashes** (for blockchain features)
- **Video/GIF** of feature working (for UI changes)
- **Performance metrics** (if relevant)
- **Time spent** on the issue (optional)

## 🧪 Testing Guidelines

### Frontend Tests

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

**Test structure:**
```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { WalletConnect } from './WalletConnect';

describe('WalletConnect', () => {
  it('should connect to Freighter wallet', async () => {
    render(<WalletConnect onConnect={jest.fn()} />);
    
    const button = screen.getByText('Connect Wallet');
    fireEvent.click(button);
    
    // Assertions here
  });
});
```

### Backend Tests

```bash
# Run all tests
pytest

# Run specific test file
pytest tests/test_payment_service.py

# Run with coverage
pytest --cov=app --cov-report=html
```

**Test structure:**
```python
import pytest
from app.services.stellar.payment_service import PaymentService

@pytest.mark.asyncio
async def test_create_payment():
    """Test payment creation on Stellar network"""
    service = PaymentService(network="testnet")
    
    result = await service.create_payment(
        source_secret="S...",
        destination="G...",
        amount="10.00"
    )
    
    assert result["status"] == "success"
    assert "tx_hash" in result
```

### Smart Contract Tests

```bash
# Run tests
cargo test

# Run with output
cargo test -- --nocapture
```

## 📚 Documentation Guidelines

- Use **clear, concise language**
- Include **code examples**
- Add **screenshots** for UI features
- Keep **up-to-date** with code changes
- **Link to related docs** where helpful
- Use **Markdown** for formatting

## 🔒 Security Guidelines

- **Never commit secrets** (API keys, private keys, passwords)
- Use **environment variables** for sensitive data
- Follow **principle of least privilege**
- **Validate all inputs**
- Use **prepared statements** for database queries
- **Sanitize user inputs**
- Keep **dependencies updated**


## 🐛 Reporting Bugs

Use the GitHub issue template and include:

- **Clear title** describing the bug
- **Steps to reproduce** the issue
- **Expected behavior**
- **Actual behavior**
- **Screenshots** (if applicable)
- **Environment details** (OS, browser, versions)
- **Error messages** (full stack trace if possible)
- **For Stellar issues**: Include network (testnet/mainnet) and transaction hash

## 💡 Suggesting Features

Use the GitHub issue template and include:

- **Clear title** describing the feature
- **Problem statement** (what problem does this solve?)
- **Proposed solution**
- **Alternative solutions** considered
- **Additional context** (mockups, examples, etc.)


## 📞 Getting Help

- **GitHub Issues**: For bugs and feature requests
- **Discord**: [Join our server] (link TBD)
- **Stellar Discord**: For Stellar-specific questions

## 📜 License

By contributing to ApexChain, you agree that your contributions will be licensed under the MIT License.

## 🙏 Thank You!

Your contributions make ApexChain better for everyone. We appreciate your time and effort!

---

**Happy coding! 🚀**
