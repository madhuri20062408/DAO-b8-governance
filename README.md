# DAO Governance Smart Contract System

A robust Decentralized Autonomous Organization (DAO) governance system built with Solidity and OpenZeppelin Contracts. It features token-weighted voting, a time-locked execution mechanism, and a conceptual off-chain voting integration.

## Features

- **GOVToken**: ERC-20 token with voting and delegation capabilities (`ERC20Votes`, `ERC20Permit`).
- **DAOGovernor**: Advanced governance logic based on OpenZeppelin Governor extensions.
- **DAOTimelock**: Enforces a delay between proposal success and execution for security.
- **Treasury**: A simple asset vault governed by the DAO.
- **Off-chain Integration**: Hook for conceptual off-chain result attestation.
- **Dockerized Environment**: One-command setup for local node and testing.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or v20 recommended)
- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/)

## Setup High-level instructions

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file (see `.env.example`).

## Usage

### Local Development (Hardhat Node)

Start the local hardhat node:
```bash
npx hardhat node
```

In a new terminal, deploy the contracts:
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### Running Tests

Run the comprehensive test suite:
```bash
npx hardhat test
```

Generate a coverage report:
```bash
npx hardhat coverage
```

### Docker Setup (Mandatory for Evaluation)

Run everything (local node, tests, and deployment) in one command:
```bash
docker-compose up --build
```

## Contract Architecture

The system uses a modular architecture:
1. **GOVToken** tracks voting power.
2. **DAOGovernor** manages proposals and voting.
3. **DAOTimelock** acts as the owner of the **Treasury**.
4. Proposals are executed by the **DAOGovernor** via the **DAOTimelock**.

## Security Considerations

- **Access Control**: Role-based access control (RBAC) via `AccessControl` and `Ownable`.
- **Reentrancy**: Protected by the Governor's internal logic and state transitions.
- **Delay**: Timelock ensures community has time to react to malicious proposals.
- **Quorum**: Configurable quorum percentage ensures meaningful participation.

## License

MIT
