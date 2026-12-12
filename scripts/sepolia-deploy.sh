#!/usr/bin/env bash
# Deploys the test share tokens, HolderClub (real Semaphore v4) and the three opening clubs to Base Sepolia,
# then writes .progress/sepolia-addresses.json. RPC=http://127.0.0.1:8563 runs it on an anvil fork instead.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/foundry-1.10.1:$PATH"
RPC="${RPC:-https://sepolia.base.org}"
set -a; . ./.env; set +a
mkdir -p .progress
cd contracts
forge script script/DeploySepolia.s.sol --rpc-url "$RPC" --broadcast --slow 2>&1 | tee /tmp/sepolia-deploy.log
J=broadcast/DeploySepolia.s.sol/84532/run-latest.json
jq '{holderclub: ([.transactions[]|select(.contractName=="HolderClub")][0].contractAddress),
     tokens: [.transactions[]|select(.contractName=="TestShareToken")|.contractAddress],
     deployTxs: [.transactions[]|{contractName,function,hash}]}' "$J" > ../.progress/sepolia-addresses.json
cat ../.progress/sepolia-addresses.json
