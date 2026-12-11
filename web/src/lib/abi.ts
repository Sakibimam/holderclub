import { parseAbi } from "viem";

const proof = "(uint256 merkleTreeDepth, uint256 merkleTreeRoot, uint256 nullifier, uint256 message, uint256 scope, uint256[8] points)";

export const clubAbi = parseAbi([
  "function SEASON() view returns (uint256)",
  "function clubs() view returns ((address token, address host, uint256 minShares, uint256 groupId, uint256 members, string name)[])",
  "function perks() view returns ((uint256 clubId, uint256 supply, uint256 claimed, string title)[])",
  "function latestPosts(uint256 clubId, uint256 n) view returns ((uint256 at, string text)[])",
  "function roster(uint256 clubId) view returns (address[] wallets, uint256[] commitments, uint256 totalShares)",
  "function memberOf(uint256 clubId, address wallet) view returns (uint256 commitment, uint256 pending, uint64 joinedAt, uint64 leaf)",
  "function nullifierUsed(uint256) view returns (bool)",
  "function ticketPerk(bytes32) view returns (uint256)",
  "function ticketRedeemed(bytes32) view returns (bool)",
  "function postScope(uint256 clubId, uint256 day, uint256 slot) view returns (uint256)",
  "function claimScope(uint256 perkId) view returns (uint256)",
  "function createClub(address token, uint256 minShares, string name) returns (uint256)",
  "function join(uint256 clubId, uint256 commitment)",
  "function activate(uint256 clubId, address wallet)",
  "function evict(uint256 clubId, address wallet, uint256[] siblings)",
  `function post(uint256 clubId, uint256 slot, string text, ${proof} proof)`,
  "function addPerk(uint256 clubId, uint256 supply, string title) returns (uint256)",
  `function claim(uint256 perkId, bytes32 ticket, ${proof} proof)`,
  "function redeem(bytes32 secret)",
  "error NoSuchClub()",
  "error BadInput()",
  "error NotEnoughShares()",
  "error IdentityBound()",
  "error AlreadyMember()",
  "error NotReady()",
  "error NotMember()",
  "error StillHolding()",
  "error NotHost()",
  "error WrongScope()",
  "error WrongMessage()",
  "error NullifierSpent()",
  "error InvalidProof()",
  "error SoldOut()",
  "error TicketTaken()",
  "error BadTicket()",
  "error Semaphore__MerkleTreeRootIsExpired()",
  "error Semaphore__MerkleTreeRootIsNotPartOfTheGroup()",
]);

export const shareAbi = parseAbi([
  "function balanceOfUI(address) view returns (uint256)",
  "function uiMultiplier() view returns (uint256)",
]);

export const feedAbi = parseAbi([
  "function decimals() view returns (uint8)",
  "function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)",
]);

export const semaphoreAbi = parseAbi(["function getMerkleTreeRoot(uint256 groupId) view returns (uint256)"]);
