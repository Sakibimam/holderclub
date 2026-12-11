// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {HolderClub} from "../src/HolderClub.sol";
import {ISemaphore} from "../src/ISemaphore.sol";

interface IB20 {
    function balanceOf(address) external view returns (uint256);
    function balanceOfUI(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
}

/// Fork of Base mainnet: real B20 stock tokens, the deployed Semaphore v4 and real zero knowledge proofs.
/// Shares come from the Aerodrome pools that hold them.
contract HolderClubForkTest is Test {
    ISemaphore constant SEMAPHORE = ISemaphore(0xC10E5102A2Cc077BE3B9740Fc0Ad7e27Ff8E0245);
    IB20 constant TSLA = IB20(0xb2000000000000000000001e800a7f5189430cD0);
    IB20 constant AAPL = IB20(0xb200000000000000000000C2e324d24d7eEcd1fb);
    address constant TSLA_POOL = 0x7A33000372f3F028f074182CCb9d16cBEEfBF920;
    address constant AAPL_POOL = 0xF5FCB9CDAFcE67d50AfEf298F88E709d2B946BA6;
    uint256 constant MIN = 1e6; // 0.01 share, 8 decimals
    uint256 constant FORK_BLOCK = 68868433;

    HolderClub hc;
    uint256 club;
    address host = makeAddr("holderclub.host");
    address alice = makeAddr("holderclub.alice");
    address bob = makeAddr("holderclub.bob");
    address relayer = makeAddr("holderclub.relayer");

    function setUp() public {
        // A pinned block makes every run identical and lets Foundry serve repeat runs from its fork cache.
        vm.createSelectFork(vm.envOr("BASE_RPC_URL", string("https://mainnet.base.org")), FORK_BLOCK);
        hc = new HolderClub(SEMAPHORE);
        vm.prank(host);
        club = hc.createClub(address(TSLA), MIN, "TSLAc holders");
        _fund(TSLA, TSLA_POOL, alice, 2e6);
        _fund(TSLA, TSLA_POOL, bob, 3e6);
    }

    function test_member_posts_through_a_relayer() public {
        _member(alice, "alice-secret");
        _member(bob, "bob-secret");
        ISemaphore.SemaphoreProof memory p = _postProof("alice-secret", "Delivery numbers look soft.", 0);
        vm.prank(relayer);
        hc.post(club, 0, "Delivery numbers look soft.", p);

        HolderClub.Post[] memory posts = hc.latestPosts(club, 10);
        assertEq(posts.length, 1);
        assertEq(posts[0].text, "Delivery numbers look soft.");
        (address[] memory wallets,, uint256 total) = hc.roster(club);
        assertEq(wallets.length, 2);
        assertEq(total, 5e6);
        assertEq(hc.clubs()[club].members, 2);
    }

    function test_join_needs_shares_and_activation_needs_season() public {
        address carol = makeAddr("holderclub.carol");
        uint256 c = _commitment("carol-secret");
        vm.prank(carol);
        vm.expectRevert(HolderClub.NotEnoughShares.selector);
        hc.join(club, c);

        vm.prank(alice);
        hc.join(club, c);
        vm.expectRevert(HolderClub.NotReady.selector);
        hc.activate(club, alice);

        // shares gone before activation: no membership
        vm.prank(alice);
        TSLA.transfer(carol, 2e6);
        skip(61);
        vm.expectRevert(HolderClub.NotEnoughShares.selector);
        hc.activate(club, alice);
    }

    function test_proof_is_bound_to_text_slot_and_membership() public {
        _member(alice, "alice-secret");
        _member(bob, "bob-secret");
        ISemaphore.SemaphoreProof memory p = _postProof("alice-secret", "original", 0);

        vm.expectRevert(HolderClub.WrongMessage.selector);
        hc.post(club, 0, "tampered", p);
        vm.expectRevert(HolderClub.WrongScope.selector);
        hc.post(club, 1, "original", p);

        hc.post(club, 0, "original", p);
        vm.expectRevert(HolderClub.NullifierSpent.selector);
        hc.post(club, 0, "original", p);

        // a forged proof does not verify
        ISemaphore.SemaphoreProof memory forged = _postProof("bob-secret", "forged", 0);
        forged.nullifier += 1;
        vm.expectRevert();
        hc.post(club, 0, "forged", forged);

        // an identity outside the club has no root the club knows
        uint256[] memory outsiders = new uint256[](2);
        outsiders[0] = _commitment("alice-secret");
        outsiders[1] = _commitment("mallory-secret");
        ISemaphore.SemaphoreProof memory m =
            _proof("mallory-secret", uint256(keccak256("hi")), hc.postScope(club, block.timestamp / 1 days, 0), outsiders);
        vm.expectRevert(ISemaphore_RootUnknown);
        hc.post(club, 0, "hi", m);
    }

    function test_membership_ends_when_shares_leave() public {
        _member(alice, "alice-secret");
        _member(bob, "bob-secret");
        uint256[] memory siblings = _siblings(0);
        vm.expectRevert(HolderClub.StillHolding.selector);
        hc.evict(club, alice, siblings);

        ISemaphore.SemaphoreProof memory stale = _postProof("alice-secret", "from before", 0);
        vm.prank(alice);
        TSLA.transfer(bob, 2e6);
        vm.prank(relayer);
        hc.evict(club, alice, siblings);
        assertEq(hc.clubs()[club].members, 1);

        skip(121); // past ROOT_TTL
        vm.expectRevert(ISemaphore_RootExpired);
        hc.post(club, 0, "from before", stale);

        // the remaining member still proves against the new tree
        hc.post(club, 0, "still here", _postProof("bob-secret", "still here", 0));

        // coming back keeps the same identity, so spent actions stay spent
        vm.prank(bob);
        TSLA.transfer(alice, 2e6);
        uint256 other = _commitment("alice-second-identity");
        vm.prank(alice);
        vm.expectRevert(HolderClub.IdentityBound.selector);
        hc.join(club, other);
        _member(alice, "alice-secret");
        hc.post(club, 1, "back", _postProof("alice-secret", "back", 1));
    }

    function test_one_perk_claim_per_member_and_one_redemption_per_ticket() public {
        _member(alice, "alice-secret");
        _member(bob, "bob-secret");
        vm.expectRevert(HolderClub.NotHost.selector);
        hc.addPerk(club, 2, "Research session seat");
        vm.prank(host);
        uint256 perk = hc.addPerk(club, 2, "Research session seat");

        bytes32 secret = keccak256("alice ticket");
        bytes32 ticket = keccak256(abi.encodePacked(secret));
        _claim(perk, ticket, "alice-secret");
        assertEq(hc.ticketPerk(ticket), perk + 1);

        bytes32 second = keccak256("alice again");
        ISemaphore.SemaphoreProof memory p =
            _proof("alice-secret", uint256(second), hc.claimScope(perk), _commitments());
        vm.expectRevert(HolderClub.NullifierSpent.selector);
        hc.claim(perk, second, p);

        _claim(perk, keccak256("bob ticket"), "bob-secret");
        vm.expectRevert(HolderClub.SoldOut.selector);
        hc.claim(perk, second, p);

        vm.expectRevert(HolderClub.NotHost.selector);
        hc.redeem(secret);
        vm.prank(host);
        hc.redeem(secret);
        vm.prank(host);
        vm.expectRevert(HolderClub.BadTicket.selector);
        hc.redeem(secret);
    }

    /// AAPLc carries a multiplier above 1, so the share view decides eligibility, not the raw balance.
    function test_threshold_reads_the_share_view() public {
        uint256 apple = hc.createClub(address(AAPL), MIN, "AAPLc holders");
        address carol = makeAddr("holderclub.carol");
        _fund(AAPL, AAPL_POOL, carol, 999_501);
        assertLt(AAPL.balanceOf(carol), MIN);
        assertGe(AAPL.balanceOfUI(carol), MIN);
        vm.prank(carol);
        hc.join(apple, 123);
    }

    function test_one_vote_per_member_tallied_without_wallets() public {
        _member(alice, "alice-secret");
        _member(bob, "bob-secret");
        vm.prank(alice);
        vm.expectRevert(HolderClub.NotHost.selector);
        hc.openPoll(club, "Hold through earnings?", _options(), uint64(block.timestamp + 1 days));
        vm.prank(host);
        uint256 poll = hc.openPoll(club, "Hold through earnings?", _options(), uint64(block.timestamp + 1 days));

        ISemaphore.SemaphoreProof memory a = _proof("alice-secret", 0, hc.voteScope(poll), _commitments());
        vm.expectRevert(HolderClub.WrongMessage.selector);
        hc.vote(poll, 1, a); // a relayer cannot move the vote to another option
        vm.prank(relayer);
        hc.vote(poll, 0, a);

        // the same identity, another option: the nullifier is already spent
        ISemaphore.SemaphoreProof memory again = _proof("alice-secret", 1, hc.voteScope(poll), _commitments());
        vm.expectRevert(HolderClub.NullifierSpent.selector);
        hc.vote(poll, 1, again);

        // an identity outside the club has no root the club knows
        uint256[] memory outsiders = new uint256[](2);
        outsiders[0] = _commitment("alice-secret");
        outsiders[1] = _commitment("mallory-secret");
        ISemaphore.SemaphoreProof memory m = _proof("mallory-secret", 1, hc.voteScope(poll), outsiders);
        vm.expectRevert(ISemaphore_RootUnknown);
        hc.vote(poll, 1, m);

        hc.vote(poll, 1, _proof("bob-secret", 1, hc.voteScope(poll), _commitments()));
        HolderClub.Poll memory result = hc.polls()[poll];
        assertEq(result.question, "Hold through earnings?");
        assertEq(result.votes.length, 3);
        assertEq(result.votes[0], 1);
        assertEq(result.votes[1], 1);
        assertEq(result.votes[2], 0);
    }

    function test_vote_stops_at_close_and_a_member_can_propose() public {
        _member(alice, "alice-secret");
        _member(bob, "bob-secret");
        uint64 closes = uint64(block.timestamp + 1 hours);
        string[] memory options = _options();
        uint256 message = uint256(keccak256(abi.encode("Add or trim here?", options, closes)));
        ISemaphore.SemaphoreProof memory p =
            _proof("alice-secret", message, hc.proposalScope(club, block.timestamp / 1 days), _commitments());
        vm.expectRevert(HolderClub.WrongMessage.selector);
        hc.proposePoll(club, "A different question", options, closes, p);
        vm.prank(relayer);
        uint256 poll = hc.proposePoll(club, "Add or trim here?", options, closes, p);
        assertEq(hc.polls()[poll].clubId, club);

        ISemaphore.SemaphoreProof memory late = _proof("bob-secret", 2, hc.voteScope(poll), _commitments());
        vm.warp(closes);
        vm.expectRevert(HolderClub.PollClosed.selector);
        hc.vote(poll, 2, late);
        assertEq(hc.polls()[poll].votes[2], 0);
        vm.expectRevert(HolderClub.NoSuchPoll.selector);
        hc.vote(poll + 1, 0, late);
    }

    // helpers

    function _options() internal pure returns (string[] memory options) {
        options = new string[](3);
        options[0] = "Hold";
        options[1] = "Add";
        options[2] = "Trim";
    }

    bytes4 constant ISemaphore_RootUnknown = bytes4(keccak256("Semaphore__MerkleTreeRootIsNotPartOfTheGroup()"));
    bytes4 constant ISemaphore_RootExpired = bytes4(keccak256("Semaphore__MerkleTreeRootIsExpired()"));

    function _fund(IB20 token, address from, address to, uint256 amount) internal {
        vm.prank(from);
        token.transfer(to, amount);
    }

    function _member(address wallet, string memory secret) internal {
        uint256 c = _commitment(secret);
        vm.prank(wallet);
        hc.join(club, c);
        skip(61);
        vm.prank(relayer);
        hc.activate(club, wallet);
    }

    function _claim(uint256 perk, bytes32 ticket, string memory secret) internal {
        ISemaphore.SemaphoreProof memory p = _proof(secret, uint256(ticket), hc.claimScope(perk), _commitments());
        vm.prank(relayer);
        hc.claim(perk, ticket, p);
    }

    function _postProof(string memory secret, string memory text, uint256 slot)
        internal
        returns (ISemaphore.SemaphoreProof memory)
    {
        return _proof(
            secret, uint256(keccak256(bytes(text))), hc.postScope(club, block.timestamp / 1 days, slot), _commitments()
        );
    }

    function _commitments() internal view returns (uint256[] memory commitments) {
        (, commitments,) = hc.roster(club);
    }

    function _node(uint256 args) internal pure returns (string[] memory cmd) {
        cmd = new string[](args + 2);
        cmd[0] = "node";
        cmd[1] = "../web/scripts/prove.mts";
    }

    function _commitment(string memory secret) internal returns (uint256) {
        string[] memory cmd = _node(2);
        cmd[2] = "commitment";
        cmd[3] = secret;
        return abi.decode(vm.ffi(cmd), (uint256));
    }

    function _siblings(uint256 leaf) internal returns (uint256[] memory) {
        uint256[] memory commitments = _commitments();
        string[] memory cmd = _node(2 + commitments.length);
        cmd[2] = "siblings";
        cmd[3] = vm.toString(leaf);
        for (uint256 i = 0; i < commitments.length; i++) {
            cmd[4 + i] = vm.toString(commitments[i]);
        }
        return abi.decode(vm.ffi(cmd), (uint256[]));
    }

    function _proof(string memory secret, uint256 message, uint256 scope, uint256[] memory commitments)
        internal
        returns (ISemaphore.SemaphoreProof memory)
    {
        string[] memory cmd = _node(4 + commitments.length);
        cmd[2] = "proof";
        cmd[3] = secret;
        cmd[4] = vm.toString(message);
        cmd[5] = vm.toString(scope);
        for (uint256 i = 0; i < commitments.length; i++) {
            cmd[6 + i] = vm.toString(commitments[i]);
        }
        return abi.decode(vm.ffi(cmd), (ISemaphore.SemaphoreProof));
    }
}
