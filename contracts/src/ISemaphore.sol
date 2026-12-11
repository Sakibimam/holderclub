// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// The subset of Semaphore v4 that HolderClub calls. Deployed on Base at 0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245.
interface ISemaphore {
    struct SemaphoreProof {
        uint256 merkleTreeDepth;
        uint256 merkleTreeRoot;
        uint256 nullifier;
        uint256 message;
        uint256 scope;
        uint256[8] points;
    }

    function createGroup(address admin, uint256 merkleTreeDuration) external returns (uint256);
    function addMember(uint256 groupId, uint256 identityCommitment) external;
    function removeMember(uint256 groupId, uint256 identityCommitment, uint256[] calldata merkleProofSiblings) external;
    function verifyProof(uint256 groupId, SemaphoreProof calldata proof) external view returns (bool);
}
