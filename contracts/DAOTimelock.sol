// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/governance/TimelockController.sol";

contract DAOTimelock is TimelockController {
    /**
     * @dev Constructor for the Timelock.
     * @param minDelay The minimum time (in seconds) between queuing and execution.
     * @param proposers List of addresses that can create proposals.
     * @param executors List of addresses that can execute proposals.
     * @param admin Admin address (usually the Governor or a multisig).
     */
    constructor(
        uint256 minDelay,
        address[] memory proposers,
        address[] memory executors,
        address admin
    ) TimelockController(minDelay, proposers, executors, admin) {}
}
