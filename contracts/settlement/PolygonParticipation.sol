// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {IERC20, SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import {BotNetwork} from "../BotNetwork.sol";

interface IFundedParticipation {
    function settleSourceOrder(address buyer, bytes32 orderId, uint256 gross, bool ilo) external;
}

/// @notice The quorum attests finalized events. Each order binds both contracts, both accounts,
/// the promised participation mode, and the provider's actual BOT USDT funding requirement.
abstract contract PolygonOrderTerms is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public immutable sourceChainId;
    address public constant BSC_USDT = 0x55d398326f99059fF775485246999027B3197955;
    address public constant USDC = 0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359;
    uint256 public constant ATH_VALUE_USD6 = 19_000_000 * 95 / 100;
    address public immutable ath;
    uint8 public immutable athDecimals;
    address public immutable peer;
    uint256 public immutable threshold;
    mapping(address => bool) public validator;

    enum EventKind { Reserved, Deposited, Settled, Cancelled }
    struct Order {
        address payer;
        address beneficiary;
        address provider;
        address asset;
        uint256 amount;
        uint64 depositBy;
        uint64 settleBy;
        bool ilo;
        bytes32 nonce;
    }
    struct Proof {
        bytes32 blockHash;
        bytes32 txHash;
        uint256 logIndex;
        bytes[] signatures;
    }

    error InvalidOrder();
    error InvalidProof();
    error InexactTransfer();
    error WrongState();

    constructor(uint256 sourceChain, address peer_, address ath_, uint8 decimals_, address[] memory validators, uint256 quorum) {
        if (sourceChain == 56) {
            if (ath_ != address(0) || decimals_ != 0) revert InvalidOrder();
        } else if (sourceChain != 137 || ath_ == address(0) || ath_ == USDC || decimals_ > 36) revert InvalidOrder();
        sourceChainId = sourceChain;
        if (peer_ == address(0) ||
            quorum < 2 || quorum > validators.length || quorum <= validators.length / 2) revert InvalidOrder();
        peer = peer_;
        ath = ath_;
        athDecimals = decimals_;
        threshold = quorum;
        for (uint256 i; i < validators.length; ++i) {
            address signer = validators[i];
            if (signer == address(0) || validator[signer]) revert InvalidOrder();
            validator[signer] = true;
        }
    }

    function orderId(Order calldata order) public view returns (bytes32) {
        (address source, address bot) = block.chainid == sourceChainId ? (address(this),peer) : (peer,address(this));
        if (sourceChainId == 56)
            return keccak256(abi.encode("Aegora.BnbUsdtParticipation.v1", sourceChainId, source, uint256(677), bot, BSC_USDT, order));
        return keccak256(abi.encode("Aegora.PolygonParticipation.v2", sourceChainId, source, uint256(677), bot, ath, athDecimals, ATH_VALUE_USD6, order));
    }

    /// @return gross Participation value in 6-decimal BOT USDT units, before the referral deduction.
    function grossValue(address asset, uint256 amount) public view returns (uint256 gross) {
        if (amount == 0) revert InvalidOrder();
        if (sourceChainId == 56) {
            if (asset != BSC_USDT || amount % 1e12 != 0) revert InvalidOrder();
            return amount / 1e12; // BEP-20 USDT has 18 decimals; BOT USDT has 6.
        }
        if (asset == USDC) return amount;
        if (asset != ath) revert InvalidOrder();
        uint256 tokenUnit = 10 ** uint256(athDecimals);
        if (mulmod(amount, ATH_VALUE_USD6, tokenUnit) != 0) revert InvalidOrder();
        return Math.mulDiv(amount, ATH_VALUE_USD6, tokenUnit);
    }

    function _check(Order calldata o) internal view returns (uint256) {
        if (o.provider == address(0) || o.payer == address(0) || o.beneficiary == address(0) ||
            o.depositBy >= o.settleBy || block.timestamp >= o.depositBy) revert InvalidOrder();
        return grossValue(o.asset, o.amount);
    }

    function evidence(bytes32 id, EventKind kind, bytes32 blockHash, bytes32 txHash, uint256 logIndex)
        public pure returns (bytes32)
    {
        return keccak256(abi.encode("Aegora.FinalizedEvent.v1", id, kind, blockHash, txHash, logIndex));
    }

    function _verify(bytes32 id, EventKind kind, Proof calldata proof) internal view {
        if (proof.signatures.length != threshold || proof.blockHash == 0 || proof.txHash == 0) revert InvalidProof();
        bytes32 digest = ECDSA.toEthSignedMessageHash(evidence(id,kind,proof.blockHash,proof.txHash,proof.logIndex));
        address previous;
        for (uint256 i; i < threshold; ++i) {
            address signer = ECDSA.recover(digest,proof.signatures[i]);
            if (!validator[signer] || signer <= previous) revert InvalidProof();
            previous = signer;
        }
    }

    function _collect(IERC20 token, uint256 amount) internal {
        uint256 beforeBalance = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender,address(this),amount);
        if (token.balanceOf(address(this)) != beforeBalance + amount) revert InexactTransfer();
    }
}

