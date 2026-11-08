# Aegis 공식 추가 소스 기능 목록

기준: aegis-defi/aegis-defi-v3@7a938cb9b54bdc21b9734518335c0a6e33839602. 기존 ZIP 이후 추가된 24개 파일. 아래 목록은 주석을 제거한 함수 선언의 정규식 추출이며 상속 함수·자동 getter·정확한 호출 그래프·실행 커버리지를 포함하지 않는다. 새 구현의 테스트는 아직 실행하지 않았다.

## contracts/ATH.sol

- L24: `constructor()`
- L28: `function initialize(address admin_) external initializer`
- L46: `function decimals() public pure override returns (uint8)`
- L50: `function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE)`
- L54: `function pause() external onlyRole(PAUSER_ROLE)`
- L58: `function unpause() external onlyRole(PAUSER_ROLE)`
- L64: `function _beforeTokenTransfer( address from, address to, uint256 amount ) internal override(ERC20Upgradeable, ERC20PausableUpgradeable)`

## contracts/AdminAggregatorV1.sol

- L6: `function members(address account) external view returns (uint256 level, address referrer)`
- L7: `function childrenCountOf(address account) external view returns (uint256)`
- L8: `function childrenRange(address account, uint256 from, uint256 to) external view returns (address[] memory)`
- L9: `function rootReferrer() external view returns (address)`
- L14: `function getUserPosition(address user) external view returns ( uint256 contributed, uint256 gathMinted, uint256 nftCount, address referrer )`
- L43: `constructor(address membership_, address ilo_)`
- L72: `function getTeamSummary(address root, uint256 maxNodes) external view returns (TeamTotals memory totals)`
- L120: `function getTeamSummaryAndDownline(address root, uint256 maxNodes) external view returns ( TeamTotals memory totals, address[] memory descendants )`
- L173: `function getPositions(address[] calldata addrs) external view returns (Position[] memory out)`
- L193: `function getMemberDetail(address account, uint256 childrenLimit) external view returns (MemberDetail memory detail)`

## contracts/Counter.sol

- L9: `function inc() public`
- L14: `function incBy(uint by) public`

## contracts/GATH.sol

- L13: `constructor()`
- L17: `function initialize(address admin_) external initializer`
- L28: `function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE)`

## contracts/MembershipV1.sol

- L33: `constructor()`
- L37: `function initialize(address torchRunner_, address tokenAddress_) external initializer`
- L53: `function members(address account) external view returns (uint256 level, address referrer)`
- L58: `function referrerOf(address account) external view returns (address)`
- L62: `function childrenCountOf(address account) external view returns (uint256)`
- L66: `function childrenOf(address account, uint256 offset, uint256 limit) external view returns (uint256 total, uint256 off, address[] memory page)`
- L81: `function childrenRange(address account, uint256 from, uint256 to) external view returns (address[] memory page)`
- L97: `function join(address referrer) external`
- L101: `function assignReferrer(address referrer, address member) external onlyRole(TORCH_RUNNER_ROLE)`
- L109: `function assignReferrerBatch(address[] calldata referrers, address[] calldata members_) external onlyRole(TORCH_RUNNER_ROLE)`
- L120: `function _writeReferrer(address referrer, address member, bool allowReassign) internal`
- L174: `function _removeChild(address parent, address child) internal`
- L190: `function _effectiveReferrer(address referrer) internal view returns (address)`
- L198: `function _isEoaOrEip7702(address account) internal view returns (bool)`

## contracts/Proxies.sol


## contracts/SenatorNFT.sol

- L21: `constructor()`
- L25: `function initialize(address admin_, string memory baseURI_) external initializer`
- L39: `function mintBatch(address to, uint256 count) external onlyRole(MINTER_ROLE)`
- L48: `function totalMinted() external view returns (uint256)`
- L52: `function setBaseURI(string calldata baseURI_) external onlyRole(ADMIN_ROLE)`
- L57: `function _baseURI() internal view override returns (string memory)`
- L61: `function supportsInterface(bytes4 interfaceId) public view override(ERC721Upgradeable, AccessControlUpgradeable) returns (bool)`

## contracts/bond/AegisBondDepository.sol

