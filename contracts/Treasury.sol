// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract Treasury is Ownable {
    event FundsWithdrawn(address indexed recipient, uint256 amount);
    event FundsDeposited(address indexed sender, uint256 amount);

    constructor() Ownable(msg.sender) {}

    // Function to receive ETH
    receive() external payable {
        emit FundsDeposited(msg.sender, msg.value);
    }

    /**
     * @dev Withdraw funds from the treasury. Only callable by the owner (Timelock).
     */
    function withdrawFunds(address payable recipient, uint256 amount) public onlyOwner {
        require(address(this).balance >= amount, "Treasury: insufficient balance");
        recipient.transfer(amount);
        emit FundsWithdrawn(recipient, amount);
    }

    function getBalance() public view returns (uint256) {
        return address(this).balance;
    }
}
