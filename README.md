# EVM Batch Sender

Simple yet powerful tool to send multiple transactions in batch on EVM-compatible chains.

## Project Overview

**EVM Batch Sender** is a lightweight tool designed to help users send native tokens or ERC-20 tokens to multiple addresses efficiently. This tool is especially useful for:

- Token airdrops
- Payroll / reward distribution
- Batch payments
- Community rewards
- Testing multiple wallets

## Goals

- Make batch sending on EVM chains fast and simple
- Support multiple popular EVM chains
- Provide both CLI and optional Web interface
- Include safety features (dry-run, confirmation, gas estimation)
- Keep the codebase clean and easy to maintain

## Key Features (MVP)

- Send native token (ETH, BNB, MATIC, etc.) to multiple addresses
- Send ERC-20 tokens in batch
- Import recipients from CSV file
- Support multiple chains (Ethereum, BSC, Polygon, Arbitrum, Base, etc.)
- Dry-run mode (simulate without sending)
- Gas price estimation and customization
- Transaction summary before execution
- Error handling and retry mechanism

## Future Enhancements

- Web dashboard (React / Next.js)
- NFT batch transfer support
- Scheduled / recurring batch sending
- Integration with AI agents (e.g. autonomous payout agent)
- Multi-wallet support
- Transaction history & export

## Tech Stack (Proposed)

| Layer          | Technology                  | Notes                              |
|----------------|-----------------------------|------------------------------------|
| Language       | TypeScript / Python         | Flexible                           |
| Blockchain     | viem / web3.py              | Modern & lightweight               |
| CLI            | Commander.js / argparse     | Simple command line interface      |
| Config         | .env + JSON                 | Easy configuration                 |
| UI (Optional)  | Next.js / React             | For non-technical users            |

## Project Structure (Proposed)

```
evm-batch-sender/
├── src/
│   ├── cli/
│   ├── core/
│   ├── utils/
│   └── chains/
├── scripts/
├── README.md
├── package.json / pyproject.toml
└── .env.example
```

## Why This Project?

Batch sending is a very common need in Web3, but most existing solutions are either:
- Too complex (heavy dashboards)
- Not flexible (only support one chain)
- Paid services

This tool aims to be **free, simple, and powerful** — perfect for developers, communities, and projects that need to distribute tokens regularly.

---

## Installation

```bash
npm install
npm run build
```

## Usage

### 1. Configure Environment

Copy `.env.example` to `.env` and fill in your private key:

```bash
cp .env.example .env
```

### 2. Prepare Recipients CSV

Create a CSV file with `address,amount` format (see `recipients.example.csv`):

```csv
address,amount
0x742d35Cc6634C0532925a3b844Bc454e4438f44e,0.01
0xAbCdEf1234567890AbCdEf1234567890AbCdEf12,0.025
```

### 3. Send Native Tokens

```bash
# Dry run (simulation)
node dist/cli/index.js send --chain polygon --file recipients.csv --dry-run

# Live send
node dist/cli/index.js send --chain polygon --file recipients.csv
```

### 4. Send ERC-20 Tokens

```bash
# Dry run
node dist/cli/index.js send --chain ethereum --file recipients.csv --token 0xTokenAddress --dry-run

# Live send
node dist/cli/index.js send --chain ethereum --file recipients.csv --token 0xTokenAddress
```

### 5. List Supported Chains

```bash
node dist/cli/index.js chains
```

### CLI Options

| Option | Description |
|--------|-------------|
| `-c, --chain <chain>` | Target chain (ethereum, bsc, polygon, arbitrum, base) |
| `-f, --file <path>` | Path to CSV file with recipients |
| `-t, --token <address>` | ERC-20 token contract address (omit for native token) |
| `-d, --dry-run` | Simulate transactions without sending |
| `--gas-limit <limit>` | Custom gas limit |
| `--max-retries <n>` | Max retries for failed transactions (default: 2) |

---

**Status:** MVP Complete  
**Built with:** Kiro.dev