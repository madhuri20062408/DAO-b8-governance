# Test Report

## Summary

- **Total Tests**: 13
- **Passing**: 13
- **Failing**: 0
- **Line Coverage**: 89.29%

## Unit Tests Output

```text
  DAO Governance System
    GOVToken
      ✔ should have correct metadata (40ms)
      ✔ should track voting power
      ✔ should return correct nonces
    Treasury
      ✔ should be owned by Timelock
      ✔ should only allow owner (Timelock) to withdraw
      ✔ should return correct balance
    Governance Flow
      ✔ should create a proposal
      ✔ should allow voting and succeed
      ✔ should queue and execute a proposal
    Off-chain Voting Simulation
      ✔ should allow attester to submit off-chain result
    Emergency Pause
      ✔ should allow pauser to pause and prevent proposals
      ✔ should allow pauser to unpause and allow proposals again
      ✔ should reject pause from non-pauser

  13 passing (3s)
```

## Coverage Report

```text
------------------|----------|----------|----------|----------|----------------|
File              |  % Stmts | % Branch |  % Funcs |  % Lines |Uncovered Lines |
------------------|----------|----------|----------|----------|----------------|
 contracts\       |    88.89 |    68.75 |    86.96 |    89.29 |                |
  DAOGovernor.sol |       85 |    66.67 |    81.25 |       85 |    112,144,162 |
  DAOTimelock.sol |      100 |      100 |      100 |      100 |                |
  GOVToken.sol    |      100 |      100 |      100 |      100 |                |
  Treasury.sol    |      100 |       75 |      100 |      100 |                |
------------------|----------|----------|----------|----------|----------------|
All files         |    88.89 |    68.75 |    86.96 |    89.29 |                |
------------------|----------|----------|----------|----------|----------------|
```