- L79: `constructor()`
- L83: `function initialize( address admin_, address ath_, address sath_, address staking_, address treasury_ ) external initializer`
- L114: `function reinitV2(uint256 _maxPayoutBps) external reinitializer(2)`
- L121: `function setMaxPayoutBps(uint256 _bps) external onlyRole(POLICY_ROLE)`
- L128: `function _effectiveMaxPayoutBps() internal view returns (uint256)`
- L138: `function deposit(uint256 _id, uint256 _amount, uint256 _maxPrice, address _user) external nonReentrant returns (uint256 payout_, uint256 expiry_, uint256 index_)`
- L200: `function _decay(uint256 _id, uint48 _time) internal`
- L220: `function _tune(uint256 _id, uint48 _time) internal`
- L267: `function create( IERC20Upgradeable _quoteToken, uint256[3] memory _market, bool[2] memory _booleans, uint256[2] memory _terms, uint32[2] memory _intervals ) external onlyRole(POLICY_ROLE) returns (uint256 id_)`
- L355: `function _validateCreateInputs( IERC20Upgradeable _quoteToken, uint256[3] memory _market, bool[2] memory _booleans, uint256[2] memory _terms, uint32[2] memory _intervals ) internal view`
- L376: `function close(uint256 _id) external onlyRole(POLICY_ROLE)`
- L384: `function marketPrice(uint256 _id) public view returns (uint256)`
- L388: `function payoutFor(uint256 _amount, uint256 _id) external view returns (uint256)`
- L393: `function debtRatio(uint256 _id) public view returns (uint256)`
- L397: `function currentDebt(uint256 _id) public view returns (uint256)`
- L401: `function debtDecay(uint256 _id) public view returns (uint64)`
- L409: `function currentControlVariable(uint256 _id) public view returns (uint256)`
- L414: `function isLive(uint256 _id) public view returns (bool)`
- L418: `function liveMarkets() external view returns (uint256[] memory)`
- L433: `function liveMarketsFor(address _token) external view returns (uint256[] memory)`
- L449: `function marketsLength() external view returns (uint256)`
- L455: `function _marketPrice(uint256 _id) internal view returns (uint256)`
- L459: `function _debtRatio(uint256 _id) internal view returns (uint256)`
- L463: `function _controlDecay(uint256 _id) internal view returns (uint64 decay_, uint48 secondsSince_, bool active_)`

## contracts/bond/types/AegisNoteKeeper.sol

- L62: `function __AegisNoteKeeper_init( address ath_, address sath_, address staking_, address treasury_ ) internal onlyInitializing`
- L84: `function _addNote( address user, uint256 payoutATH, uint48 expiry, uint48 marketID ) internal returns (uint256 index_)`
- L119: `function redeem(address user, uint256[] memory indexes) public nonReentrant returns (uint256 payoutATH)`
- L149: `function redeemAll(address user) external returns (uint256)`
- L155: `function pushNote(address to, uint256 index_) external`
- L160: `function pullNote(address from, uint256 index_) external nonReentrant returns (uint256 newIndex_)`
- L190: `function indexesFor(address user) public view returns (uint256[] memory)`
- L209: `function pendingForGons(address user, uint256 index_) public view returns (uint256 gons_, bool matured_)`
- L222: `function pendingFor(address user, uint256 index_) public view returns (uint256 payoutATH_, bool matured_)`
- L229: `function claimedForGons(address user, uint256 index_) external view returns (uint256)`
- L236: `function outstandingGonsFor(address user, uint256 index_) public view returns (uint256)`
- L244: `function outstandingFor(address user, uint256 index_) external view returns (uint256)`
- L248: `function notesCount(address user) external view returns (uint256)`
- L254: `function _vestedGons(Note memory n) internal view returns (uint256)`
- L263: `function _isOpen(Note memory n, uint256 claimed) internal pure returns (bool)`

## contracts/interfaces/IATH.sol

- L7: `function mint(address to, uint256 amount) external`
- L9: `function burn(uint256 amount) external`
- L11: `function burnFrom(address account, uint256 amount) external`
- L13: `function decimals() external view returns (uint8)`

## contracts/interfaces/IDistributor.sol

