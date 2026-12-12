// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console} from "forge-std/Script.sol";
import {HolderClub} from "../src/HolderClub.sol";
import {ISemaphore} from "../src/ISemaphore.sol";
import {TestShareToken} from "../src/testnet/TestShareToken.sol";

/// Base Sepolia: three labelled test share tokens, HolderClub on the real Semaphore v4, and the three opening
/// clubs with one perk and one neutral poll each (same texts as web/scripts/deploy.mts).
contract DeploySepolia is Script {
    ISemaphore constant SEMAPHORE = ISemaphore(0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245);
    uint256 constant MIN = 1_000_000; // 0.01 share, 8 decimals
    uint64 constant POLL_DAYS = 7;

    function run() external {
        require(block.chainid == 84532, "Base Sepolia only");
        require(address(SEMAPHORE).code.length > 0, "no Semaphore here");
        vm.startBroadcast(vm.envUint("DEPLOYER_PRIVATE_KEY"));

        HolderClub hc = new HolderClub(SEMAPHORE);
        console.log("HOLDERCLUB", address(hc));

        string[3] memory sym = ["tTSLA", "tNVDA", "tAAPL"];
        string[3] memory label = ["Test TSLA share token (Sepolia)", "Test NVDA share token (Sepolia)", "Test AAPL share token (Sepolia)"];
        string[3] memory question = [
            "Adding, holding or trimming this month?",
            "Holding through the next earnings report?",
            "Is Apple your largest tokenized position?"
        ];
        for (uint256 i = 0; i < 3; i++) {
            TestShareToken t = new TestShareToken(label[i], sym[i]);
            console.log(sym[i], address(t));
            hc.createClub(address(t), MIN, string.concat(sym[i], " Holders Club"));
            hc.addPerk(i, 25, string.concat("Seat at the ", sym[i], " holders research session"));
            string[] memory options = new string[](i == 0 || i == 1 ? 3 : 2);
            if (i == 0) {
                options[0] = "Adding";
                options[1] = "Holding";
                options[2] = "Trimming";
            } else if (i == 1) {
                options[0] = "Yes";
                options[1] = "No";
                options[2] = "Undecided";
            } else {
                options[0] = "Yes";
                options[1] = "No";
            }
            hc.openPoll(i, question[i], options, uint64(block.timestamp + POLL_DAYS * 1 days));
        }
        vm.stopBroadcast();
    }
}
