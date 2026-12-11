// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {ISemaphore} from "./ISemaphore.sol";

/// B20 Asset share view: raw balance scaled by the issuer's corporate-action multiplier.
interface IShares {
    function balanceOfUI(address account) external view returns (uint256);
}

/// Private clubs for tokenized stock holders.
///
/// A wallet shows once that it holds the club's minimum shares and registers an anonymous Semaphore identity.
/// Everything the member does after that is a zero knowledge proof of "one of this club's current members",
/// which anyone can submit, so no wallet is attached to a post or a perk claim.
/// Membership grants club benefits only. It carries no voting or company rights.
contract HolderClub {
    /// Delay between join and activation, so shares borrowed inside one transaction never count.
    uint256 public constant SEASON = 60;
    /// How long a proof against a replaced member root stays valid.
    uint256 public constant ROOT_TTL = 120;
    uint256 public constant POSTS_PER_DAY = 3;
    uint256 public constant MAX_POST_BYTES = 500;
    uint256 public constant MAX_QUESTION_BYTES = 140;
    uint256 public constant MAX_OPTION_BYTES = 40;

    struct Club {
        address token;
        address host;
        uint256 minShares; // balanceOfUI units
        uint256 groupId;
        uint256 members;
        string name;
    }

    struct Member {
        uint256 commitment; // bound at first activation, so one wallet is always one identity per club
        uint256 pending;
        uint64 joinedAt; // 0 when no join is waiting
        uint64 leaf; // Semaphore leaf index + 1, 0 when not a member
    }

    struct Perk {
        uint256 clubId;
        uint256 supply;
        uint256 claimed;
        string title;
    }

    struct Post {
        uint256 at;
        string text;
    }

    /// Holder sentiment, one vote per member. It is not a shareholder vote and grants no company right.
    struct Poll {
        uint256 clubId;
        uint64 closesAt;
        string question;
        string[] options;
        uint256[] votes; // one tally per option
    }

    ISemaphore public immutable semaphore;

    Club[] internal _clubs;
    Perk[] internal _perks;
    Poll[] internal _polls;
    mapping(uint256 => Post[]) internal _posts;
    mapping(uint256 => mapping(address => Member)) public memberOf;
    /// Wallet per Semaphore leaf, in tree order. A removed leaf stays as address(0).
    mapping(uint256 => address[]) internal _roster;
    mapping(uint256 => bool) public nullifierUsed;
    /// keccak256(ticket secret) => perkId + 1
    mapping(bytes32 => uint256) public ticketPerk;
    mapping(bytes32 => bool) public ticketRedeemed;

    event ClubCreated(uint256 indexed clubId, address indexed token, address indexed host, uint256 minShares);
    event JoinRequested(uint256 indexed clubId, address indexed wallet);
    event Activated(uint256 indexed clubId, address indexed wallet);
    event Evicted(uint256 indexed clubId, address indexed wallet);
    event Posted(uint256 indexed clubId, uint256 indexed postId);
    event PerkAdded(uint256 indexed perkId, uint256 indexed clubId);
    event Claimed(uint256 indexed perkId, bytes32 ticket);
    event Redeemed(uint256 indexed perkId, bytes32 ticket);
    event PollOpened(uint256 indexed pollId, uint256 indexed clubId);
    event Voted(uint256 indexed pollId, uint256 option);

    error NoSuchClub();
    error BadInput();
    error NotEnoughShares();
    error IdentityBound();
    error AlreadyMember();
    error NotReady();
    error NotMember();
    error StillHolding();
    error NotHost();
    error WrongScope();
    error WrongMessage();
    error NullifierSpent();
    error InvalidProof();
    error SoldOut();
    error TicketTaken();
    error BadTicket();
    error NoSuchPoll();
    error PollClosed();

    constructor(ISemaphore semaphore_) {
        semaphore = semaphore_;
    }

    // clubs

    function createClub(address token, uint256 minShares, string calldata name) external returns (uint256 clubId) {
        if (minShares == 0 || bytes(name).length == 0 || bytes(name).length > 64) revert BadInput();
        IShares(token).balanceOfUI(msg.sender); // reverts for a token without a share view
        clubId = _clubs.length;
        uint256 groupId = semaphore.createGroup(address(this), ROOT_TTL);
        _clubs.push(Club(token, msg.sender, minShares, groupId, 0, name));
        emit ClubCreated(clubId, token, msg.sender, minShares);
    }

    // membership

    function join(uint256 clubId, uint256 commitment) external {
        _requireHolds(_club(clubId), msg.sender);
        Member storage m = memberOf[clubId][msg.sender];
        if (m.leaf != 0) revert AlreadyMember();
        if (commitment == 0) revert BadInput();
        if (m.commitment != 0 && m.commitment != commitment) revert IdentityBound();
        m.pending = commitment;
        m.joinedAt = uint64(block.timestamp);
        emit JoinRequested(clubId, msg.sender);
    }

    /// Anyone may activate a waiting join, so the member signs only the join.
    function activate(uint256 clubId, address wallet) external {
        Club storage c = _club(clubId);
        Member storage m = memberOf[clubId][wallet];
        if (m.joinedAt == 0 || block.timestamp < m.joinedAt + SEASON) revert NotReady();
        _requireHolds(c, wallet);
        m.commitment = m.pending;
        m.joinedAt = 0;
        _roster[clubId].push(wallet);
        m.leaf = uint64(_roster[clubId].length);
        c.members++;
        semaphore.addMember(c.groupId, m.commitment);
        emit Activated(clubId, wallet);
    }

    /// Anyone may remove a member whose shares dropped below the club minimum.
    function evict(uint256 clubId, address wallet, uint256[] calldata siblings) external {
        Club storage c = _club(clubId);
        Member storage m = memberOf[clubId][wallet];
        if (m.leaf == 0) revert NotMember();
        if (IShares(c.token).balanceOfUI(wallet) >= c.minShares) revert StillHolding();
        delete _roster[clubId][m.leaf - 1];
        m.leaf = 0;
        c.members--;
        semaphore.removeMember(c.groupId, m.commitment, siblings);
        emit Evicted(clubId, wallet);
    }

    // anonymous actions

    function post(uint256 clubId, uint256 slot, string calldata text, ISemaphore.SemaphoreProof calldata proof)
        external
    {
        uint256 len = bytes(text).length;
        if (slot >= POSTS_PER_DAY || len == 0 || len > MAX_POST_BYTES) revert BadInput();
        _spend(_club(clubId), postScope(clubId, block.timestamp / 1 days, slot), uint256(keccak256(bytes(text))), proof);
        _posts[clubId].push(Post(block.timestamp, text));
        emit Posted(clubId, _posts[clubId].length - 1);
    }

    function addPerk(uint256 clubId, uint256 supply, string calldata title) external returns (uint256 perkId) {
        if (msg.sender != _club(clubId).host) revert NotHost();
        if (supply == 0 || bytes(title).length == 0 || bytes(title).length > 140) revert BadInput();
        perkId = _perks.length;
        _perks.push(Perk(clubId, supply, 0, title));
        emit PerkAdded(perkId, clubId);
    }

    /// One claim per member per perk. `ticket` is the hash of a secret only the claimer knows.
    function claim(uint256 perkId, bytes32 ticket, ISemaphore.SemaphoreProof calldata proof) external {
        Perk storage p = _perks[perkId];
        if (p.claimed >= p.supply) revert SoldOut();
        if (ticket == 0 || ticketPerk[ticket] != 0) revert TicketTaken();
        _spend(_club(p.clubId), claimScope(perkId), uint256(ticket), proof);
        p.claimed++;
        ticketPerk[ticket] = perkId + 1;
        emit Claimed(perkId, ticket);
    }

    /// The host admits the bearer of a ticket secret, once.
    function redeem(bytes32 secret) external {
        bytes32 ticket = keccak256(abi.encodePacked(secret));
        uint256 id = ticketPerk[ticket];
        if (id == 0 || ticketRedeemed[ticket]) revert BadTicket();
        if (msg.sender != _clubs[_perks[id - 1].clubId].host) revert NotHost();
        ticketRedeemed[ticket] = true;
        emit Redeemed(id - 1, ticket);
    }

    // polls

    function openPoll(uint256 clubId, string calldata question, string[] calldata options, uint64 closesAt)
        external
        returns (uint256)
    {
        if (msg.sender != _club(clubId).host) revert NotHost();
        return _openPoll(clubId, question, options, closesAt);
    }

    /// A member opens a poll with a proof instead of a wallet, once a day.
    function proposePoll(
        uint256 clubId,
        string calldata question,
        string[] calldata options,
        uint64 closesAt,
        ISemaphore.SemaphoreProof calldata proof
    ) external returns (uint256) {
        uint256 message = uint256(keccak256(abi.encode(question, options, closesAt)));
        _spend(_club(clubId), proposalScope(clubId, block.timestamp / 1 days), message, proof);
        return _openPoll(clubId, question, options, closesAt);
    }

    /// One vote per member per poll. The proof's message is the option, so a relayer cannot change it.
    function vote(uint256 pollId, uint256 option, ISemaphore.SemaphoreProof calldata proof) external {
        if (pollId >= _polls.length) revert NoSuchPoll();
        Poll storage p = _polls[pollId];
        if (block.timestamp >= p.closesAt) revert PollClosed();
        if (option >= p.options.length) revert BadInput();
        _spend(_clubs[p.clubId], voteScope(pollId), option, proof);
        p.votes[option]++;
        emit Voted(pollId, option);
    }

    function _openPoll(uint256 clubId, string calldata question, string[] calldata options, uint64 closesAt)
        internal
        returns (uint256 pollId)
    {
        uint256 len = bytes(question).length;
        if (len == 0 || len > MAX_QUESTION_BYTES || options.length < 2 || options.length > 4) revert BadInput();
        if (closesAt <= block.timestamp) revert BadInput();
        pollId = _polls.length;
        Poll storage p = _polls.push();
        p.clubId = clubId;
        p.closesAt = closesAt;
        p.question = question;
        for (uint256 i = 0; i < options.length; i++) {
            uint256 size = bytes(options[i]).length;
            if (size == 0 || size > MAX_OPTION_BYTES) revert BadInput();
            p.options.push(options[i]);
            p.votes.push();
        }
        emit PollOpened(pollId, clubId);
    }

    // views

    function voteScope(uint256 pollId) public view returns (uint256) {
        return uint256(keccak256(abi.encode("holderclub.vote", block.chainid, address(this), pollId)));
    }

    function proposalScope(uint256 clubId, uint256 day) public view returns (uint256) {
        return uint256(keccak256(abi.encode("holderclub.propose", block.chainid, address(this), clubId, day)));
    }

    function polls() external view returns (Poll[] memory) {
        return _polls;
    }

    function postScope(uint256 clubId, uint256 day, uint256 slot) public view returns (uint256) {
        return uint256(keccak256(abi.encode("holderclub.post", block.chainid, address(this), clubId, day, slot)));
    }

    function claimScope(uint256 perkId) public view returns (uint256) {
        return uint256(keccak256(abi.encode("holderclub.claim", block.chainid, address(this), perkId)));
    }

    function clubs() external view returns (Club[] memory) {
        return _clubs;
    }

    function perks() external view returns (Perk[] memory) {
        return _perks;
    }

    /// The newest `n` posts of a club, oldest first.
    function latestPosts(uint256 clubId, uint256 n) external view returns (Post[] memory out) {
        Post[] storage all = _posts[clubId];
        if (n > all.length) n = all.length;
        out = new Post[](n);
        for (uint256 i = 0; i < n; i++) {
            out[i] = all[all.length - n + i];
        }
    }

    /// Member wallets and identity commitments in Semaphore leaf order (zero for removed leaves),
    /// plus the club's aggregate share holdings across current members.
    function roster(uint256 clubId)
        external
        view
        returns (address[] memory wallets, uint256[] memory commitments, uint256 totalShares)
    {
        Club storage c = _club(clubId);
        wallets = _roster[clubId];
        commitments = new uint256[](wallets.length);
        for (uint256 i = 0; i < wallets.length; i++) {
            if (wallets[i] == address(0)) continue;
            commitments[i] = memberOf[clubId][wallets[i]].commitment;
            totalShares += IShares(c.token).balanceOfUI(wallets[i]);
        }
    }

    // internal

    function _club(uint256 clubId) internal view returns (Club storage) {
        if (clubId >= _clubs.length) revert NoSuchClub();
        return _clubs[clubId];
    }

    function _requireHolds(Club storage c, address wallet) internal view {
        if (IShares(c.token).balanceOfUI(wallet) < c.minShares) revert NotEnoughShares();
    }

    /// Checks a membership proof bound to this action and burns its nullifier. Verification goes through
    /// verifyProof and a local nullifier set, so a proof can only be spent by the action it was made for.
    function _spend(Club storage c, uint256 scope, uint256 message, ISemaphore.SemaphoreProof calldata proof)
        internal
    {
        if (proof.scope != scope) revert WrongScope();
        if (proof.message != message) revert WrongMessage();
        if (nullifierUsed[proof.nullifier]) revert NullifierSpent();
        if (!semaphore.verifyProof(c.groupId, proof)) revert InvalidProof();
        nullifierUsed[proof.nullifier] = true;
    }
}