- L5: `function distribute() external`
- L7: `function bounty() external view returns (uint256)`
- L9: `function retrieveBounty() external returns (uint256)`
- L11: `function nextRewardAt(uint256 _rate) external view returns (uint256)`
- L13: `function nextRewardFor(address _recipient) external view returns (uint256)`
- L15: `function setBounty(uint256 _bounty) external`
- L17: `function addRecipient(address _recipient, uint256 _rewardRate) external`
- L19: `function removeRecipient(uint256 _index) external`
- L21: `function setAdjustment(uint256 _index, bool _add, uint256 _rate, uint256 _target) external`

## contracts/interfaces/IMembershipV1.sol

- L5: `function members(address account) external view returns (uint256 level, address referrer)`
- L7: `function referrerOf(address account) external view returns (address)`
- L9: `function childrenCountOf(address account) external view returns (uint256)`
- L11: `function childrenRange(address account, uint256 from, uint256 to) external view returns (address[] memory page)`
- L16: `function rootReferrer() external view returns (address)`

## contracts/interfaces/IStaking.sol

- L5: `function stake(address _to, uint256 _amount, bool _claim) external returns (uint256)`
- L7: `function claim(address _to) external returns (uint256)`
- L9: `function forfeit() external returns (uint256)`
- L11: `function unstake(address _to, uint256 _amount, bool _trigger) external returns (uint256)`
- L13: `function rebase() external returns (uint256)`
- L15: `function index() external view returns (uint256)`
- L17: `function supplyInWarmup() external view returns (uint256)`
- L19: `function secondsToNextEpoch() external view returns (uint256)`
- L21: `function epoch() external view returns (uint256 length, uint256 number, uint256 end, uint256 distribute)`

## contracts/interfaces/IStakingBond.sol

- L8: `function stakeForBond(address _to, uint256 _amount) external returns (uint256)`

## contracts/interfaces/ITreasury.sol

- L5: `function deposit(uint256 amount, address token, uint256 profit) external returns (uint256)`
- L7: `function mint(address recipient, uint256 amount) external`
- L9: `function withdraw(uint256 amount, address token) external`
- L11: `function tokenValue(address token, uint256 amount) external view returns (uint256)`
- L13: `function baseSupply() external view returns (uint256)`
- L15: `function isReserveToken(address token) external view returns (bool)`

## contracts/interfaces/IsATH.sol

- L7: `function rebase(uint256 profit_, uint256 epoch_) external returns (uint256)`
- L9: `function circulatingSupply() external view returns (uint256)`
- L11: `function gonsForBalance(uint256 amount) external view returns (uint256)`
- L13: `function balanceForGons(uint256 gons) external view returns (uint256)`
- L15: `function index() external view returns (uint256)`
- L17: `function changeDebt(uint256 amount, address debtor, bool add) external`
- L19: `function debtBalances(address debtor) external view returns (uint256)`
- L21: `function decimals() external view returns (uint8)`

## contracts/staking/AegisDistributor.sol

- L55: `constructor()`
- L59: `function initialize( address admin_, address treasury_, address ath_, address staking_ ) external initializer`
- L85: `function distribute() external override`
- L98: `function retrieveBounty() external override returns (uint256)`
- L106: `function _adjust(uint256 index_) internal`
- L131: `function nextRewardAt(uint256 _rate) public view override returns (uint256)`
- L135: `function nextRewardFor(address _recipient) external view override returns (uint256)`
- L146: `function infoLength() external view returns (uint256)`
- L152: `function setStaking(address staking_) external onlyRole(ADMIN_ROLE)`
- L158: `function setBounty(uint256 _bounty) external override onlyRole(ADMIN_ROLE)`
- L164: `function addRecipient(address _recipient, uint256 _rewardRate) external override onlyRole(ADMIN_ROLE)`
- L175: `function removeRecipient(uint256 _index) external override onlyRole(ADMIN_ROLE)`
- L183: `function setAdjustment(uint256 _index, bool _add, uint256 _rate, uint256 _target) external override onlyRole(RATE_MANAGER_ROLE)`

## contracts/staking/AegisDistributorV2.sol

