// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// TEST ASSET for Base Sepolia only. It is not a Coinbase tokenized stock and carries no value.
/// Coinbase's B20 stock tokens do not exist on Base Sepolia, so this stands in for them with the same
/// share view HolderClub reads: 8 decimals and balanceOfUI (multiplier fixed at 1). Anyone may mint a small
/// amount, so a reviewer can join a test club without asking the deployer.
contract TestShareToken {
    uint256 public constant MAX_MINT = 100e8; // 100 test shares per call

    string public name;
    string public symbol;
    uint8 public constant decimals = 8;
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor(string memory name_, string memory symbol_) {
        name = name_;
        symbol = symbol_;
    }

    function balanceOfUI(address account) external view returns (uint256) {
        return balanceOf[account];
    }

    function mint(address to, uint256 amount) external {
        require(amount <= MAX_MINT, "test faucet: 100 shares per call");
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Transfer(address(0), to, amount);
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _move(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed != type(uint256).max) allowance[from][msg.sender] = allowed - amount;
        _move(from, to, amount);
        return true;
    }

    function _move(address from, address to, uint256 amount) internal {
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        emit Transfer(from, to, amount);
    }
}
