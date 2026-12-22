# ApexChain Frontend Support

## Getting Help

If you need help with ApexChain Frontend, here are your options:

### Documentation
- **README.md** - Project overview, setup, and architecture
- **docs/API.md** - Complete API documentation
- **docs/STELLAR_INTEGRATION.md** - Stellar blockchain integration guide
- **docs/EXPORTS.md** - CSV and JSON export schemas for outages and payments
- **docs/CODEX_CONTEXT.md** - Development context and architecture
- **CONTRIBUTING.md** - Contribution guidelines

### Community
- **GitHub Issues** ([ApexChainx/ApexChainx-Frontend](https://github.com/ApexChainx/ApexChainx-Frontend/issues)) - Primary channel for bug reports and feature requests
- **GitHub Discussions** - Ask usage questions and share ideas
- **Discord** - Join our community server (link TBD)

### Where to Send What

- **Bug in the frontend UI or client behavior** - open a GitHub Issue with the
  reproduction details below.
- **Question about setup, configuration, or usage** - start a GitHub Discussion
  or check the documentation links above first.
- **Security vulnerability** - do **not** open a public issue. Follow the
  private reporting process in [SECURITY.md](./SECURITY.md).
- **Backend or smart-contract problem** - report it in the relevant repository
  when possible, and link the frontend issue if the UI is affected.

### Common Issues

#### Build fails
```bash
# Clear cache and reinstall
rm -rf node_modules .next
npm install
npm run build
```

#### Type errors
```bash
# Run TypeScript check
npx tsc --noEmit
```

#### Test failures
```bash
# Run tests with verbose output
npm run test -- --reporter=verbose
```

## What to Include in a Support Request

Clear details help maintainers reproduce and fix an issue faster. Please include:

1. **Summary** - one or two sentences describing what went wrong.
2. **Area affected** - for example outages, payments, config, webhooks, bulk
   import, settings, authentication, or the shared layout.
3. **Steps to reproduce** - exact clicks, URLs, or commands that trigger the
   problem.
4. **Expected vs actual behavior** - what you expected and what happened instead.
5. **Environment** - browser and version, operating system, Node.js version,
   branch or commit SHA, and whether you are running `npm run dev` or a
   production build.
6. **Evidence** - screenshots, console errors, network failures, or test output
   if available. Remove any sensitive values first.
7. **Configuration names only** - mention relevant `NEXT_PUBLIC_*` variable
   names if configuration may be involved. Never post tokens, private keys,
   passwords, or full `.env` contents.
8. **Related links** - the issue or pull request number if one already exists.

## Enterprise Support

For enterprise support, SLA guarantees, and dedicated assistance, contact the ApexChain team.

---

Built with ❤️ by the ApexChain team