- L79: `constructor()`
- L83: `function initialize( address admin_, address treasury_, address ath_, address staking_ ) external initializer`
- L107: `function distribute() external override`
- L122: `function retrieveBounty() external override returns (uint256)`
- L130: `function _adjust(uint256 index_) internal`
- L158: `function nextRewardAt(uint256 _rate) public view override returns (uint256)`
- L163: `function nextRewardFor(address _recipient) external view override returns (uint256)`
- L174: `function infoLength() external view returns (uint256)`
- L180: `function setStaking(address staking_) external onlyRole(ADMIN_ROLE)`
- L189: `function setSath(address sath_) external onlyRole(ADMIN_ROLE)`
- L195: `function setBounty(uint256 _bounty) external override onlyRole(ADMIN_ROLE)`
- L201: `function addRecipient(address _recipient, uint256 _rewardRate) external override onlyRole(ADMIN_ROLE)`
- L212: `function removeRecipient(uint256 _index) external override onlyRole(ADMIN_ROLE)`
- L220: `function setAdjustment(uint256 _index, bool _add, uint256 _rate, uint256 _target) external override onlyRole(RATE_MANAGER_ROLE)`

## contracts/staking/AegisStaking.sol

- L77: `constructor()`
- L81: `function initialize( address admin_, address ath_, address sath_, uint256 epochLength_, uint256 firstEpochNumber_, uint256 firstEpochTime_ ) external initializer`
- L112: `function stake(address to, uint256 amount, bool claim_) external override nonReentrant returns (uint256)`
- L129: `function stakeWithGath(address to, uint256 gathAmount, bool claim_) external nonReentrant returns (uint256)`
- L151: `function _stakeFromInternalBalance(address to, uint256 amount, bool claim_) internal returns (uint256)`
- L175: `function claim(address to) public override returns (uint256)`
- L188: `function forfeit() external override returns (uint256)`
- L196: `function toggleLock() external`
- L200: `function unstake(address to, uint256 amount, bool trigger_) external override nonReentrant returns (uint256 amount_)`
- L219: `function rebase() public override returns (uint256 bounty)`
- L242: `function _send(address to, uint256 amount) internal returns (uint256)`
- L249: `function epoch() external view override returns (uint256 length, uint256 number, uint256 end, uint256 distribute)`
- L258: `function index() external view override returns (uint256)`
- L262: `function supplyInWarmup() external view override returns (uint256)`
- L266: `function secondsToNextEpoch() external view override returns (uint256)`
- L273: `function setDistributor(address distributor_) external onlyRole(ADMIN_ROLE)`
- L278: `function setWarmupLength(uint256 warmupPeriod_) external onlyRole(ADMIN_ROLE)`
- L283: `function setTreasury(address treasury_) external onlyRole(ADMIN_ROLE)`
- L289: `function setGath(address gath_) external onlyRole(ADMIN_ROLE)`

## contracts/staking/AegisStakingV4.sol

- L116: `constructor()`
- L120: `function initialize( address admin_, address ath_, address sath_, uint256 epochLength_, uint256 firstEpochNumber_, uint256 firstEpochTime_ ) external initializer`
- L160: `function reinitializeV4() external reinitializer(2) onlyRole(ADMIN_ROLE)`
- L166: `function stake(address to, uint256 amount, bool claim_) external override nonReentrant whenNotPaused returns (uint256)`
- L177: `function stakeWithGath(address to, uint256 gathAmount, bool claim_) external nonReentrant whenNotPaused returns (uint256)`
- L213: `function stakeForBond(address to, uint256 amount) external nonReentrant whenNotPaused onlyRole(BOND_ROLE) returns (uint256)`
- L229: `function _stakeFromInternalBalance(address to, uint256 amount, bool claim_) internal returns (uint256)`
- L253: `function claim(address to) public override whenNotPaused returns (uint256)`
- L266: `function forfeit() external override whenNotPaused returns (uint256)`
- L274: `function toggleLock() external`
- L284: `function unstake(address to, uint256 amount, bool trigger_) external override nonReentrant whenNotPaused returns (uint256 amount_)`
- L305: `function _autoSettleWarmup(address user) internal`
- L322: `function rebase() public override returns (uint256 bounty)`
- L352: `function _send(address to, uint256 amount) internal returns (uint256)`
- L359: `function epoch() external view override returns (uint256 length, uint256 number, uint256 end, uint256 distribute)`
- L368: `function index() external view override returns (uint256)`
- L372: `function supplyInWarmup() external view override returns (uint256)`
- L376: `function secondsToNextEpoch() external view override returns (uint256)`
- L383: `function setDistributor(address distributor_) external onlyRole(ADMIN_ROLE)`
- L388: `function setWarmupLength(uint256 warmupPeriod_) external onlyRole(ADMIN_ROLE)`
- L393: `function setTreasury(address treasury_) external onlyRole(ADMIN_ROLE)`
- L399: `function setGath(address gath_) external onlyRole(ADMIN_ROLE)`
- L407: `function setPaused(bool _p) external onlyRole(ADMIN_ROLE)`
- L412: `function clearEpochDistribute() external onlyRole(ADMIN_ROLE)`
- L418: `function rescueATH(address to, uint256 amount) external onlyRole(ADMIN_ROLE)`
- L425: `function setMaxRebaseBps(uint256 _bps) external onlyRole(ADMIN_ROLE)`