abstract contract SourceEscrow is PolygonOrderTerms {
    using SafeERC20 for IERC20;
    enum State { Empty, Deposited, Released, Refunded }
    mapping(bytes32 => State) public status;
    event SourceDeposited(bytes32 indexed id, address indexed payer, address asset, uint256 amount);
    event SourceClosed(bytes32 indexed id, State result);

    constructor(uint256 sourceChain, address botGateway, address ath_, uint8 decimals_, address[] memory signers, uint256 quorum)
        PolygonOrderTerms(sourceChain,botGateway,ath_,decimals_,signers,quorum)
    {
        if (block.chainid != sourceChain) revert InvalidOrder();
        if (sourceChain == 56) {
            if (IERC20Metadata(BSC_USDT).decimals() != 18) revert InvalidOrder();
        } else if (IERC20Metadata(USDC).decimals() != 6 || IERC20Metadata(ath_).decimals() != decimals_) revert InvalidOrder();
    }

    function verifyReservation(Order calldata o, Proof calldata reservation) public view {
        _check(o);
        bytes32 id = orderId(o);
        if (o.provider == address(this) || o.payer == address(this) || status[id] != State.Empty) revert WrongState();
        _verify(id,EventKind.Reserved,reservation);
    }

    function deposit(Order calldata o, Proof calldata reservation) external nonReentrant {
        if (msg.sender != o.payer) revert WrongState();
        verifyReservation(o,reservation);
        bytes32 id = orderId(o);
        status[id] = State.Deposited;
        _collect(IERC20(o.asset),o.amount);
        emit SourceDeposited(id,o.payer,o.asset,o.amount);
    }

    function close(Order calldata o, bool settled, Proof calldata result) external nonReentrant {
        bytes32 id = orderId(o);
        if (status[id] != State.Deposited) revert WrongState();
        _verify(id,settled ? EventKind.Settled : EventKind.Cancelled,result);
        State next = settled ? State.Released : State.Refunded;
        status[id] = next;
        IERC20 token = IERC20(o.asset);
        address recipient = settled ? o.provider : o.payer;
        uint256 previous = token.balanceOf(recipient);
        token.safeTransfer(recipient,o.amount);
        if (token.balanceOf(recipient) != previous + o.amount) revert InexactTransfer();
        emit SourceClosed(id,next);
    }
}

abstract contract FundedGateway is PolygonOrderTerms {
    using SafeERC20 for IERC20;
    IERC20 public constant USDT = IERC20(BotNetwork.USDT);
    IFundedParticipation public immutable settlement;
    enum State { Empty, Reserved, Settled, Cancelled }
    mapping(bytes32 => State) public status;
    event Reserved(bytes32 indexed id, address indexed provider, uint256 gross);
    event Settled(bytes32 indexed id, address indexed beneficiary, uint256 gross);
    event Cancelled(bytes32 indexed id);

    constructor(uint256 sourceChain, address source, address ath_, uint8 decimals_, address[] memory signers, uint256 quorum, IFundedParticipation target)
        PolygonOrderTerms(sourceChain,source,ath_,decimals_,signers,quorum)
    {
        BotNetwork.requireBot();
        if (address(target).code.length == 0 || IERC20Metadata(address(USDT)).decimals() != 6) revert InvalidOrder();
        settlement = target;
    }

    function reserve(Order calldata o) external nonReentrant {
        uint256 gross = _check(o);
        bytes32 id = orderId(o);
        if (msg.sender != o.provider || status[id] != State.Empty) revert WrongState();
        status[id] = State.Reserved;
        _collect(USDT,gross);
        emit Reserved(id,msg.sender,gross);
    }

    function settle(Order calldata o, Proof calldata depositProof) external nonReentrant {
        bytes32 id = orderId(o);
        if (status[id] != State.Reserved || block.timestamp >= o.settleBy) revert WrongState();
        _verify(id,EventKind.Deposited,depositProof);
        uint256 gross = grossValue(o.asset,o.amount);
        status[id] = State.Settled;
        USDT.forceApprove(address(settlement),gross);
        settlement.settleSourceOrder(o.beneficiary,id,gross,o.ilo);
        emit Settled(id,o.beneficiary,gross);
    }

    function cancel(Order calldata o) external nonReentrant {
        bytes32 id = orderId(o);
        if (status[id] != State.Reserved || block.timestamp < o.settleBy) revert WrongState();
        status[id] = State.Cancelled;
        USDT.safeTransfer(o.provider,grossValue(o.asset,o.amount));
        emit Cancelled(id);
    }
}

contract PolygonSourceEscrow is SourceEscrow {
    constructor(address bot, address ath_, uint8 decimals_, address[] memory signers, uint256 quorum)
        SourceEscrow(137,bot,ath_,decimals_,signers,quorum) {}
}
contract BotPolygonGateway is FundedGateway {
    constructor(address source, address ath_, uint8 decimals_, address[] memory signers, uint256 quorum, IFundedParticipation target)
        FundedGateway(137,source,ath_,decimals_,signers,quorum,target) {}
}
contract BnbUsdtSourceEscrow is SourceEscrow {
    constructor(address bot, address[] memory signers, uint256 quorum)
        SourceEscrow(56,bot,address(0),0,signers,quorum) {}
}
contract BotBnbUsdtGateway is FundedGateway {
    constructor(address source, address[] memory signers, uint256 quorum, IFundedParticipation target)
        FundedGateway(56,source,address(0),0,signers,quorum,target) {}
}