## contracts/staking/sATH.sol

- L70: `constructor()`
- L74: `function initialize(address admin_, address treasury_, uint256 initialIndex_) external initializer`
- L98: `function setStakingContract(address staking_) external onlyRole(ADMIN_ROLE)`
- L107: `function setTreasury(address treasury_) external onlyRole(ADMIN_ROLE)`
- L114: `function rebase(uint256 profit_, uint256 epoch_) external override returns (uint256)`
- L141: `function _storeRebase(uint256 previousCirculating_, uint256 profit_, uint256 epoch_) internal`
- L161: `function name() public view returns (string memory)`
- L165: `function symbol() public view returns (string memory)`
- L169: `function decimals() public pure returns (uint8)`
- L173: `function totalSupply() public view override returns (uint256)`
- L177: `function balanceOf(address who) public view override returns (uint256)`
- L182: `function transfer(address to, uint256 value) public override returns (bool)`
- L191: `function transferFrom(address from, address to, uint256 value) public override returns (bool)`
- L208: `function approve(address spender, uint256 value) public override returns (bool)`
- L213: `function increaseAllowance(address spender, uint256 addedValue) public returns (bool)`
- L218: `function decreaseAllowance(address spender, uint256 subtractedValue) public returns (bool)`
- L228: `function allowance(address owner_, address spender) public view override returns (uint256)`
- L232: `function _approve(address owner_, address spender, uint256 value) internal`
- L239: `function permit( address owner_, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s ) public override`
- L260: `function nonces(address owner_) public view override returns (uint256)`
- L265: `function DOMAIN_SEPARATOR() external view override returns (bytes32)`
- L271: `function changeDebt(uint256 amount, address debtor, bool add) external override`
- L283: `function gonsForBalance(uint256 amount) public view override returns (uint256)`
- L287: `function balanceForGons(uint256 gons) public view override returns (uint256)`
- L292: `function circulatingSupply() public view override returns (uint256)`
- L302: `function index() public view override returns (uint256)`

## contracts/test/ContractCaller.sol

- L5: `function join(address referrer) external`
- L9: `function forwardJoin(address target, address referrer) external`

## contracts/test/MockUSDC.sol

- L7: `constructor() ERC20("Mock USDC", "USDC")`
- L9: `function decimals() public pure override returns (uint8)`
- L13: `function mint(address to, uint256 amount) external`

## contracts/treasury/AegisTreasury.sol

- L46: `constructor()`
- L50: `function initialize(address admin_, address ath_) external initializer`
- L68: `function setReserveToken(address token, bool enabled) external onlyRole(ADMIN_ROLE)`
- L87: `function deposit(uint256 amount, address token, uint256 profit) external override onlyRole(RESERVE_DEPOSITOR_ROLE) returns (uint256 send_)`
- L108: `function mint(address recipient, uint256 amount) external override onlyRole(REWARD_MANAGER_ROLE)`
- L116: `function withdraw(uint256 amount, address token) external override onlyRole(RESERVE_SPENDER_ROLE)`
- L135: `function tokenValue(address token, uint256 amount) public view override returns (uint256)`
- L139: `function baseSupply() external view override returns (uint256)`
- L143: `function reserveTokenAt(uint256 i) external view returns (address)`
- L147: `function reserveTokensLength() external view returns (uint256)`
