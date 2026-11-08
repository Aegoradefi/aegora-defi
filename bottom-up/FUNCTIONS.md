# 전체 기능 목록

함수 선언과 import를 주석 제거 후 정규식으로 수집했다. AST 분석이나 테스트 커버리지가 아니다. 자동 getter와 상속 함수는 별도로 펼치지 않았다. 함수 없는 파일도 포함한다.

Solidity 527개 / 기존 Foundry 테스트 192개

## src/Kernel.sol

구분: source / 정의: KernelAdapter, Module, Policy, Kernel

의존 import: 없음

- L49: `function toKeycode(bytes5 keycode_) pure returns (Keycode)`
- L54: `function fromKeycode(Keycode keycode_) pure returns (bytes5)`
- L59: `function ensureContract(address target_) view`
- L64: `function ensureValidKeycode(Keycode keycode_) pure`
- L85: `constructor(Kernel kernel_)`
- L96: `function changeKernel(Kernel newKernel_) external onlyKernel`
- L107: `constructor(Kernel kernel_) KernelAdapter(kernel_)`
- L119: `function KEYCODE() public pure virtual returns (Keycode)`
- L124: `function VERSION() external pure virtual returns (uint8 major, uint8 minor)`
- L129: `function INIT() external virtual onlyKernel`
- L139: `constructor(Kernel kernel_) KernelAdapter(kernel_)`
- L142: `function isActive() external view returns (bool)`
- L147: `function getModuleAddress(Keycode keycode_) internal view returns (address)`
- L155: `function configureDependencies() external virtual returns (Keycode[] memory dependencies)`
- L159: `function requestPermissions() external view virtual returns (Permissions[] memory requests)`
- L222: `constructor()`
- L232: `function isPolicyActive(Policy policy_) public view returns (bool)`
- L237: `function executeAction(Actions action_, address target_) external onlyExecutor`
- L262: `function _installModule(Module newModule_) internal`
- L275: `function _upgradeModule(Module newModule_) internal`
- L291: `function _activatePolicy(Policy policy_) internal`
- L318: `function _deactivatePolicy(Policy policy_) internal`
- L341: `function _migrateKernel(Kernel newKernel_) internal`
- L363: `function _reconfigurePolicies(Keycode keycode_) internal`
- L376: `function _setPolicyPermissions( Policy policy_, Permissions[] memory requests_, bool grant_ ) internal`
- L394: `function _pruneFromDependents(Policy policy_) internal`

기존 테스트 참조 후보: src/test/Kernel.t.sol, src/test/external/ClaimTransfer.t.sol, src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/modules/BLREG.t.sol, src/test/modules/CHREG.t.sol, src/test/modules/DEPOS/mint.t.sol, src/test/modules/DEPOS/setAdditionalData.t.sol, src/test/modules/DEPOS/setRemainingDeposit.t.sol, src/test/modules/DEPOS/setTokenRenderer.t.sol, src/test/modules/DEPOS/split.t.sol, src/test/modules/DLGTE.t.sol, src/test/modules/INSTR.t.sol, src/test/modules/MINTR.t.sol, src/test/modules/PRICE.t.sol, src/test/modules/RANGE.t.sol, src/test/modules/RGSTY.t.sol, src/test/modules/ROLES.t.sol, src/test/modules/TRSRY.t.sol, src/test/modules/VOTES.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Burner.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/ContractRegistryAdmin.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol, src/test/policies/ConvertibleDepositFacility/claimAllYield.t.sol, src/test/policies/ConvertibleDepositFacility/convert.t.sol, src/test/policies/ConvertibleDepositFacility/execute.t.sol, src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol, src/test/policies/Distributor.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Heart.t.sol, src/test/policies/LegacyBurner.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/policies/Minter.t.sol, src/test/policies/Operator.t.sol, src/test/policies/Parthenon.t.sol, src/test/policies/PriceConfig.t.sol, src/test/policies/ReserveMigrator.t.sol, src/test/policies/ReserveWrapper.t.sol, src/test/policies/RolesAdmin.t.sol, src/test/policies/TreasuryCustodian.t.sol, src/test/policies/V1Migrator/V1MigratorFork.t.sol, src/test/policies/V1Migrator/configureDependencies.t.sol, src/test/policies/V1Migrator/requestPermissions.t.sol, src/test/policies/VohmVault.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPoolFork.t.sol, src/test/policies/cooler/CoolerLtvOracle.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerAdmin.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/cooler/MonoCoolerChangedDebt.t.sol, src/test/policies/pOLY.t.sol, src/test/policies/utils/PolicyEnabler/onlyDisabled.t.sol, src/test/policies/utils/PolicyEnabler/onlyEnabled.t.sol, src/test/proposals/ContractRegistryProposal.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol, src/test/proposals/CoolerV2DelegatesForHohmProposal.t.sol, src/test/proposals/CoolerV2Proposal.t.sol, src/test/proposals/LoanConsolidatorProposal.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol, src/test/proposals/OIP_170.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/bases/BaseAssetManager.sol

구분: source / 정의: BaseAssetManager

의존 import: `src/bases/interfaces/IAssetManager.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `src/libraries/TransferHelper.sol`

- L54: `function _depositAsset( IERC20 asset_, address depositor_, uint256 amount_, bool enforceDepositChecks_ ) internal onlyConfiguredAsset(asset_) returns (uint256 actualAmount, uint256 shares)`
- L131: `function _withdrawAsset( IERC20 asset_, address depositor_, uint256 amount_ ) internal onlyConfiguredAsset(asset_) returns (uint256 shares, uint256 assetAmount)`
- L169: `function getOperatorAssets( IERC20 asset_, address operator_ ) public view override returns (uint256 shares, uint256 sharesInAssets)`
- L187: `function _getOperatorKey(IERC20 asset_, address operator_) internal pure returns (bytes32)`
- L208: `function _addAsset( IERC20 asset_, IERC4626 vault_, uint256 depositCap_, uint256 minimumDeposit_ ) internal`
- L263: `function _setAssetDepositCap(IERC20 asset_, uint256 depositCap_) internal`
- L296: `function _setAssetMinimumDeposit(IERC20 asset_, uint256 minimumDeposit_) internal`
- L315: `function _isConfiguredAsset(IERC20 asset_) internal view returns (bool)`
- L319: `function _onlyConfiguredAsset(IERC20 asset_) internal view`
- L332: `function getAssetConfiguration( IERC20 asset_ ) public view override returns (AssetConfiguration memory configuration)`
- L339: `function getConfiguredAssets() public view override returns (IERC20[] memory assets)`
- L345: `function supportsInterface(bytes4 interfaceId) public view virtual returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/bases/BasePeriodicTaskManager.sol

구분: source / 정의: BasePeriodicTaskManager

의존 import: `src/interfaces/IPeriodicTask.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `@openzeppelin-4.8.0/interfaces/IERC165.sol`, `src/libraries/AddressStorageArray.sol`, `src/policies/utils/PolicyEnabler.sol`

- L30: `function _addPeriodicTask(address task_, bytes4 customSelector_, uint256 index_) internal`
- L70: `function addPeriodicTask(address task_) external override onlyAdminRole`
- L83: `function addPeriodicTaskAtIndex( address task_, bytes4 customSelector_, uint256 index_ ) external override onlyAdminRole`
- L91: `function _removePeriodicTask(uint256 index_) internal`
- L106: `function removePeriodicTask(address task_) external override onlyAdminRole`
- L121: `function removePeriodicTaskAtIndex(uint256 index_) external override onlyAdminRole`
- L131: `function _executePeriodicTasks() internal`
- L161: `function getPeriodicTaskCount() external view override returns (uint256)`
- L166: `function getPeriodicTaskAtIndex( uint256 index_ ) external view override returns (address, bytes4)`
- L175: `function getPeriodicTasks() external view override returns (address[] memory, bytes4[] memory)`
- L190: `function getPeriodicTaskIndex(address task_) public view override returns (uint256 _index)`
- L204: `function hasPeriodicTask(address task_) public view override returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/bases/interfaces/IAssetManager.sol

구분: source / 정의: IAssetManager

의존 import: `src/interfaces/IERC20.sol`

- L94: `function getOperatorAssets( IERC20 asset_, address operator_ ) external view returns (uint256 shares, uint256 sharesInAssets)`
- L103: `function getAssetConfiguration( IERC20 asset_ ) external view returns (AssetConfiguration memory configuration)`
- L110: `function getConfiguredAssets() external view returns (IERC20[] memory assets)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositFacility/split.t.sol, src/test/policies/DepositManager/addAsset.t.sol, src/test/policies/DepositManager/addAssetPeriod.t.sol, src/test/policies/DepositManager/deposit.t.sol, src/test/policies/DepositManager/setAssetDepositCap.t.sol, src/test/policies/DepositManager/setAssetMinimumDeposit.t.sol, src/test/policies/DepositManager/supportsInterface.t.sol, src/test/policies/DepositRedemptionVault/repayLoan.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/bases/interfaces/IPeriodicTaskManager.sol

구분: source / 정의: IPeriodicTaskManager

의존 import: 없음

- L48: `function addPeriodicTask(address task_) external`
- L57: `function addPeriodicTaskAtIndex(address task_, bytes4 customSelector_, uint256 index_) external`
- L63: `function removePeriodicTask(address task_) external`
- L69: `function removePeriodicTaskAtIndex(uint256 index_) external`
- L76: `function getPeriodicTaskCount() external view returns (uint256 _taskCount)`
- L83: `function getPeriodicTaskAtIndex( uint256 index_ ) external view returns (address _task, bytes4 _customSelector)`
- L91: `function getPeriodicTasks() external view returns (address[] memory _tasks, bytes4[] memory _customSelectors)`
- L100: `function getPeriodicTaskIndex(address task_) external view returns (uint256 _index)`
- L106: `function hasPeriodicTask(address task_) external view returns (bool _exists)`

기존 테스트 참조 후보: src/test/bases/PeriodicTaskManager/execute.t.sol, src/test/policies/Heart.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/external/ClaimTransfer.sol

구분: source / 정의: ClaimTransfer

의존 import: `policies/interfaces/IPOLY.sol`, `interfaces/IgOHM.sol`, `solmate/tokens/ERC20.sol`, `libraries/TransferHelper.sol`

- L43: `constructor(address poly_, address ohm_, address dai_, address gohm_)`
- L56: `function fractionalizeClaim() external`
- L65: `function claim(uint256 amount_) external`
- L86: `function redeemableFor(address user_) external view returns (uint256, uint256)`
- L108: `function approve(address spender_, uint256 amount_) external returns (bool)`
- L123: `function transfer(address to_, uint256 amount_) external returns (bool)`
- L141: `function transferFrom(address from_, address to_, uint256 amount_) external returns (bool)`
- L153: `function _transfer(address from_, address to_, uint256 amount_) internal`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol

## src/external/OlympusAuthority.sol

구분: source / 정의: IOlympusAuthority, OlympusAccessControlled, OlympusAuthority

의존 import: 없음

- L22: `function governor() external view returns (address)`
- L24: `function guardian() external view returns (address)`
- L26: `function policy() external view returns (address)`
- L28: `function vault() external view returns (address)`
- L46: `constructor(IOlympusAuthority _authority)`
- L75: `function setAuthority(IOlympusAuthority _newAuthority) external onlyGovernor`
- L102: `constructor( address _governor, address _guardian, address _policy, address _vault ) OlympusAccessControlled(IOlympusAuthority(address(this)))`
- L120: `function pushGovernor(address _newGovernor, bool _effectiveImmediately) external onlyGovernor`
- L126: `function pushGuardian(address _newGuardian, bool _effectiveImmediately) external onlyGovernor`
- L132: `function pushPolicy(address _newPolicy, bool _effectiveImmediately) external onlyGovernor`
- L138: `function pushVault(address _newVault, bool _effectiveImmediately) external onlyGovernor`
- L146: `function pullGovernor() external`
- L152: `function pullGuardian() external`
- L158: `function pullPolicy() external`
- L164: `function pullVault() external`

기존 테스트 참조 후보: src/test/modules/MINTR.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Emergency.t.sol

## src/external/OlympusERC20.sol

구분: source / 정의: IOlympusAuthority, OlympusAccessControlled, ECDSA, EIP712, IERC20Permit, IERC20, IOHM, SafeMath, Counters, ERC20, ERC20Permit, OlympusERC20Token

의존 import: 없음

- L23: `function governor() external view returns (address)`
- L25: `function guardian() external view returns (address)`
- L27: `function policy() external view returns (address)`
- L29: `function vault() external view returns (address)`
- L47: `constructor(IOlympusAuthority _authority)`
- L76: `function setAuthority(IOlympusAuthority _newAuthority) external onlyGovernor`
- L99: `function _throwError(RecoverError error) private pure`
- L133: `function tryRecover( bytes32 hash, bytes memory signature ) internal pure returns (address, RecoverError)`
- L181: `function recover(bytes32 hash, bytes memory signature) internal pure returns (address)`
- L194: `function tryRecover( bytes32 hash, bytes32 r, bytes32 vs ) internal pure returns (address, RecoverError)`
- L213: `function recover(bytes32 hash, bytes32 r, bytes32 vs) internal pure returns (address)`
- L225: `function tryRecover( bytes32 hash, uint8 v, bytes32 r, bytes32 s ) internal pure returns (address, RecoverError)`
- L260: `function recover(bytes32 hash, uint8 v, bytes32 r, bytes32 s) internal pure returns (address)`
- L274: `function toEthSignedMessageHash(bytes32 hash) internal pure returns (bytes32)`
- L289: `function toTypedDataHash( bytes32 domainSeparator, bytes32 structHash ) internal pure returns (bytes32)`
- L343: `constructor(string memory name, string memory version)`
- L364: `function _domainSeparatorV4() internal view returns (bytes32)`
- L377: `function _buildDomainSeparator( bytes32 typeHash, bytes32 nameHash, bytes32 versionHash ) private view returns (bytes32)`
- L405: `function _hashTypedDataV4(bytes32 structHash) internal view virtual returns (bytes32)`
- L442: `function permit( address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s ) external`
- L459: `function nonces(address owner) external view returns (uint256)`
- L465: `function DOMAIN_SEPARATOR() external view returns (bytes32)`
- L474: `function totalSupply() external view returns (uint256)`
- L479: `function balanceOf(address account) external view returns (uint256)`
- L488: `function transfer(address recipient, uint256 amount) external returns (bool)`
- L497: `function allowance(address owner, address spender) external view returns (uint256)`
- L513: `function approve(address spender, uint256 amount) external returns (bool)`
- L524: `function transferFrom( address sender, address recipient, uint256 amount ) external returns (bool)`
- L548: `function mint(address account_, uint256 amount_) external`
- L550: `function burn(uint256 amount) external`
- L552: `function burnFrom(address account_, uint256 amount_) external`
- L558: `function add(uint256 a, uint256 b) internal pure returns (uint256)`
- L565: `function sub(uint256 a, uint256 b) internal pure returns (uint256)`
- L569: `function sub(uint256 a, uint256 b, string memory errorMessage) internal pure returns (uint256)`
- L576: `function mul(uint256 a, uint256 b) internal pure returns (uint256)`
- L587: `function div(uint256 a, uint256 b) internal pure returns (uint256)`
- L591: `function div(uint256 a, uint256 b, string memory errorMessage) internal pure returns (uint256)`
- L600: `function sqrrt(uint256 a) internal pure returns (uint256 c)`
- L626: `function current(Counter storage counter) internal view returns (uint256)`
- L630: `function increment(Counter storage counter) internal`
- L635: `function decrement(Counter storage counter) internal`
- L660: `constructor(string memory name_, string memory symbol_, uint8 decimals_)`
- L666: `function name() public view returns (string memory)`
- L670: `function symbol() public view returns (string memory)`
- L674: `function decimals() public view virtual returns (uint8)`
- L678: `function totalSupply() public view override returns (uint256)`
- L682: `function balanceOf(address account) public view virtual override returns (uint256)`
- L686: `function transfer(address recipient, uint256 amount) public virtual override returns (bool)`
- L691: `function allowance( address owner, address spender ) public view virtual override returns (uint256)`
- L698: `function approve(address spender, uint256 amount) public virtual override returns (bool)`
- L703: `function transferFrom( address sender, address recipient, uint256 amount ) public virtual override returns (bool)`
- L717: `function increaseAllowance(address spender, uint256 addedValue) public virtual returns (bool)`
- L722: `function decreaseAllowance( address spender, uint256 subtractedValue ) public virtual returns (bool)`
- L737: `function _transfer(address sender, address recipient, uint256 amount) internal virtual`
- L748: `function _mint(address account, uint256 amount) internal virtual`
- L756: `function _burn(address account, uint256 amount) internal virtual`
- L766: `function _approve(address owner, address spender, uint256 amount) internal virtual`
- L774: `function _beforeTokenTransfer(address from_, address to_, uint256 amount_) internal virtual`
- L805: `constructor(string memory name) EIP712(name, "1")`
- L810: `function permit( address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s ) public virtual override`
- L836: `function nonces(address owner) public view virtual override returns (uint256)`
- L844: `function DOMAIN_SEPARATOR() external view override returns (bytes32)`
- L853: `function _useNonce(address owner) internal virtual returns (uint256 current)`
- L865: `constructor( address _authority ) ERC20("Olympus", "OHM", 9) ERC20Permit("Olympus") OlympusAccessControlled(IOlympusAuthority(_authority))`
- L873: `function mint(address account_, uint256 amount_) external override onlyVault`
- L877: `function burn(uint256 amount) external override`
- L881: `function burnFrom(address account_, uint256 amount_) external override`
- L885: `function _burnFrom(address account_, uint256 amount_) internal`

기존 테스트 참조 후보: src/test/libraries/CloneableReceiptToken.t.sol, src/test/libraries/ERC6909Wrappable.t.sol, src/test/modules/DEPOS/PositionTokenRenderer/supportsInterface.t.sol, src/test/modules/DEPOS/supportsInterface.t.sol, src/test/modules/MINTR.t.sol, src/test/modules/PRICE.t.sol, src/test/modules/RANGE.t.sol, src/test/modules/TRSRY.t.sol, src/test/modules/VOTES.t.sol, src/test/periphery/CCIPCrossChainBridge.t.sol, src/test/periphery/CCIPLockReleaseTokenPool.t.sol, src/test/periphery/CoolerComposites.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Burner.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrdersFork.t.sol, src/test/policies/ConvertibleDepositFacility/claimYield.t.sol, src/test/policies/ConvertibleDepositFacility/convert.t.sol, src/test/policies/ConvertibleDepositFacility/reclaim.t.sol, src/test/policies/ConvertibleDepositFacility/setAssetPeriodReclaimRate.t.sol, src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol, src/test/policies/DepositManager/addAsset.t.sol, src/test/policies/DepositManager/addAssetPeriod.t.sol, src/test/policies/DepositManager/deposit.t.sol, src/test/policies/DepositManager/supportsInterface.t.sol, src/test/policies/DepositRedemptionVault/cancelRedemption.t.sol, src/test/policies/DepositRedemptionVault/finishRedemption.t.sol, src/test/policies/DepositRedemptionVault/setAnnualInterestRate.t.sol, src/test/policies/DepositRedemptionVault/setMaxBorrowPercentage.t.sol, src/test/policies/DepositRedemptionVault/startRedemption.t.sol, src/test/policies/DepositRedemptionVault/supportsInterface.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/LegacyBurner.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/policies/Minter.t.sol, src/test/policies/Operator.t.sol, src/test/policies/PriceConfig.t.sol, src/test/policies/ReceiptTokenManager/burn.t.sol, src/test/policies/ReceiptTokenManager/createToken.t.sol, src/test/policies/ReceiptTokenManager/mint.t.sol, src/test/policies/ReceiptTokenManager/supportsInterface.t.sol, src/test/policies/ReserveMigrator.t.sol, src/test/policies/ReserveWrapper.t.sol, src/test/policies/RolesAdmin.t.sol, src/test/policies/TreasuryCustodian.t.sol, src/test/policies/V1Migrator/V1MigratorFork.t.sol, src/test/policies/V1Migrator/migrate.t.sol, src/test/policies/V1Migrator/rescue.t.sol, src/test/policies/VohmVault.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerAuthorization.t.sol, src/test/policies/cooler/MonoCoolerChangedDebt.t.sol, src/test/policies/utils/PolicyEnabler/supportsInterface.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/external/OwnedERC20.sol

구분: source / 정의: OwnedERC20

의존 import: `@openzeppelin-5.3.0/token/ERC20/ERC20.sol`, `@openzeppelin-5.3.0/token/ERC20/extensions/ERC20Burnable.sol`, `@openzeppelin-5.3.0/access/Ownable.sol`

- L10: `constructor( string memory name_, string memory symbol_, address initialOwner_ ) ERC20(name_, symbol_) Ownable(initialOwner_)`
- L18: `function mint(address to, uint256 amount) public virtual onlyOwner`

기존 테스트 참조 후보: src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol

## src/external/bridge/ICCIPClient.sol

구분: source / 정의: ICCIPClient

의존 import: 없음


기존 테스트 참조 후보: src/test/periphery/CCIPCrossChainBridge.t.sol

## src/external/clones/CloneERC20.sol

구분: source / 정의: CloneERC20

의존 import: `@clones-with-immutable-args-1.1.2/Clone.sol`, `src/interfaces/IERC20.sol`

- L26: `function name() external pure returns (string memory)`
- L30: `function symbol() external pure returns (string memory)`
- L34: `function decimals() external pure returns (uint8)`
- L42: `function approve(address spender, uint256 amount) public virtual returns (bool)`
- L50: `function increaseAllowance(address spender, uint256 amount) public virtual returns (bool)`
- L58: `function decreaseAllowance(address spender, uint256 amount) public virtual returns (bool)`
- L66: `function transfer(address to, uint256 amount) public virtual returns (bool)`
- L80: `function transferFrom(address from, address to, uint256 amount) public virtual returns (bool)`
- L102: `function _mint(address to, uint256 amount) internal virtual`
- L114: `function _burn(address from, uint256 amount) internal virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/external/cooler/Cooler.sol

구분: source / 정의: IDelegate, Cooler

의존 import: `solmate/utils/SafeTransferLib.sol`, `solmate/tokens/ERC20.sol`, `clones/Clone.sol`, `./CoolerFactory.sol`, `./CoolerCallback.sol`

- L13: `function delegate(address to_) external`
- L62: `function owner() public pure returns (address _owner)`
- L67: `function collateral() public pure returns (ERC20 _collateral)`
- L72: `function debt() public pure returns (ERC20 _debt)`
- L77: `function factory() public pure returns (CoolerFactory _factory)`
- L101: `function requestLoan( uint256 amount_, uint256 interest_, uint256 loanToCollateral_, uint256 duration_ ) external returns (uint256 reqID)`
- L133: `function rescindRequest(uint256 reqID_) external`
- L155: `function repayLoan(uint256 loanID_, uint256 repayment_) external returns (uint256)`
- L205: `function delegateVoting(address to_) external`
- L217: `function clearRequest( uint256 reqID_, address recipient_, bool isCallback_ ) external returns (uint256 loanID)`
- L271: `function extendLoanTerms(uint256 loanID_, uint8 times_) external`
- L290: `function claimDefaulted(uint256 loanID_) external returns (uint256, uint256, uint256, uint256)`
- L321: `function approveTransfer(address to_, uint256 loanID_) external`
- L330: `function transferOwnership(uint256 loanID_) external`
- L345: `function setRepaymentAddress(uint256 loanID_, address recipient_) external`
- L357: `function collateralFor( uint256 principal_, uint256 loanToCollateral_ ) public view returns (uint256)`
- L369: `function interestFor( uint256 principal_, uint256 rate_, uint256 duration_ ) public pure returns (uint256)`
- L381: `function hasExpired(uint256 loanID_) external view returns (bool)`
- L388: `function isActive(uint256 reqID_) external view returns (bool)`
- L395: `function getRequest(uint256 reqID_) external view returns (Request memory)`
- L402: `function getLoan(uint256 loanID_) external view returns (Loan memory)`

기존 테스트 참조 후보: src/test/external/cooler/Cooler.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/proposals/CoolerV2DelegatesForHohmProposal.t.sol

## src/external/cooler/CoolerCallback.sol

구분: source / 정의: CoolerCallback

의존 import: `./CoolerFactory.sol`

- L17: `constructor(address coolerFactory_)`
- L24: `function isCoolerCallback() external pure returns (bool)`
- L29: `function onRepay(uint256 loanID_, uint256 principlePaid_, uint256 interestPaid_) external`
- L35: `function onDefault( uint256 loanID_, uint256 principle, uint256 interest, uint256 collateral ) external`
- L48: `function _onRepay( uint256 loanID_, uint256 principlePaid_, uint256 interestPaid_ ) internal virtual`
- L55: `function _onDefault( uint256 loanID_, uint256 principle_, uint256 interestDue_, uint256 collateral ) internal virtual`

기존 테스트 참조 후보: src/test/policies/Clearinghouse.t.sol

## src/external/cooler/CoolerFactory.sol

구분: source / 정의: CoolerFactory

의존 import: `solmate/tokens/ERC20.sol`, `clones/ClonesWithImmutableArgs.sol`, `./Cooler.sol`

- L52: `constructor()`
- L62: `function generateCooler(ERC20 collateral_, ERC20 debt_) external returns (address cooler)`
- L94: `function logRequestLoan(uint256 reqID_) external onlyFromFactory`
- L104: `function logRescindRequest(uint256 reqID_) external onlyFromFactory`
- L109: `function logClearRequest(uint256 reqID_, uint256 loanID_) external onlyFromFactory`
- L114: `function logRepayLoan(uint256 loanID_, uint256 repayment_) external onlyFromFactory`
- L119: `function logExtendLoan(uint256 loanID_, uint8 times_) external onlyFromFactory`
- L124: `function logDefaultLoan(uint256 loanID_, uint256 collateral_) external onlyFromFactory`
- L131: `function getCoolerFor( address user_, address collateral_, address debt_ ) public view returns (address)`

기존 테스트 참조 후보: src/test/external/cooler/Cooler.t.sol, src/test/external/cooler/CoolerFactory.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/LoanConsolidatorFork.t.sol

## src/external/cooler/DelegateEscrow.sol

구분: source / 정의: DelegateEscrow

의존 import: `openzeppelin/governance/utils/IVotes.sol`, `solmate/tokens/ERC20.sol`, `solmate/utils/SafeTransferLib.sol`, `clones/Clone.sol`, `src/external/cooler/DelegateEscrowFactory.sol`

- L38: `constructor(address gohm_)`
- L42: `function initialize() external onlyFactory`
- L47: `function delegateAccount() public pure returns (address)`
- L52: `function factory() public pure returns (DelegateEscrowFactory _factory)`
- L59: `function delegate( address onBehalfOf, uint256 gohmAmount ) external returns (uint256 delegatedAmount)`
- L72: `function rescindDelegation( address onBehalfOf, uint256 gohmAmount ) external returns (uint256 delegatedAmount)`
- L89: `function totalDelegated() external view returns (uint256)`

기존 테스트 참조 후보: src/test/external/cooler/DelegateEscrowFactory.t.sol, src/test/modules/DLGTE.t.sol

## src/external/cooler/DelegateEscrowFactory.sol

구분: source / 정의: DelegateEscrowFactory

의존 import: `clones/ClonesWithImmutableArgs.sol`, `src/external/cooler/DelegateEscrow.sol`

- L44: `constructor(address gohm_)`
- L49: `function create(address delegate) external returns (DelegateEscrow escrow)`
- L70: `function logDelegate( address caller, address onBehalfOf, int256 delegationAmountDelta ) external onlyFromFactory`

기존 테스트 참조 후보: src/test/external/cooler/DelegateEscrowFactory.t.sol, src/test/modules/DLGTE.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol

## src/external/cooler/interfaces/ICooler.sol

구분: source / 정의: ICooler

의존 import: `src/interfaces/IERC20.sol`, `src/external/cooler/interfaces/ICoolerFactory.sol`

- L43: `function owner() external view returns (address)`
- L46: `function collateral() external view returns (IERC20)`
- L49: `function debt() external view returns (IERC20)`
- L52: `function factory() external view returns (ICoolerFactory)`
- L64: `function requestLoan( uint256 amount_, uint256 interest_, uint256 loanToCollateral_, uint256 duration_ ) external returns (uint256 requestId)`
- L74: `function rescindRequest(uint256 requestId_) external`
- L84: `function repayLoan(uint256 loanId_, uint256 repayment_) external returns (uint256 collateral)`
- L94: `function clearRequest( uint256 reqID_, address recipient_, bool isCallback_ ) external returns (uint256 loanId)`
- L107: `function extendLoanTerms(uint256 loanId_, uint8 times_) external`
- L116: `function claimDefaulted( uint256 loanID_ ) external returns (uint256 principal, uint256 interestDue, uint256 collateral, uint256 elapsed)`
- L129: `function collateralFor( uint256 principal_, uint256 loanToCollateral_ ) external view returns (uint256 collateral)`
- L140: `function interestFor( uint256 principal_, uint256 rate_, uint256 duration_ ) external view returns (uint256 interest)`
- L150: `function hasExpired(uint256 loanID_) external view returns (bool)`
- L156: `function isActive(uint256 reqID_) external view returns (bool)`
- L162: `function getRequest(uint256 reqID_) external view returns (Request memory)`
- L168: `function getLoan(uint256 loanID_) external view returns (Loan memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/external/cooler/interfaces/ICoolerFactory.sol

구분: source / 정의: ICoolerFactory

의존 import: `src/interfaces/IERC20.sol`

- L34: `function generateCooler(IERC20 collateral_, IERC20 debt_) external returns (address cooler)`
- L44: `function getCoolerFor( address user_, address collateral_, address debt_ ) external view returns (address cooler)`
- L54: `function created(address cooler_) external view returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/external/governance/GovernorBravoDelegate.sol

구분: source / 정의: GovernorBravoDelegate

의존 import: `src/external/governance/lib/ContractUtils.sol`, `@openzeppelin/contracts/utils/cryptography/ECDSA.sol`, `src/interfaces/IgOHM.sol`, `./interfaces/ITimelock.sol`, `./interfaces/IGovernorBravoEvents.sol`, `./abstracts/GovernorBravoStorage.sol`, `src/Kernel.sol`

- L78: `function initialize( address timelock_, address gohm_, address kernel_, address vetoGuardian_, uint256 votingPeriod_, uint256 votingDelay_, uint256 activationGracePeriod_, uint256 proposalThreshold_ ) public virtual`
- L129: `function propose( address[] memory targets, uint256[] memory values, string[] memory signatures, bytes[] memory calldatas, string memory description ) public returns (uint256)`
- L220: `function emergencyPropose( address[] memory targets, uint256[] memory values, string[] memory signatures, bytes[] memory calldatas ) external returns (uint256)`
- L287: `function activate(uint256 proposalId) external`
- L316: `function queue(uint256 proposalId) external`
- L364: `function _queueOrRevertInternal( uint256 proposalId, address target, uint256 value, string memory signature, bytes memory data, uint256 eta ) internal`
- L385: `function execute(uint256 proposalId) external payable`
- L435: `function cancel(uint256 proposalId) external`
- L468: `function veto(uint256 proposalId) external`
- L515: `function castVote(uint256 proposalId, uint8 support) external`
- L531: `function castVoteWithReason( uint256 proposalId, uint8 support, string calldata reason ) external`
- L549: `function castVoteBySig( uint256 proposalId, uint8 support, uint8 v, bytes32 r, bytes32 s ) external`
- L579: `function castVoteInternal( address voter, uint256 proposalId, uint8 support ) internal returns (uint256)`
- L616: `function _setVotingDelay(uint256 newVotingDelay) external`
- L631: `function _setVotingPeriod(uint256 newVotingPeriod) external`
- L647: `function _setProposalThreshold(uint256 newProposalThreshold) external`
- L664: `function _setVetoGuardian(address account) external`
- L677: `function _setPendingAdmin(address newPendingAdmin) external`
- L695: `function _acceptAdmin() external`
- L720: `function _setModuleRiskLevel(bytes5 module_, bool isHighRisk_) external`
- L730: `function _isEmergency() internal view returns (bool)`
- L740: `function _isHighRiskProposal( address[] memory targets, string[] memory signatures, bytes[] memory calldatas ) internal returns (bool)`
- L816: `function getChainIdInternal() internal view returns (uint256)`
- L828: `function getProposalThresholdVotes() public view returns (uint256)`
- L836: `function getQuorumVotes() public view returns (uint256)`
- L844: `function getHighRiskQuorumVotes() public view returns (uint256)`
- L855: `function getProposalQuorum(uint256 proposalId) external view returns (uint256)`
- L864: `function getProposalThreshold(uint256 proposalId) external view returns (uint256)`
- L873: `function getProposalEta(uint256 proposalId) external view returns (uint256)`
- L882: `function getProposalVotes( uint256 proposalId ) external view returns (uint256, uint256, uint256)`
- L897: `function getActions( uint256 proposalId ) external view returns ( address[] memory targets, uint256[] memory values, string[] memory signatures, bytes[] memory calldatas )`
- L919: `function getReceipt(uint256 proposalId, address voter) external view returns (Receipt memory)`
- L928: `function getVoteOutcome(uint256 proposalId) public view returns (bool)`
- L959: `function state(uint256 proposalId) public view returns (ProposalState)`

기존 테스트 참조 후보: src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/proposals/OIP_170.t.sol

## src/external/governance/GovernorBravoDelegator.sol

구분: source / 정의: GovernorBravoDelegator

의존 import: `./interfaces/IGovernorBravoEvents.sol`, `./abstracts/GovernorBravoStorage.sol`

- L10: `constructor( address timelock_, address gohm_, address kernel_, address vetoGuardian_, address implementation_, uint256 votingPeriod_, uint256 votingDelay_, uint256 activationGracePeriod_, uint256 proposalThreshold_ )`
- L50: `function _setImplementation(address implementation_) public`
- L69: `function delegateTo(address callee, bytes memory data) internal`
- L83: `fallback() external payable`

기존 테스트 참조 후보: src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/proposals/OIP_170.t.sol

## src/external/governance/Timelock.sol

구분: source / 정의: Timelock

의존 import: `src/external/governance/lib/ContractUtils.sol`, `./interfaces/ITimelock.sol`

- L71: `constructor(address admin_, uint256 delay_)`
- L78: `function setFirstAdmin(address admin_) public`
- L89: `fallback() external payable`
- L91: `function setDelay(uint256 delay_) public`
- L99: `function acceptAdmin() public`
- L107: `function setPendingAdmin(address pendingAdmin_) public`
- L114: `function queueTransaction( uint256 proposalId, address target, uint256 value, string memory signature, bytes memory data, uint256 eta ) public returns (bytes32)`
- L132: `function cancelTransaction( uint256 proposalId, address target, uint256 value, string memory signature, bytes memory data, uint256 eta ) public`
- L148: `function executeTransaction( uint256 proposalId, address target, uint256 value, string memory signature, bytes memory data, bytes32 codehash, uint256 eta ) public payable returns (bytes memory)`

기존 테스트 참조 후보: src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/OIP_170.t.sol

## src/external/governance/abstracts/GovernorBravoStorage.sol

구분: source / 정의: GovernorBravoDelegatorStorage, GovernorBravoDelegateStorageV1, GovernorBravoDelegateStorageV2

의존 import: `src/interfaces/IgOHM.sol`, `../interfaces/ITimelock.sol`, `src/Kernel.sol`


기존 테스트 참조 후보: src/test/external/governance/GovernorBravoDelegate.t.sol

## src/external/governance/interfaces/IGovernorBravoEvents.sol

구분: source / 정의: IGovernorBravoEventsAndErrors

의존 import: 없음


기존 테스트 참조 후보: 자동 탐지 없음

## src/external/governance/interfaces/ITimelock.sol

구분: source / 정의: ITimelock

의존 import: 없음

- L5: `function delay() external view returns (uint256)`
- L7: `function GRACE_PERIOD() external view returns (uint256)`
- L9: `function acceptAdmin() external`
- L11: `function queuedTransactions(bytes32 hash) external view returns (bool)`
- L13: `function queueTransaction( uint256 proposalId, address target, uint256 value, string calldata signature, bytes calldata data, uint256 eta ) external returns (bytes32)`
- L22: `function cancelTransaction( uint256 proposalId, address target, uint256 value, string calldata signature, bytes calldata data, uint256 eta ) external`
- L31: `function executeTransaction( uint256 proposalId, address target, uint256 value, string calldata signature, bytes calldata data, bytes32 codehash, uint256 eta ) external payable returns (bytes memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/external/governance/lib/ContractUtils.sol

구분: source / 정의: ContractUtils

의존 import: 없음

- L10: `function getCodeHash(address target_) internal view returns (bytes32)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/AggregatorV2V3Interface.sol

구분: source / 정의: AggregatorInterface, AggregatorV3Interface, AggregatorV2V3Interface

의존 import: 없음

- L5: `function latestAnswer() external view returns (int256)`
- L7: `function latestTimestamp() external view returns (uint256)`
- L9: `function latestRound() external view returns (uint256)`
- L11: `function getAnswer(uint256 roundId) external view returns (int256)`
- L13: `function getTimestamp(uint256 roundId) external view returns (uint256)`
- L21: `function decimals() external view returns (uint8)`
- L23: `function description() external view returns (string memory)`
- L25: `function version() external view returns (uint256)`
- L30: `function getRoundData( uint80 _roundId ) external view returns ( uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound )`
- L43: `function latestRoundData() external view returns ( uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound )`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/interfaces/IBondAggregator.sol

구분: source / 정의: IBondAggregator

의존 import: `solmate/tokens/ERC20.sol`, `../interfaces/IBondAuctioneer.sol`, `../interfaces/IBondTeller.sol`

- L13: `function registerAuctioneer(IBondAuctioneer auctioneer_) external`
- L20: `function registerMarket( ERC20 payoutToken_, ERC20 quoteToken_ ) external returns (uint256 marketId)`
- L27: `function getAuctioneer(uint256 id_) external view returns (IBondAuctioneer)`
- L36: `function marketPrice(uint256 id_) external view returns (uint256)`
- L41: `function marketScale(uint256 id_) external view returns (uint256)`
- L50: `function payoutFor( uint256 amount_, uint256 id_, address referrer_ ) external view returns (uint256)`
- L60: `function maxAmountAccepted(uint256 id_, address referrer_) external view returns (uint256)`
- L64: `function isInstantSwap(uint256 id_) external view returns (bool)`
- L68: `function isLive(uint256 id_) external view returns (bool)`
- L72: `function liveMarketsBetween( uint256 firstIndex_, uint256 lastIndex_ ) external view returns (uint256[] memory)`
- L80: `function liveMarketsFor( address token_, bool isPayout_ ) external view returns (uint256[] memory)`
- L89: `function liveMarketsBy( address owner_, uint256 firstIndex_, uint256 lastIndex_ ) external view returns (uint256[] memory)`
- L98: `function marketsFor(address payout_, address quote_) external view returns (uint256[] memory)`
- L107: `function findMarketFor( address payout_, address quote_, uint256 amountIn_, uint256 minAmountOut_, uint256 maxExpiry_ ) external view returns (uint256 id)`
- L116: `function getTeller(uint256 id_) external view returns (IBondTeller)`
- L119: `function currentCapacity(uint256 id_) external view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/Operator.t.sol

## src/interfaces/IBondAuctioneer.sol

구분: source / 정의: IBondAuctioneer

의존 import: `solmate/tokens/ERC20.sol`, `../interfaces/IBondTeller.sol`, `../interfaces/IBondAggregator.sol`

- L13: `function createMarket(bytes memory params_) external returns (uint256)`
- L18: `function closeMarket(uint256 id_) external`
- L26: `function purchaseBond( uint256 id_, uint256 amount_, uint256 minAmountOut_ ) external returns (uint256 payout)`
- L41: `function setIntervals(uint256 id_, uint32[3] calldata intervals_) external`
- L48: `function pushOwnership(uint256 id_, address newOwner_) external`
- L54: `function pullOwnership(uint256 id_) external`
- L67: `function setDefaults(uint32[6] memory defaults_) external`
- L72: `function setAllowNewMarkets(bool status_) external`
- L79: `function setCallbackAuthStatus(address creator_, bool status_) external`
- L85: `function callbackAuthorized(address creator_) external view returns (bool isAuthorized)`
- L97: `function getMarketInfoForPurchase( uint256 id_ ) external view returns ( address owner, address callbackAddr, ERC20 payoutToken, ERC20 quoteToken, uint48 vesting, uint256 maxPayout )`
- L116: `function marketPrice(uint256 id_) external view returns (uint256)`
- L121: `function marketScale(uint256 id_) external view returns (uint256)`
- L130: `function payoutFor( uint256 amount_, uint256 id_, address referrer_ ) external view returns (uint256)`
- L140: `function maxAmountAccepted(uint256 id_, address referrer_) external view returns (uint256)`
- L144: `function isInstantSwap(uint256 id_) external view returns (bool)`
- L148: `function isLive(uint256 id_) external view returns (bool)`
- L152: `function ownerOf(uint256 id_) external view returns (address)`
- L155: `function getTeller() external view returns (IBondTeller)`
- L158: `function getAggregator() external view returns (IBondAggregator)`
- L161: `function currentCapacity(uint256 id_) external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IBondCallback.sol

구분: source / 정의: IBondCallback

의존 import: `solmate/tokens/ERC20.sol`

- L14: `function callback(uint256 id_, uint256 inputAmount_, uint256 outputAmount_) external`
- L20: `function amountsForMarket(uint256 id_) external view returns (uint256 in_, uint256 out_)`
- L26: `function whitelist(address teller_, uint256 id_) external`
- L32: `function blacklist(address teller_, uint256 id_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IBondFixedExpiryTeller.sol

구분: source / 정의: IBondFixedExpiryTeller

의존 import: `solmate/tokens/ERC20.sol`, `interfaces/IBondTeller.sol`

- L11: `function getBondTokenForMarket(uint256 id_) external view returns (ERC20)`
- L19: `function deploy(ERC20 underlying_, uint48 expiry_) external returns (ERC20)`
- L27: `function create( ERC20 underlying_, uint48 expiry_, uint256 amount_ ) external returns (ERC20, uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IBondSDA.sol

구분: source / 정의: IBondSDA

의존 import: `solmate/tokens/ERC20.sol`, `../interfaces/IBondAuctioneer.sol`

- L132: `function marketPrice(uint256 id_) external view override returns (uint256)`
- L138: `function currentDebt(uint256 id_) external view returns (uint256)`
- L144: `function currentControlVariable(uint256 id_) external view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/BondCallback.t.sol, src/test/policies/Operator.t.sol

## src/interfaces/IBondTeller.sol

구분: source / 정의: IBondTeller

의존 import: `solmate/tokens/ERC20.sol`

- L16: `function purchase( address recipient_, address referrer_, uint256 id_, uint256 amount_, uint256 minAmountOut_ ) external returns (uint256, uint48)`
- L27: `function getFee(address referrer_) external view returns (uint48)`
- L32: `function setProtocolFee(uint48 fee_) external`
- L38: `function setCreateFeeDiscount(uint48 discount_) external`
- L43: `function setReferrerFee(uint48 fee_) external`
- L48: `function claimFees(ERC20[] memory tokens_, address to_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IDelegate.sol

구분: source / 정의: IDelegate

의존 import: 없음

- L6: `function delegate(address to_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IDepositReceiptToken.sol

구분: source / 정의: IDepositReceiptToken

의존 import: `src/interfaces/IERC20.sol`

- L16: `function owner() external view returns (address _owner)`
- L18: `function asset() external view returns (IERC20 _asset)`
- L20: `function depositPeriod() external view returns (uint8 _depositPeriod)`
- L22: `function operator() external view returns (address _operator)`

기존 테스트 참조 후보: src/test/libraries/CloneableReceiptToken.t.sol, src/test/policies/ReceiptTokenManager/createToken.t.sol

## src/interfaces/IERC20.sol

구분: source / 정의: IERC20

의존 import: 없음

- L17: `function totalSupply() external view returns (uint256)`
- L20: `function balanceOf(address account) external view returns (uint256)`
- L23: `function transfer(address to, uint256 amount) external returns (bool)`
- L27: `function allowance(address owner, address spender) external view returns (uint256)`
- L31: `function approve(address spender, uint256 amount) external returns (bool)`
- L35: `function transferFrom(address from, address to, uint256 amount) external returns (bool)`
- L38: `function name() external view returns (string memory)`
- L41: `function symbol() external view returns (string memory)`
- L44: `function decimals() external view returns (uint8)`

기존 테스트 참조 후보: src/test/libraries/CloneableReceiptToken.t.sol, src/test/libraries/ERC6909Wrappable.t.sol, src/test/modules/DEPOS/PositionTokenRenderer/supportsInterface.t.sol, src/test/modules/DEPOS/supportsInterface.t.sol, src/test/periphery/CCIPCrossChainBridge.t.sol, src/test/periphery/CCIPLockReleaseTokenPool.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrdersFork.t.sol, src/test/policies/ConvertibleDepositFacility/claimYield.t.sol, src/test/policies/ConvertibleDepositFacility/convert.t.sol, src/test/policies/ConvertibleDepositFacility/reclaim.t.sol, src/test/policies/ConvertibleDepositFacility/setAssetPeriodReclaimRate.t.sol, src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol, src/test/policies/DepositManager/addAsset.t.sol, src/test/policies/DepositManager/addAssetPeriod.t.sol, src/test/policies/DepositManager/deposit.t.sol, src/test/policies/DepositManager/supportsInterface.t.sol, src/test/policies/DepositRedemptionVault/cancelRedemption.t.sol, src/test/policies/DepositRedemptionVault/finishRedemption.t.sol, src/test/policies/DepositRedemptionVault/setAnnualInterestRate.t.sol, src/test/policies/DepositRedemptionVault/setMaxBorrowPercentage.t.sol, src/test/policies/DepositRedemptionVault/startRedemption.t.sol, src/test/policies/DepositRedemptionVault/supportsInterface.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/ReceiptTokenManager/burn.t.sol, src/test/policies/ReceiptTokenManager/createToken.t.sol, src/test/policies/ReceiptTokenManager/mint.t.sol, src/test/policies/ReceiptTokenManager/supportsInterface.t.sol, src/test/policies/ReserveWrapper.t.sol, src/test/policies/V1Migrator/V1MigratorFork.t.sol, src/test/policies/V1Migrator/rescue.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerChangedDebt.t.sol, src/test/policies/utils/PolicyEnabler/supportsInterface.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/interfaces/IERC20BurnableMintable.sol

구분: source / 정의: IERC20BurnableMintable

의존 import: `src/interfaces/IERC20.sol`

- L11: `function mintFor(address to_, uint256 amount_) external`
- L17: `function burnFrom(address from_, uint256 amount_) external`

기존 테스트 참조 후보: src/test/libraries/CloneableReceiptToken.t.sol

## src/interfaces/IERC4626.sol

구분: source / 정의: IERC4626

의존 import: `./IERC20.sol`

- L25: `function asset() external view returns (address assetTokenAddress)`
- L32: `function totalAssets() external view returns (uint256 totalManagedAssets)`
- L45: `function convertToShares(uint256 assets) external view returns (uint256 shares)`
- L58: `function convertToAssets(uint256 shares) external view returns (uint256 assets)`
- L66: `function maxDeposit(address receiver) external view returns (uint256 maxAssets)`
- L81: `function previewDeposit(uint256 assets) external view returns (uint256 shares)`
- L92: `function deposit(uint256 assets, address receiver) external returns (uint256 shares)`
- L99: `function maxMint(address receiver) external view returns (uint256 maxShares)`
- L114: `function previewMint(uint256 shares) external view returns (uint256 assets)`
- L125: `function mint(uint256 shares, address receiver) external returns (uint256 assets)`
- L132: `function maxWithdraw(address owner) external view returns (uint256 maxAssets)`
- L148: `function previewWithdraw(uint256 assets) external view returns (uint256 shares)`
- L160: `function withdraw( uint256 assets, address receiver, address owner ) external returns (uint256 shares)`
- L172: `function maxRedeem(address owner) external view returns (uint256 maxShares)`
- L187: `function previewRedeem(uint256 shares) external view returns (uint256 assets)`
- L199: `function redeem( uint256 shares, address receiver, address owner ) external returns (uint256 assets)`

기존 테스트 참조 후보: src/test/libraries/ERC6909Wrappable.t.sol, src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol, src/test/policies/DepositManager/addAsset.t.sol, src/test/policies/DepositManager/deposit.t.sol, src/test/policies/DepositManager/supportsInterface.t.sol, src/test/policies/DepositRedemptionVault/supportsInterface.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/interfaces/IERC6909Wrappable.sol

구분: source / 정의: IERC6909Wrappable

의존 import: 없음

- L37: `function wrap(uint256 tokenId_, uint256 amount_) external returns (address wrappedToken)`
- L43: `function unwrap(uint256 tokenId_, uint256 amount_) external`
- L49: `function getWrappedToken(uint256 tokenId_) external view returns (address wrappedToken)`
- L57: `function isValidTokenId(uint256 tokenId_) external view returns (bool isValid)`
- L63: `function getWrappableTokens() external view returns (uint256[] memory tokenIds, address[] memory wrappedTokens)`

기존 테스트 참조 후보: src/test/libraries/CloneableReceiptToken.t.sol, src/test/libraries/ERC6909Wrappable.t.sol, src/test/policies/ReceiptTokenManager/burn.t.sol, src/test/policies/ReceiptTokenManager/mint.t.sol, src/test/policies/ReceiptTokenManager/supportsInterface.t.sol

## src/interfaces/IEasyAuction.sol

구분: source / 정의: IEasyAuction

의존 import: `solmate/tokens/ERC20.sol`

- L19: `function initiateAuction( ERC20 tokenToSell, ERC20 biddingToken, uint256 lastCancellation, uint256 auctionEnd, uint96 auctionAmount, uint96 minimumTotalPurchased, uint256 minimumPurchaseAmount, uint256 minFundingThreshold, bool isAtomicClosureAllowed, address accessManager, bytes calldata accessManagerData ) external returns (uint256)`
- L35: `function settleAuction(uint256 auctionId) external returns (bytes32)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IOlympusTokenMigrator.sol

구분: source / 정의: IOlympusTokenMigrator

의존 import: 없음

- L11: `function migrate(uint256 _amount, TYPE _from, TYPE _to) external`
- L13: `function oldSupply() external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IOlympusTreasury.sol

구분: source / 정의: IOlympusTreasury

의존 import: 없음

- L18: `function queue(MANAGING _managing, address _address) external returns (bool)`
- L20: `function toggle( MANAGING _managing, address _address, address _calculator ) external returns (bool)`
- L26: `function isReserveToken(address) external view returns (bool)`
- L28: `function isReserveDepositor(address) external view returns (bool)`
- L30: `function excessReserves() external view returns (uint256)`
- L32: `function valueOf(address _token, uint256 _amount) external view returns (uint256 value_)`
- L34: `function reserveTokenQueue(address) external view returns (uint256)`
- L36: `function reserveDepositorQueue(address) external view returns (uint256)`
- L38: `function deposit( uint256 _amount, address _token, uint256 _profit ) external returns (uint256 send_)`

기존 테스트 참조 후보: src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol

## src/interfaces/IPeriodicTask.sol

구분: source / 정의: IPeriodicTask

의존 import: 없음

- L14: `function execute() external`
- L17: `function supportsInterface(bytes4 interfaceId) external view returns (bool)`

기존 테스트 참조 후보: src/test/bases/PeriodicTaskManager/execute.t.sol, src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/ReserveWrapper.t.sol

## src/interfaces/IStaking.sol

구분: source / 정의: IStaking

의존 import: 없음

- L12: `function OHM() external view returns (address)`
- L14: `function sOHM() external view returns (address)`
- L16: `function gOHM() external view returns (address)`
- L18: `function index() external view returns (uint256)`
- L20: `function supplyInWarmup() external view returns (uint256)`
- L22: `function rebase() external returns (uint256)`
- L24: `function stake( address to_, uint256 amount_, bool rebasing_, bool claim_ ) external returns (uint256)`
- L31: `function unstake( address to_, uint256 amount_, bool trigger_, bool rebasing_ ) external returns (uint256)`
- L38: `function setDistributor(address _distributor) external`
- L40: `function secondsToNextEpoch() external view returns (uint256)`
- L42: `function epoch() external view returns (uint256, uint256, uint256, uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IVersioned.sol

구분: source / 정의: IVersioned

의존 import: 없음

- L12: `function VERSION() external view returns (uint8 major, uint8 minor)`

기존 테스트 참조 후보: src/test/policies/V1Migrator/supportsInterface.t.sol

## src/interfaces/IWETH9.sol

구분: source / 정의: IWETH9

의존 import: 없음

- L7: `function deposit() external payable`
- L10: `function withdraw(uint256) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/IgOHM.sol

구분: source / 정의: IgOHM

의존 import: `src/external/OlympusERC20.sol`

- L7: `function mint(address _to, uint256 _amount) external`
- L9: `function burn(address _from, uint256 _amount) external`
- L11: `function index() external view returns (uint256)`
- L13: `function sOHM() external view returns (address)`
- L15: `function balanceFrom(uint256 _amount) external view returns (uint256)`
- L17: `function balanceTo(uint256 _amount) external view returns (uint256)`
- L19: `function migrate(address _staking, address _sOHM) external`
- L21: `function getPriorVotes(address account, uint256 blockNumber) external view returns (uint256)`
- L23: `function totalSupply() external view override returns (uint256)`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol, src/test/policies/V1Migrator/V1MigratorFork.t.sol, src/test/policies/pOLY.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol

## src/interfaces/IsOHM.sol

구분: source / 정의: IsOHM

의존 import: `src/interfaces/IERC20.sol`

- L7: `function setIndex(uint256 _index) external`
- L9: `function setgOHM(address _gOHM) external`
- L11: `function initialize(address _stakingContract, address _treasury) external`
- L13: `function index() external view returns (uint256)`
- L15: `function gOHM() external view returns (address)`
- L17: `function stakingContract() external view returns (address)`
- L19: `function treasury() external view returns (address)`
- L21: `function circulatingSupply() external view returns (uint256)`
- L23: `function gonsForBalance(uint256 amount) external view returns (uint256)`
- L25: `function balanceForGons(uint256 gons) external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/Uniswap/IUniswapV2ERC20.sol

구분: source / 정의: IUniswapV2ERC20

의존 import: 없음

- L8: `function name() external pure returns (string memory)`
- L10: `function symbol() external pure returns (string memory)`
- L12: `function decimals() external pure returns (uint8)`
- L14: `function totalSupply() external view returns (uint256)`
- L16: `function balanceOf(address owner) external view returns (uint256)`
- L18: `function allowance(address owner, address spender) external view returns (uint256)`
- L20: `function approve(address spender, uint256 value) external returns (bool)`
- L22: `function transfer(address to, uint256 value) external returns (bool)`
- L24: `function transferFrom(address from, address to, uint256 value) external returns (bool)`
- L26: `function DOMAIN_SEPARATOR() external view returns (bytes32)`
- L28: `function PERMIT_TYPEHASH() external pure returns (bytes32)`
- L30: `function nonces(address owner) external view returns (uint256)`
- L32: `function permit( address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s ) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/Uniswap/IUniswapV2Pair.sol

구분: source / 정의: IUniswapV2Pair

의존 import: `./IUniswapV2ERC20.sol`

- L7: `function token0() external view returns (address)`
- L9: `function token1() external view returns (address)`
- L11: `function swap(uint256 amount0Out, uint256 amount1Out, address to, bytes calldata data) external`
- L13: `function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)`
- L18: `function mint(address to) external returns (uint256 liquidity)`
- L20: `function sync() external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/maker-dao/IDaiUsdsMigrator.sol

구분: source / 정의: IDaiUsdsMigrator

의존 import: 없음

- L8: `function dai() external view returns (address)`
- L10: `function daiJoin() external view returns (address)`
- L12: `function daiToUsds(address usr, uint256 wad) external`
- L14: `function usds() external view returns (address)`
- L16: `function usdsJoin() external view returns (address)`
- L18: `function usdsToDai(address usr, uint256 wad) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/interfaces/maker-dao/IERC3156FlashBorrower.sol

구분: source / 정의: IERC3156FlashBorrower

의존 import: 없음

- L29: `function onFlashLoan( address initiator, address token, uint256 amount, uint256 fee, bytes calldata data ) external returns (bytes32)`

기존 테스트 참조 후보: src/test/policies/LoanConsolidatorFork.t.sol

## src/interfaces/maker-dao/IERC3156FlashLender.sol

구분: source / 정의: IERC3156FlashLender

의존 import: `./IERC3156FlashBorrower.sol`

- L27: `function maxFlashLoan(address token) external view returns (uint256)`
- L35: `function flashFee(address token, uint256 amount) external view returns (uint256)`
- L44: `function flashLoan( IERC3156FlashBorrower receiver, address token, uint256 amount, bytes calldata data ) external returns (bool)`

기존 테스트 참조 후보: src/test/policies/LoanConsolidatorFork.t.sol

## src/libraries/AddressStorageArray.sol

구분: source / 정의: AddressStorageArray

의존 import: 없음

- L10: `function insert(address[] storage array, address value_, uint256 index_) internal`
- L28: `function remove(address[] storage array, uint256 index_) internal returns (address)`

기존 테스트 참조 후보: src/test/libraries/AddressStorageArray.t.sol

## src/libraries/CloneableReceiptToken.sol

구분: source / 정의: CloneableReceiptToken

의존 import: `src/interfaces/IERC20.sol`, `src/interfaces/IERC20BurnableMintable.sol`, `src/interfaces/IDepositReceiptToken.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/external/clones/CloneERC20.sol`

- L30: `function owner() public pure returns (address _owner)`
- L36: `function asset() public pure returns (IERC20 _asset)`
- L42: `function depositPeriod() public pure returns (uint8 _depositPeriod)`
- L48: `function operator() public pure returns (address _operator)`
- L54: `function _onlyOwner() internal view`
- L70: `function mintFor(address to_, uint256 amount_) external onlyOwner`
- L82: `function burnFrom(address from_, uint256 amount_) external onlyOwner`
- L88: `function supportsInterface(bytes4 interfaceId_) public pure returns (bool)`

기존 테스트 참조 후보: src/test/libraries/CloneableReceiptToken.t.sol, src/test/libraries/ERC6909Wrappable.t.sol

## src/libraries/CompoundedInterest.sol

구분: source / 정의: CompoundedInterest

의존 import: `solmate/utils/FixedPointMathLib.sol`, `solmate/utils/SignedWadMath.sol`

- L17: `function continuouslyCompounded( uint256 principal, uint256 elapsedSecs, uint96 interestRatePerYear ) internal pure returns (uint256 result)`

기존 테스트 참조 후보: src/test/libraries/CompoundedInterest.t.sol

## src/libraries/DecimalString.sol

구분: source / 정의: DecimalString

의존 import: `./Uint2Str.sol`

- L16: `function toDecimalString( uint256 value_, uint8 valueDecimals_, uint8 decimalPlaces_ ) internal pure returns (string memory)`

기존 테스트 참조 후보: src/test/lib/DecimalString.t.sol

## src/libraries/ERC6909Wrappable.sol

구분: source / 정의: ERC6909Wrappable

의존 import: `src/interfaces/IERC20BurnableMintable.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@openzeppelin-5.3.0/interfaces/draft-IERC6909.sol`, `src/interfaces/IERC6909Wrappable.sol`, `@openzeppelin-5.3.0/token/ERC6909/draft-ERC6909.sol`, `@openzeppelin-5.3.0/token/ERC6909/extensions/draft-ERC6909Metadata.sol`, `@clones-with-immutable-args-1.1.2/ClonesWithImmutableArgs.sol`, `@openzeppelin-5.3.0/utils/structs/EnumerableSet.sol`

- L38: `constructor(address erc20Implementation_)`
- L53: `function _getTokenData(uint256 tokenId_) internal view returns (bytes memory tokenData)`
- L69: `function _getTokenAdditionalData( uint256 tokenId_ ) internal view returns (bytes memory additionalData)`
- L83: `function _mint( address onBehalfOf_, uint256 tokenId_, uint256 amount_, bool shouldWrap_ ) internal onlyValidTokenId(tokenId_)`
- L110: `function _burn( address onBehalfOf_, uint256 tokenId_, uint256 amount_, bool wrapped_ ) internal onlyValidTokenId(tokenId_)`
- L138: `function totalSupply(uint256 tokenId_) public view virtual override returns (uint256)`
- L143: `function _update( address from, address to, uint256 id, uint256 amount ) internal virtual override`
- L166: `function _getWrappedToken( uint256 tokenId_ ) internal returns (IERC20BurnableMintable wrappedToken)`
- L184: `function getWrappedToken(uint256 tokenId_) public view returns (address wrappedToken)`
- L195: `function wrap(uint256 tokenId_, uint256 amount_) public returns (address wrappedToken)`
- L216: `function unwrap(uint256 tokenId_, uint256 amount_) public`
- L230: `function isValidTokenId(uint256 tokenId_) public view returns (bool)`
- L234: `function _onlyValidTokenId(uint256 tokenId_) internal view`
- L245: `function _createWrappableToken( uint256 tokenId_, string memory name_, string memory symbol_, uint8 decimals_, bytes memory additionalMetadata_, bool createWrappedToken_ ) internal`
- L271: `function getWrappableTokens() public view override returns (uint256[] memory tokenIds, address[] memory wrappedTokens)`
- L288: `function supportsInterface( bytes4 interfaceId_ ) public view virtual override(ERC6909, IERC165) returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/libraries/FullMath.sol

구분: source / 정의: FullMath

의존 import: 없음

- L14: `function mulDiv( uint256 a, uint256 b, uint256 denominator ) internal pure returns (uint256 result)`
- L115: `function mulDivUp( uint256 a, uint256 b, uint256 denominator ) internal pure returns (uint256 result)`

기존 테스트 참조 후보: src/test/modules/PRICE.t.sol, src/test/modules/RANGE.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/ConvertibleDepositAuctioneer/bid.t.sol, src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol, src/test/policies/DepositRedemptionVault/borrowAgainstRedemption.t.sol, src/test/policies/DepositRedemptionVault/extendLoan.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Heart.t.sol, src/test/policies/Operator.t.sol, src/test/policies/PriceConfig.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol

## src/libraries/SafeCast.sol

구분: source / 정의: SafeCast

의존 import: 없음

- L7: `function encodeUInt128(uint256 amount) internal pure returns (uint128)`
- L14: `function encodeUInt112(uint256 amount) internal pure returns (uint112)`
- L21: `function encodeUInt96(uint256 amount) internal pure returns (uint96)`
- L28: `function encodeUInt48(uint256 amount) internal pure returns (uint48)`
- L35: `function encodeUInt32(uint256 amount) internal pure returns (uint32)`
- L42: `function encodeUInt16(uint256 amount) internal pure returns (uint16)`
- L49: `function encodeUInt8(uint256 amount) internal pure returns (uint8)`

기존 테스트 참조 후보: src/test/libraries/SafeCast.t.sol, src/test/modules/DLGTE.t.sol

## src/libraries/String.sol

구분: source / 정의: String

의존 import: 없음

- L9: `function truncate32(string memory str_) internal pure returns (string memory)`
- L19: `function substring( string memory str_, uint256 startIndex_, uint256 endIndex_ ) internal pure returns (string memory)`
- L41: `function substringFrom( string memory str_, uint256 startIndex_ ) internal pure returns (string memory)`

기존 테스트 참조 후보: src/test/modules/DEPOS/positionTokenRenderer.t.sol, src/test/modules/DEPOS/tokenURI.t.sol, src/test/policies/DepositManager/addAssetPeriod.t.sol, src/test/policies/ReceiptTokenManager/createToken.t.sol

## src/libraries/Timestamp.sol

구분: source / 정의: Timestamp

의존 import: `./Uint2Str.sol`

- L14: `function toPaddedString( uint48 timestamp ) internal pure returns (string memory, string memory, string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/libraries/TimestampLinkedList.sol

구분: source / 정의: TimestampLinkedList

의존 import: 없음

- L31: `function add(List storage list, uint48 timestamp) internal`
- L61: `function findLastBefore(List storage list, uint48 target) internal view returns (uint48)`
- L77: `function findFirstAfter(List storage list, uint48 target) internal view returns (uint48)`
- L98: `function contains(List storage list, uint48 timestamp) internal view returns (bool)`
- L114: `function getHead(List storage list) internal view returns (uint48)`
- L122: `function getPrevious(List storage list, uint48 timestamp) internal view returns (uint48)`
- L129: `function isEmpty(List storage list) internal view returns (bool)`
- L137: `function length(List storage list) internal view returns (uint256)`
- L155: `function toArray(List storage list) internal view returns (uint48[] memory timestamps)`

기존 테스트 참조 후보: src/test/libraries/TimestampLinkedList.t.sol

## src/libraries/TransferHelper.sol

구분: source / 정의: TransferHelper

의존 import: `solmate/tokens/ERC20.sol`

- L9: `function safeTransferFrom(ERC20 token, address from, address to, uint256 amount) internal`
- L17: `function safeTransfer(ERC20 token, address to, uint256 amount) internal`
- L25: `function safeApprove(ERC20 token, address to, uint256 amount) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/libraries/Uint2Str.sol

구분: source / 정의: 파일 수준 함수

의존 import: 없음

- L7: `function uint2str(uint256 _i) pure returns (string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/modules/BLREG/BLREG.v1.sol

구분: source / 정의: BLREGv1

의존 import: `src/Kernel.sol`

- L31: `function addVault(address vault_) external virtual`
- L35: `function removeVault(address vault_) external virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/modules/BLREG/OlympusBoostedLiquidityRegistry.sol

구분: source / 정의: OlympusBoostedLiquidityRegistry

의존 import: `src/modules/BLREG/BLREG.v1.sol`, `src/Kernel.sol`

- L17: `constructor(Kernel kernel_) Module(kernel_)`
- L20: `function KEYCODE() public pure override returns (Keycode)`
- L25: `function VERSION() public pure override returns (uint8 major, uint8 minor)`
- L35: `function addVault(address vault_) external override permissioned`
- L43: `function removeVault(address vault_) external override permissioned`

기존 테스트 참조 후보: src/test/modules/BLREG.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol

## src/modules/CHREG/CHREG.v1.sol

구분: source / 정의: CHREGv1

의존 import: `src/Kernel.sol`

- L47: `function activateClearinghouse(address clearinghouse_) external virtual`
- L53: `function deactivateClearinghouse(address clearinghouse_) external virtual`

기존 테스트 참조 후보: src/test/modules/CHREG.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/modules/CHREG/OlympusClearinghouseRegistry.sol

구분: source / 정의: OlympusClearinghouseRegistry

의존 import: `src/Kernel.sol`, `modules/CHREG/CHREG.v1.sol`

- L21: `constructor(Kernel kernel_, address active_, address[] memory inactive_) Module(kernel_)`
- L52: `function KEYCODE() public pure override returns (Keycode)`
- L57: `function VERSION() public pure override returns (uint8 major, uint8 minor)`
- L67: `function activateClearinghouse(address clearinghouse_) external override permissioned`
- L101: `function deactivateClearinghouse(address clearinghouse_) external override permissioned`

기존 테스트 참조 후보: src/test/modules/CHREG.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol

## src/modules/DEPOS/DEPOS.v1.sol

구분: source / 정의: DEPOSv1

의존 import: `src/modules/DEPOS/IDepositPositionManager.sol`, `@solmate-6.2.0/tokens/ERC721.sol`, `@openzeppelin-5.3.0/utils/structs/EnumerableSet.sol`, `src/Kernel.sol`


기존 테스트 참조 후보: 자동 탐지 없음

## src/modules/DEPOS/IDepositPositionManager.sol

구분: source / 정의: IDepositPositionManager

의존 import: 없음

- L131: `function wrap(uint256 positionId_) external`
- L142: `function unwrap(uint256 positionId_) external`
- L159: `function mint(MintParams calldata params_) external returns (uint256 _positionId)`
- L169: `function setRemainingDeposit(uint256 positionId_, uint256 amount_) external`
- L179: `function setAdditionalData(uint256 positionId_, bytes calldata additionalData_) external`
- L197: `function split( uint256 positionId_, uint256 amount_, address to_, bool wrap_ ) external returns (uint256 newPositionId)`
- L209: `function getPositionCount() external view returns (uint256 _count)`
- L215: `function getUserPositionIds( address user_ ) external view returns (uint256[] memory _positionIds)`
- L223: `function getPosition(uint256 positionId_) external view returns (Position memory _position)`
- L229: `function isExpired(uint256 positionId_) external view returns (bool _expired)`
- L235: `function isConvertible(uint256 positionId_) external view returns (bool _convertible)`
- L242: `function previewConvert( uint256 positionId_, uint256 amount_ ) external view returns (uint256 _ohmOut)`
- L257: `function setTokenRenderer(address renderer_) external`
- L262: `function getTokenRenderer() external view returns (address _renderer)`

기존 테스트 참조 후보: src/test/modules/DEPOS/mint.t.sol, src/test/modules/DEPOS/positionTokenRenderer.t.sol, src/test/modules/DEPOS/previewConvert.t.sol, src/test/modules/DEPOS/setAdditionalData.t.sol, src/test/modules/DEPOS/setRemainingDeposit.t.sol, src/test/modules/DEPOS/setTokenRenderer.t.sol, src/test/modules/DEPOS/split.t.sol, src/test/modules/DEPOS/supportsInterface.t.sol, src/test/modules/DEPOS/tokenURI.t.sol, src/test/modules/DEPOS/transferFrom.t.sol, src/test/modules/DEPOS/unwrap.t.sol, src/test/modules/DEPOS/wrap.t.sol, src/test/policies/ConvertibleDepositAuctioneer/bid.t.sol, src/test/policies/ConvertibleDepositFacility/convert.t.sol, src/test/policies/ConvertibleDepositFacility/previewConvert.t.sol, src/test/policies/ConvertibleDepositFacility/split.t.sol, src/test/policies/DepositRedemptionVault/cancelRedemption.t.sol, src/test/policies/DepositRedemptionVault/finishRedemption.t.sol, src/test/policies/DepositRedemptionVault/startRedemption.t.sol

## src/modules/DEPOS/IPositionTokenRenderer.sol

구분: source / 정의: IPositionTokenRenderer

의존 import: 없음

- L19: `function tokenURI( address positionManager_, uint256 positionId_ ) external view returns (string memory uri)`

기존 테스트 참조 후보: src/test/modules/DEPOS/PositionTokenRenderer/supportsInterface.t.sol

## src/modules/DEPOS/OlympusDepositPositionManager.sol

구분: source / 정의: OlympusDepositPositionManager

의존 import: `@openzeppelin-5.3.0/utils/introspection/IERC165.sol`, `@solmate-6.2.0/tokens/ERC721.sol`, `@openzeppelin-5.3.0/utils/structs/EnumerableSet.sol`, `src/libraries/FullMath.sol`, `src/modules/DEPOS/DEPOS.v1.sol`, `src/Kernel.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/modules/DEPOS/IPositionTokenRenderer.sol`

- L36: `constructor( address kernel_, address tokenRenderer_ ) Module(Kernel(kernel_)) ERC721("Olympus Deposit Position", "ODP")`
- L46: `function KEYCODE() public pure override returns (Keycode)`
- L51: `function VERSION() public pure override returns (uint8 major, uint8 minor)`
- L65: `function wrap( uint256 positionId_ ) external virtual override onlyValidPosition(positionId_) onlyPositionOwner(positionId_)`
- L90: `function unwrap( uint256 positionId_ ) external virtual override onlyValidPosition(positionId_) onlyPositionOwner(positionId_)`
- L110: `function _create( address operator_, IDepositPositionManager.MintParams memory params_ ) internal returns (uint256 positionId)`
- L159: `function mint( IDepositPositionManager.MintParams calldata params_ ) external virtual override permissioned returns (uint256 positionId)`
- L194: `function setRemainingDeposit( uint256 positionId_, uint256 amount_ ) external virtual override permissioned onlyValidPosition(positionId_) onlyPositionOperator(positionId_)`
- L220: `function setAdditionalData( uint256 positionId_, bytes calldata additionalData_ ) external virtual override permissioned onlyValidPosition(positionId_) onlyPositionOperator(positionId_)`
- L248: `function split( uint256 positionId_, uint256 amount_, address to_, bool wrap_ ) external virtual override permissioned onlyValidPosition(positionId_) onlyPositionOperator(positionId_) returns (uint256 newPositionId)`
- L311: `function tokenURI(uint256 id_) public view virtual override returns (string memory)`
- L321: `function transferFrom(address from_, address to_, uint256 tokenId_) public override`
- L352: `function getPositionCount() external view virtual override returns (uint256)`
- L356: `function _getPosition(uint256 positionId_) internal view returns (Position memory)`
- L365: `function getUserPositionIds( address user_ ) external view virtual override returns (uint256[] memory)`
- L374: `function getPosition( uint256 positionId_ ) external view virtual override returns (Position memory)`
- L385: `function isExpired(uint256 positionId_) external view virtual override returns (bool)`
- L389: `function _isConvertible(Position memory position_) internal pure returns (bool)`
- L400: `function isConvertible(uint256 positionId_) external view virtual override returns (bool)`
- L404: `function _previewConvert( uint256 amount_, uint256 conversionPrice_ ) internal pure returns (uint256)`
- L415: `function previewConvert( uint256 positionId_, uint256 amount_ ) public view virtual override onlyValidPosition(positionId_) returns (uint256)`
- L435: `function _setTokenRenderer(address renderer_) internal`
- L457: `function setTokenRenderer(address renderer_) external virtual override permissioned`
- L462: `function getTokenRenderer() external view virtual override returns (address)`
- L468: `function supportsInterface(bytes4 interfaceId_) public view virtual override returns (bool)`
- L477: `function _onlyValidPosition(uint256 positionId_) internal view`
- L487: `function _onlyPositionOperator(uint256 positionId_) internal view`
- L497: `function _onlyPositionOwner(uint256 positionId_) internal view`

기존 테스트 참조 후보: src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/modules/DEPOS/PositionTokenRenderer.sol

구분: source / 정의: PositionTokenRenderer

의존 import: `src/modules/DEPOS/IPositionTokenRenderer.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `@openzeppelin-5.3.0/utils/introspection/IERC165.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@openzeppelin-5.3.0/utils/Strings.sol`, `@openzeppelin-5.3.0/utils/Base64.sol`, `src/libraries/Timestamp.sol`, `src/libraries/DecimalString.sol`, `src/libraries/FullMath.sol`

- L35: `function tokenURI( address positionManager_, uint256 positionId_ ) external view override returns (string memory)`
- L120: `function _getTimeString(uint48 time_) internal pure returns (string memory)`
- L128: `function _renderSVG( IDepositPositionManager.Position memory position_, string memory cdSymbol_, bool positionIsConvertible_ ) internal view returns (string memory)`
- L189: `function supportsInterface(bytes4 interfaceId_) external pure returns (bool)`

기존 테스트 참조 후보: src/test/modules/DEPOS/PositionTokenRenderer/supportsInterface.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/modules/DLGTE/DLGTE.v1.sol

구분: source / 정의: DLGTEv1

의존 import: `solmate/tokens/ERC20.sol`, `src/Kernel.sol`, `modules/DLGTE/IDLGTE.v1.sol`, `../../interfaces/IERC20.sol`

- L27: `constructor(address gohm_)`
- L34: `function setMaxDelegateAddresses( address account, uint32 maxDelegateAddresses ) external virtual override`
- L40: `function depositUndelegatedGohm(address onBehalfOf, uint256 amount) external virtual override`
- L43: `function withdrawUndelegatedGohm( address onBehalfOf, uint256 amount, uint256 autoRescindMaxNumDelegates ) external virtual override`
- L50: `function applyDelegations( address onBehalfOf, DelegationRequest[] calldata delegationRequests ) external virtual override returns (uint256 totalDelegated, uint256 totalUndelegated, uint256 undelegatedBalance)`
- L60: `function rescindDelegations( address onBehalfOf, uint256 requestedUndelegatedBalance, uint256 maxNumDelegates ) external virtual override returns (uint256 totalRescinded, uint256 newUndelegatedBalance)`
- L67: `function policyAccountBalances( address policy, address account ) external view virtual override returns (uint256 gOhmBalance)`
- L73: `function accountDelegationsList( address account, uint256 startIndex, uint256 maxItems ) external view virtual override returns (AccountDelegation[] memory delegations)`
- L80: `function accountDelegationSummary( address account ) external view virtual returns ( uint256 totalGOhm, uint256 delegatedGOhm, uint256 numDelegateAddresses, uint256 maxAllowedDelegateAddresses )`
- L94: `function totalDelegatedTo(address delegate) external view virtual returns (uint256)`
- L97: `function maxDelegateAddresses( address account ) external view virtual override returns (uint32 result)`
- L102: `function gOHM() external view override returns (IERC20)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/modules/DLGTE/IDLGTE.v1.sol

구분: source / 정의: IDLGTEv1

의존 import: `../../interfaces/IERC20.sol`

- L50: `function setMaxDelegateAddresses(address account, uint32 maxDelegateAddresses) external`
- L58: `function depositUndelegatedGohm(address onBehalfOf, uint256 amount) external`
- L69: `function withdrawUndelegatedGohm( address onBehalfOf, uint256 amount, uint256 autoRescindMaxNumDelegates ) external`
- L81: `function applyDelegations( address onBehalfOf, DelegationRequest[] calldata delegationRequests ) external returns (uint256 totalDelegated, uint256 totalUndelegated, uint256 undelegatedBalance)`
- L103: `function rescindDelegations( address onBehalfOf, uint256 requestedUndelegatedBalance, uint256 maxNumDelegates ) external returns (uint256 totalRescinded, uint256 newUndelegatedBalance)`
- L113: `function policyAccountBalances( address policy, address account ) external view returns (uint256 gOhmBalance)`
- L124: `function accountDelegationsList( address account, uint256 startIndex, uint256 maxItems ) external view returns (AccountDelegation[] memory delegations)`
- L133: `function accountDelegationSummary( address account ) external view returns ( uint256 totalGOhm, uint256 delegatedGOhm, uint256 numDelegateAddresses, uint256 maxAllowedDelegateAddresses )`
- L149: `function totalDelegatedTo(address delegate) external view returns (uint256)`
- L154: `function maxDelegateAddresses(address account) external view returns (uint32 result)`
- L157: `function gOHM() external view returns (IERC20)`
- L160: `function DEFAULT_MAX_DELEGATE_ADDRESSES() external view returns (uint32)`

기존 테스트 참조 후보: src/test/modules/DLGTE.t.sol, src/test/periphery/CoolerComposites.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/cooler/MonoCoolerCollateral.t.sol, src/test/policies/cooler/MonoCoolerLiquidations.t.sol

## src/modules/DLGTE/OlympusGovDelegation.sol

구분: source / 정의: OlympusGovDelegation

의존 import: `openzeppelin/utils/structs/EnumerableMap.sol`, `solmate/utils/SafeTransferLib.sol`, `solmate/tokens/ERC20.sol`, `src/Kernel.sol`, `modules/DLGTE/IDLGTE.v1.sol`, `modules/DLGTE/DLGTE.v1.sol`, `src/external/cooler/DelegateEscrow.sol`, `src/external/cooler/DelegateEscrowFactory.sol`, `libraries/SafeCast.sol`

- L67: `constructor( Kernel kernel_, address gohm_, DelegateEscrowFactory delegateEscrowFactory_ ) Module(kernel_) DLGTEv1(gohm_)`
- L76: `function KEYCODE() public pure override returns (Keycode)`
- L81: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L91: `function depositUndelegatedGohm( address onBehalfOf, uint256 amount ) external override permissioned`
- L110: `function withdrawUndelegatedGohm( address onBehalfOf, uint256 amount, uint256 autoRescindMaxNumDelegates ) external override permissioned`
- L150: `function rescindDelegations( address onBehalfOf, uint256 requestedUndelegatedBalance, uint256 maxNumDelegates ) external override permissioned returns (uint256 totalRescinded, uint256 newUndelegatedBalance)`
- L174: `function applyDelegations( address onBehalfOf, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external override permissioned returns ( uint256 appliedDelegationAmounts, uint256 appliedUndelegationAmounts, uint256 undelegatedBalance )`
- L205: `function setMaxDelegateAddresses( address account, uint32 maxDelegates ) external override permissioned`
- L218: `function policyAccountBalances( address policy, address account ) external view override returns (uint256 gOhmBalance)`
- L226: `function accountDelegationsList( address account, uint256 startIndex, uint256 maxItems ) external view override returns (IDLGTEv1.AccountDelegation[] memory delegations)`
- L260: `function totalDelegatedTo(address delegate) external view override returns (uint256)`
- L266: `function accountDelegationSummary( address account ) external view override returns ( uint256 , uint256 , uint256 , uint256 )`
- L291: `function maxDelegateAddresses(address account) external view override returns (uint32 result)`
- L300: `function _applyDelegations( address onBehalfOf, AccountState storage aState, uint256 undelegatedBalance, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) private returns ( uint256 appliedDelegationAmounts, uint256 appliedUndelegationAmounts, uint256 newUndelegatedBalance )`
- L341: `function _maxDelegateAddresses( AccountState storage aState ) private returns (uint32 maxDelegates)`
- L350: `function _applyDelegation( address onBehalfOf, uint256 undelegatedBalance, uint32 maxDelegates, EnumerableMap.AddressToUintMap storage acctDelegatedAmounts, IDLGTEv1.DelegationRequest calldata delegationRequest ) private returns (uint256 delegatedAmount, uint256 undelegatedAmount)`
- L412: `function _addDelegation( address onBehalfOf, address delegate, uint256 delegatedAmount, EnumerableMap.AddressToUintMap storage acctDelegatedAmounts, uint32 maxDelegates ) private`
- L435: `function _autoRescindDelegations( address onBehalfOf, uint256 requestedUndelegatedBalance, AccountState storage aState, uint256 totalAccountGOhm, uint256 maxNumDelegates ) private returns (uint256 totalRescinded, uint256 newUndelegatedBalance)`
- L500: `function _rescindDelegation( address onBehalfOf, address delegate, uint256 delegatedBalance, uint256 rescindAmount, EnumerableMap.AddressToUintMap storage acctDelegatedAmounts ) private`

기존 테스트 참조 후보: src/test/modules/DLGTE.t.sol, src/test/policies/cooler/MonoCoolerAdmin.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol

## src/modules/INSTR/INSTR.v1.sol

구분: source / 정의: INSTRv1

의존 import: `src/Kernel.sol`

- L28: `function getInstructions( uint256 instructionsId_ ) external virtual returns (Instruction[] memory)`
- L33: `function store(Instruction[] calldata instructions_) external virtual returns (uint256)`

기존 테스트 참조 후보: src/test/modules/INSTR.t.sol

## src/modules/INSTR/OlympusInstructions.sol

구분: source / 정의: OlympusInstructions

의존 import: `src/modules/INSTR/INSTR.v1.sol`, `src/Kernel.sol`

- L13: `constructor(Kernel kernel_) Module(kernel_)`
- L16: `function KEYCODE() public pure override returns (Keycode)`
- L21: `function VERSION() public pure override returns (uint8 major, uint8 minor)`
- L31: `function getInstructions( uint256 instructionsId_ ) public view override returns (Instruction[] memory)`
- L38: `function store( Instruction[] calldata instructions_ ) external override permissioned returns (uint256)`

기존 테스트 참조 후보: src/test/modules/INSTR.t.sol, src/test/policies/Parthenon.t.sol

## src/modules/MINTR/MINTR.v1.sol

구분: source / 정의: MINTRv1

의존 import: `src/external/OlympusERC20.sol`, `src/Kernel.sol`

- L41: `function mintOhm(address to_, uint256 amount_) external virtual`
- L44: `function burnOhm(address from_, uint256 amount_) external virtual`
- L48: `function increaseMintApproval(address policy_, uint256 amount_) external virtual`
- L51: `function decreaseMintApproval(address policy_, uint256 amount_) external virtual`
- L54: `function deactivate() external virtual`
- L57: `function activate() external virtual`

기존 테스트 참조 후보: src/test/policies/Clearinghouse.t.sol, src/test/policies/ConvertibleDepositFacility/convert.t.sol, src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol

## src/modules/MINTR/OlympusMinter.sol

구분: source / 정의: OlympusMinter

의존 import: `src/modules/MINTR/MINTR.v1.sol`, `src/Kernel.sol`

- L13: `constructor(Kernel kernel_, address ohm_) Module(kernel_)`
- L19: `function KEYCODE() public pure override returns (Keycode)`
- L24: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L34: `function mintOhm(address to_, uint256 amount_) external override permissioned onlyWhileActive`
- L50: `function burnOhm( address from_, uint256 amount_ ) external override permissioned onlyWhileActive`
- L62: `function increaseMintApproval(address policy_, uint256 amount_) external override permissioned`
- L74: `function decreaseMintApproval(address policy_, uint256 amount_) external override permissioned`
- L84: `function deactivate() external override permissioned`
- L89: `function activate() external override permissioned`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol, src/test/modules/MINTR.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Burner.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol, src/test/policies/Distributor.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Heart.t.sol, src/test/policies/LegacyBurner.t.sol, src/test/policies/Minter.t.sol, src/test/policies/Operator.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPoolFork.t.sol, src/test/policies/cooler/MonoCoolerAdmin.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/pOLY.t.sol

## src/modules/PRICE/OlympusPrice.sol

구분: source / 정의: OlympusPrice

의존 import: `interfaces/AggregatorV2V3Interface.sol`, `src/modules/PRICE/PRICE.v1.sol`, `src/Kernel.sol`

- L20: `constructor( Kernel kernel_, AggregatorV2V3Interface ohmEthPriceFeed_, uint48 ohmEthUpdateThreshold_, AggregatorV2V3Interface reserveEthPriceFeed_, uint48 reserveEthUpdateThreshold_, uint48 observationFrequency_, uint48 movingAverageDuration_, uint256 minimumTargetPrice_ ) Module(kernel_)`
- L67: `function KEYCODE() public pure override returns (Keycode)`
- L72: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L82: `function updateMovingAverage() external override permissioned`
- L106: `function initialize( uint256[] memory startObservations_, uint48 lastObservationTime_ ) external override permissioned`
- L137: `function changeMovingAverageDuration( uint48 movingAverageDuration_ ) external override permissioned`
- L162: `function changeObservationFrequency( uint48 observationFrequency_ ) external override permissioned`
- L192: `function changeUpdateThresholds( uint48 ohmEthUpdateThreshold_, uint48 reserveEthUpdateThreshold_ ) external override permissioned`
- L202: `function changeMinimumTargetPrice(uint256 minimumTargetPrice_) external override permissioned`
- L213: `function getCurrentPrice() public view override returns (uint256)`
- L257: `function getLastPrice() external view override returns (uint256)`
- L264: `function getMovingAverage() public view override returns (uint256)`
- L270: `function getTargetPrice() external view override returns (uint256)`

기존 테스트 참조 후보: src/test/modules/PRICE.t.sol, src/test/policies/PriceConfig.t.sol

## src/modules/PRICE/PRICE.v1.sol

구분: source / 정의: PRICEv1

의존 import: `interfaces/AggregatorV2V3Interface.sol`, `src/Kernel.sol`

- L83: `function updateMovingAverage() external virtual`
- L91: `function initialize( uint256[] memory startObservations_, uint48 lastObservationTime_ ) external virtual`
- L101: `function changeMovingAverageDuration(uint48 movingAverageDuration_) external virtual`
- L107: `function changeObservationFrequency(uint48 observationFrequency_) external virtual`
- L113: `function changeUpdateThresholds( uint48 ohmEthUpdateThreshold_, uint48 reserveEthUpdateThreshold_ ) external virtual`
- L121: `function changeMinimumTargetPrice(uint256 minimumTargetPrice_) external virtual`
- L124: `function getCurrentPrice() external view virtual returns (uint256)`
- L127: `function getLastPrice() external view virtual returns (uint256)`
- L130: `function getMovingAverage() external view virtual returns (uint256)`
- L134: `function getTargetPrice() external view virtual returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/modules/RANGE/OlympusRange.sol

구분: source / 정의: OlympusRange

의존 import: `solmate/tokens/ERC20.sol`, `src/modules/RANGE/RANGE.v2.sol`, `src/Kernel.sol`

- L21: `constructor( Kernel kernel_, ERC20 ohm_, ERC20 reserve_, uint256 thresholdFactor_, uint256[2] memory lowSpreads_, uint256[2] memory highSpreads_ ) Module(kernel_)`
- L71: `function KEYCODE() public pure override returns (Keycode)`
- L76: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L86: `function updateCapacity(bool high_, uint256 capacity_) external override permissioned`
- L115: `function updatePrices(uint256 target_) external override permissioned`
- L139: `function regenerate(bool high_, uint256 capacity_) external override permissioned`
- L160: `function updateMarket( bool high_, uint256 market_, uint256 marketCapacity_ ) public override permissioned`
- L183: `function setSpreads( bool high_, uint256 cushionSpread_, uint256 wallSpread_ ) external override permissioned`
- L211: `function setThresholdFactor(uint256 thresholdFactor_) external override permissioned`
- L224: `function range() external view override returns (Range memory)`
- L229: `function capacity(bool high_) external view override returns (uint256)`
- L238: `function active(bool high_) external view override returns (bool)`
- L247: `function price(bool high_, bool wall_) external view override returns (uint256)`
- L264: `function spread(bool high_, bool wall_) external view override returns (uint256)`
- L281: `function market(bool high_) external view override returns (uint256)`
- L290: `function lastActive(bool high_) external view override returns (uint256)`

기존 테스트 참조 후보: src/test/modules/RANGE.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Operator.t.sol

## src/modules/RANGE/RANGE.v1.sol

구분: source / 정의: RANGEv1

의존 import: `solmate/tokens/ERC20.sol`, `src/Kernel.sol`

- L73: `function updateCapacity(bool high_, uint256 capacity_) external virtual`
- L78: `function updatePrices(uint256 movingAverage_) external virtual`
- L84: `function regenerate(bool high_, uint256 capacity_) external virtual`
- L91: `function updateMarket(bool high_, uint256 market_, uint256 marketCapacity_) external virtual`
- L98: `function setSpreads(uint256 cushionSpread_, uint256 wallSpread_) external virtual`
- L104: `function setThresholdFactor(uint256 thresholdFactor_) external virtual`
- L107: `function range() external view virtual returns (Range memory)`
- L111: `function capacity(bool high_) external view virtual returns (uint256)`
- L115: `function active(bool high_) external view virtual returns (bool)`
- L120: `function price(bool wall_, bool high_) external view virtual returns (uint256)`
- L124: `function spread(bool wall_) external view virtual returns (uint256)`
- L128: `function market(bool high_) external view virtual returns (uint256)`
- L132: `function lastActive(bool high_) external view virtual returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/modules/RANGE/RANGE.v2.sol

구분: source / 정의: RANGEv2

의존 import: `solmate/tokens/ERC20.sol`, `src/Kernel.sol`

- L68: `function updateCapacity(bool high_, uint256 capacity_) external virtual`
- L73: `function updatePrices(uint256 target_) external virtual`
- L79: `function regenerate(bool high_, uint256 capacity_) external virtual`
- L86: `function updateMarket(bool high_, uint256 market_, uint256 marketCapacity_) external virtual`
- L94: `function setSpreads(bool high_, uint256 cushionSpread_, uint256 wallSpread_) external virtual`
- L100: `function setThresholdFactor(uint256 thresholdFactor_) external virtual`
- L103: `function range() external view virtual returns (Range memory)`
- L107: `function capacity(bool high_) external view virtual returns (uint256)`
- L111: `function active(bool high_) external view virtual returns (bool)`
- L116: `function price(bool high_, bool wall_) external view virtual returns (uint256)`
- L121: `function spread(bool high_, bool wall_) external view virtual returns (uint256)`
- L125: `function market(bool high_) external view virtual returns (uint256)`
- L129: `function lastActive(bool high_) external view virtual returns (uint256)`

기존 테스트 참조 후보: src/test/modules/RANGE.t.sol

## src/modules/RGSTY/OlympusContractRegistry.sol

구분: source / 정의: OlympusContractRegistry

의존 import: `src/Kernel.sol`, `./RGSTY.v1.sol`

- L25: `constructor(address kernel_) Module(Kernel(kernel_))`
- L32: `function KEYCODE() public pure override returns (Keycode)`
- L37: `function VERSION() public pure override returns (uint8 major, uint8 minor)`
- L62: `function registerImmutableContract( bytes5 name_, address contractAddress_ ) external override permissioned`
- L109: `function registerContract( bytes5 name_, address contractAddress_ ) external override permissioned`
- L149: `function updateContract(bytes5 name_, address contractAddress_) external override permissioned`
- L172: `function deregisterContract(bytes5 name_) external override permissioned`
- L188: `function getImmutableContract(bytes5 name_) external view override returns (address)`
- L197: `function getImmutableContractNames() external view override returns (bytes5[] memory)`
- L204: `function getContract(bytes5 name_) external view override returns (address)`
- L214: `function getContractNames() external view override returns (bytes5[] memory)`
- L225: `function _validateContractName(bytes5 name_) internal pure`
- L257: `function _removeContractName(bytes5 name_) internal`
- L274: `function _refreshDependents() internal`

기존 테스트 참조 후보: src/test/modules/RGSTY.t.sol, src/test/policies/ContractRegistryAdmin.t.sol, src/test/policies/LoanConsolidatorFork.t.sol

## src/modules/RGSTY/RGSTY.v1.sol

구분: source / 정의: RGSTYv1

의존 import: `src/Kernel.sol`

- L61: `function registerImmutableContract(bytes5 name_, address contractAddress_) external virtual`
- L68: `function registerContract(bytes5 name_, address contractAddress_) external virtual`
- L75: `function updateContract(bytes5 name_, address contractAddress_) external virtual`
- L81: `function deregisterContract(bytes5 name_) external virtual`
- L89: `function getImmutableContract(bytes5 name_) external view virtual returns (address)`
- L95: `function getContract(bytes5 name_) external view virtual returns (address)`
- L100: `function getImmutableContractNames() external view virtual returns (bytes5[] memory)`
- L105: `function getContractNames() external view virtual returns (bytes5[] memory)`

기존 테스트 참조 후보: src/test/modules/RGSTY.t.sol, src/test/policies/ContractRegistryAdmin.t.sol

## src/modules/ROLES/OlympusRoles.sol

구분: source / 정의: RolesConsumer, OlympusRoles

의존 import: `src/modules/ROLES/ROLES.v1.sol`, `src/Kernel.sol`

- L24: `constructor(Kernel kernel_) Module(kernel_)`
- L27: `function KEYCODE() public pure override returns (Keycode)`
- L32: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L42: `function saveRole(bytes32 role_, address addr_) external override permissioned`
- L54: `function removeRole(bytes32 role_, address addr_) external override permissioned`
- L67: `function requireRole(bytes32 role_, address caller_) external view override`
- L72: `function ensureValidRole(bytes32 role_) public pure override`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol, src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/modules/ROLES.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Burner.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/ContractRegistryAdmin.t.sol, src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol, src/test/policies/Distributor.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Heart.t.sol, src/test/policies/LegacyBurner.t.sol, src/test/policies/Minter.t.sol, src/test/policies/Operator.t.sol, src/test/policies/PriceConfig.t.sol, src/test/policies/ReserveMigrator.t.sol, src/test/policies/ReserveWrapper.t.sol, src/test/policies/RolesAdmin.t.sol, src/test/policies/TreasuryCustodian.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPoolFork.t.sol, src/test/policies/cooler/CoolerLtvOracle.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/pOLY.t.sol

## src/modules/ROLES/ROLES.v1.sol

구분: source / 정의: ROLESv1

의존 import: `src/Kernel.sol`

- L28: `function saveRole(bytes32 role_, address addr_) external virtual`
- L31: `function removeRole(bytes32 role_, address addr_) external virtual`
- L35: `function requireRole(bytes32 role_, address caller_) external virtual`
- L38: `function ensureValidRole(bytes32 role_) external pure virtual`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol, src/test/modules/ROLES.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/ContractRegistryAdmin.t.sol, src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol, src/test/policies/DepositManager/rescue.t.sol, src/test/policies/Distributor.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/Heart.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/policies/Minter.t.sol, src/test/policies/Operator.t.sol, src/test/policies/PriceConfig.t.sol, src/test/policies/ReserveWrapper.t.sol, src/test/policies/RolesAdmin.t.sol, src/test/policies/TreasuryCustodian.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/cooler/CoolerLtvOracle.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerAccess.t.sol, src/test/policies/pOLY.t.sol, src/test/policies/utils/PolicyAdmin/onlyAdminRole.t.sol, src/test/policies/utils/PolicyAdmin/onlyEmergencyRole.t.sol, src/test/policies/utils/PolicyEnabler/enable.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol

## src/modules/TRSRY/OlympusTreasury.sol

구분: source / 정의: OlympusTreasury

의존 import: `solmate/tokens/ERC20.sol`, `solmate/utils/ReentrancyGuard.sol`, `libraries/TransferHelper.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/Kernel.sol`

- L20: `constructor(Kernel kernel_) Module(kernel_)`
- L25: `function KEYCODE() public pure override returns (Keycode)`
- L30: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L40: `function increaseWithdrawApproval( address withdrawer_, ERC20 token_, uint256 amount_ ) external override permissioned`
- L56: `function decreaseWithdrawApproval( address withdrawer_, ERC20 token_, uint256 amount_ ) external override permissioned`
- L70: `function withdrawReserves( address to_, ERC20 token_, uint256 amount_ ) public override permissioned onlyWhileActive`
- L85: `function increaseDebtorApproval( address debtor_, ERC20 token_, uint256 amount_ ) external override permissioned`
- L96: `function decreaseDebtorApproval( address debtor_, ERC20 token_, uint256 amount_ ) external override permissioned`
- L107: `function incurDebt( ERC20 token_, uint256 amount_ ) external override permissioned onlyWhileActive`
- L123: `function repayDebt( address debtor_, ERC20 token_, uint256 amount_ ) external override permissioned nonReentrant`
- L147: `function setDebt( address debtor_, ERC20 token_, uint256 amount_ ) external override permissioned`
- L163: `function deactivate() external override permissioned`
- L168: `function activate() external override permissioned`
- L177: `function getReserveBalance(ERC20 token_) external view override returns (uint256)`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol, src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/modules/TRSRY.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Burner.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/Distributor.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Heart.t.sol, src/test/policies/LegacyBurner.t.sol, src/test/policies/Operator.t.sol, src/test/policies/ReserveMigrator.t.sol, src/test/policies/ReserveWrapper.t.sol, src/test/policies/TreasuryCustodian.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/pOLY.t.sol

## src/modules/TRSRY/TRSRY.v1.sol

구분: source / 정의: TRSRYv1

의존 import: `solmate/tokens/ERC20.sol`, `src/Kernel.sol`

- L65: `function increaseWithdrawApproval( address withdrawer_, ERC20 token_, uint256 amount_ ) external virtual`
- L72: `function decreaseWithdrawApproval( address withdrawer_, ERC20 token_, uint256 amount_ ) external virtual`
- L79: `function withdrawReserves(address to_, ERC20 token_, uint256 amount_) external virtual`
- L83: `function increaseDebtorApproval( address debtor_, ERC20 token_, uint256 amount_ ) external virtual`
- L90: `function decreaseDebtorApproval( address debtor_, ERC20 token_, uint256 amount_ ) external virtual`
- L97: `function incurDebt(ERC20 token_, uint256 amount_) external virtual`
- L102: `function repayDebt(address debtor_, ERC20 token_, uint256 amount_) external virtual`
- L105: `function setDebt(address debtor_, ERC20 token_, uint256 amount_) external virtual`
- L108: `function getReserveBalance(ERC20 token_) external view virtual returns (uint256)`
- L111: `function deactivate() external virtual`
- L114: `function activate() external virtual`

기존 테스트 참조 후보: src/test/modules/TRSRY.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/modules/VOTES/OlympusVotes.sol

구분: source / 정의: OlympusVotes

의존 import: `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `src/modules/VOTES/VOTES.v1.sol`, `src/Kernel.sol`

- L15: `constructor( Kernel kernel_, ERC20 gOhm_ ) Module(kernel_) ERC4626(gOhm_, "Olympus Votes", "vOHM")`
- L23: `function KEYCODE() public pure override returns (Keycode)`
- L28: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L37: `function deposit( uint256 assets_, address receiver_ ) public override permissioned returns (uint256)`
- L45: `function mint( uint256 shares_, address receiver_ ) public override permissioned returns (uint256)`
- L53: `function withdraw( uint256 assets_, address receiver_, address owner_ ) public override permissioned returns (uint256)`
- L61: `function redeem( uint256 shares_, address receiver_, address owner_ ) public override permissioned returns (uint256)`
- L70: `function transfer(address to_, uint256 amt_) public override permissioned returns (bool)`
- L75: `function transferFrom( address from_, address to_, uint256 amount_ ) public override permissioned returns (bool)`
- L84: `function resetActionTimestamp(address _wallet) external override permissioned`
- L92: `function totalAssets() public view override returns (uint256)`

기존 테스트 참조 후보: src/test/modules/VOTES.t.sol, src/test/policies/Parthenon.t.sol, src/test/policies/VohmVault.t.sol

## src/modules/VOTES/VOTES.v1.sol

구분: source / 정의: VOTESv1

의존 import: `solmate/mixins/ERC4626.sol`, `solmate/tokens/ERC20.sol`, `src/Kernel.sol`

- L18: `function resetActionTimestamp(address wallet_) external virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/periphery/CoolerComposites.sol

구분: source / 정의: CoolerComposites

의존 import: `../interfaces/IERC20.sol`, `../policies/interfaces/cooler/IMonoCooler.sol`, `./interfaces/ICoolerComposites.sol`, `src/modules/DLGTE/IDLGTE.v1.sol`, `./interfaces/IEnabler.sol`, `solmate/tokens/ERC20.sol`, `solmate/utils/SafeTransferLib.sol`, `solmate/auth/Owned.sol`

- L32: `constructor(IMonoCooler cooler_, address owner_) Owned(owner_)`
- L47: `function addCollateralAndBorrow( IMonoCooler.Authorization memory authorization, IMonoCooler.Signature calldata signature, uint128 collateralAmount, uint128 borrowAmount, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external onlyEnabled`
- L64: `function repayAndRemoveCollateral( IMonoCooler.Authorization memory authorization, IMonoCooler.Signature calldata signature, uint128 repayAmount, uint128 collateralAmount, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external onlyEnabled`
- L91: `function collateralToken() external view returns (IERC20)`
- L96: `function debtToken() external view returns (IERC20)`
- L108: `function enable(bytes calldata) external onlyOwner`
- L120: `function disable(bytes calldata) external onlyEnabled onlyOwner`

기존 테스트 참조 후보: src/test/periphery/CoolerComposites.t.sol

## src/periphery/CoolerV2Migrator.sol

구분: source / 정의: CoolerV2Migrator

의존 import: `src/interfaces/maker-dao/IERC3156FlashBorrower.sol`, `src/interfaces/maker-dao/IERC3156FlashLender.sol`, `src/interfaces/maker-dao/IDaiUsdsMigrator.sol`, `./interfaces/ICoolerV2Migrator.sol`, `./interfaces/IEnabler.sol`, `solmate/utils/ReentrancyGuard.sol`, `src/libraries/SafeCast.sol`, `solmate/utils/SafeTransferLib.sol`, `solmate/tokens/ERC20.sol`, `solmate/auth/Owned.sol`, `src/external/cooler/Cooler.sol`, `src/modules/CHREG/CHREG.v1.sol`, `src/policies/interfaces/cooler/IMonoCooler.sol`, `src/external/cooler/interfaces/ICoolerFactory.sol`, `src/modules/DLGTE/IDLGTE.v1.sol`

- L102: `constructor( address owner_, address coolerV2_, address dai_, address usds_, address gohm_, address migrator_, address flash_, address chreg_, address[] memory coolerFactories_ ) Owned(owner_)`
- L155: `function previewConsolidate( address[] memory coolers_ ) external view onlyEnabled returns (uint256 collateralAmount, uint256 borrowAmount)`
- L207: `function consolidate( address[] memory coolers_, address newOwner_, IMonoCooler.Authorization memory authorization_, IMonoCooler.Signature calldata signature_, IDLGTEv1.DelegationRequest[] calldata delegationRequests_ ) external onlyEnabled nonReentrant`
- L316: `function onFlashLoan( address initiator_, address, uint256 amount_, uint256, bytes calldata params_ ) external override returns (bytes32)`
- L390: `function _handleRepayments( Cooler cooler_, ERC20 debtToken_, uint256 numLoans_ ) internal returns (uint256 principal, uint256 interest, uint256 collateral)`
- L421: `function _getDebtForCooler( Cooler cooler_, address[] memory clearinghouses_ ) internal view returns ( uint256 coolerPrincipal, uint256 coolerInterest, uint256 coolerCollateral, address debtToken, uint8 numLoans )`
- L463: `function _isValidCooler(address cooler_) internal view returns (bool)`
- L473: `function _inArray(address[] memory array_, address item_) internal pure returns (bool)`
- L487: `function _getClearinghouses() internal view returns (address[] memory clearinghouses)`
- L501: `function addCoolerFactory(address coolerFactory_) external onlyOwner`
- L520: `function removeCoolerFactory(address coolerFactory_) external onlyOwner`
- L540: `function getCoolerFactories() external view returns (address[] memory coolerFactories)`
- L552: `function enable(bytes calldata) external onlyOwner`
- L564: `function disable(bytes calldata) external onlyEnabled onlyOwner`

기존 테스트 참조 후보: src/test/periphery/CoolerV2Migrator.t.sol

## src/periphery/PeripheryEnabler.sol

구분: source / 정의: PeripheryEnabler

의존 import: `src/periphery/interfaces/IEnabler.sol`

- L20: `function _onlyEnabled() internal view`
- L29: `function _onlyDisabled() internal view`
- L42: `function _onlyOwner() internal view virtual`
- L56: `function _enable(bytes calldata enableData_) internal virtual`
- L59: `function enable(bytes calldata enableData_) external onlyDisabled`
- L83: `function _disable(bytes calldata disableData_) internal virtual`
- L86: `function disable(bytes calldata disableData_) external onlyEnabled`
- L102: `function supportsInterface(bytes4 interfaceId) public view virtual returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/periphery/bridge/CCIPCrossChainBridge.sol

구분: source / 정의: CCIPCrossChainBridge

의존 import: `src/interfaces/IERC20.sol`, `@chainlink-ccip-1.6.0/ccip/interfaces/IRouterClient.sol`, `src/periphery/interfaces/ICCIPCrossChainBridge.sol`, `src/external/bridge/ICCIPClient.sol`, `solmate/auth/Owned.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/Client.sol`, `src/periphery/PeripheryEnabler.sol`, `@chainlink-ccip-1.6.0/ccip/applications/CCIPReceiver.sol`

- L50: `constructor( address ohm_, address ccipRouter_, address owner_ ) Owned(owner_) CCIPReceiver(ccipRouter_)`
- L67: `function _buildCCIPMessage( bytes memory to_, uint256 amount_, bytes memory data_, bytes memory extraArgs_ ) internal view returns (Client.EVM2AnyMessage memory)`
- L88: `function _getSVMExtraArgs( uint64 dstChainSelector_, bytes32 to_ ) internal view returns (bytes memory)`
- L104: `function _getEVMExtraArgs(uint64 dstChainSelector_) internal view returns (bytes memory)`
- L114: `function _getEVMData( uint64 dstChainSelector_, address to_ ) internal view returns (bytes memory recipient, bytes memory data, bytes memory extraArgs)`
- L135: `function _getSVMData( uint64 dstChainSelector_, bytes32 to_ ) internal view returns (bytes memory recipient, bytes memory data, bytes memory extraArgs)`
- L155: `function getFeeSVM( uint64 dstChainSelector_, bytes32 to_, uint256 amount_ ) external view returns (uint256 fee_)`
- L175: `function getFeeEVM( uint64 dstChainSelector_, address to_, uint256 amount_ ) external view returns (uint256 fee_)`
- L195: `function _sendOhm( uint64 dstChainSelector_, bytes memory to_, uint256 amount_, bytes memory data_, bytes memory extraArgs_ ) internal returns (bytes32)`
- L248: `function sendToSVM( uint64 dstChainSelector_, bytes32 to_, uint256 amount_ ) external payable onlyEnabled returns (bytes32)`
- L266: `function sendToEVM( uint64 dstChainSelector_, address to_, uint256 amount_ ) external payable onlyEnabled returns (bytes32)`
- L285: `function withdraw(address recipient_) external onlyOwner`
- L307: `function _ccipReceive(Client.Any2EVMMessage memory message_) internal override`
- L339: `function _receiveMessage(Client.Any2EVMMessage memory message_) internal`
- L374: `function receiveMessage(Client.Any2EVMMessage calldata message_) external`
- L389: `function retryFailedMessage(bytes32 messageId_) external`
- L407: `function getFailedMessage( bytes32 messageId_ ) external view returns (ICCIPClient.Any2EVMMessage memory)`
- L435: `function setTrustedRemoteEVM(uint64 dstChainSelector_, address to_) external onlyOwner`
- L441: `function unsetTrustedRemoteEVM(uint64 dstChainSelector_) external onlyOwner`
- L452: `function getTrustedRemoteEVM( uint64 dstChainSelector_ ) external view returns (TrustedRemoteEVM memory)`
- L459: `function setTrustedRemoteSVM(uint64 dstChainSelector_, bytes32 to_) external onlyOwner`
- L465: `function unsetTrustedRemoteSVM(uint64 dstChainSelector_) external onlyOwner`
- L476: `function getTrustedRemoteSVM( uint64 dstChainSelector_ ) external view returns (TrustedRemoteSVM memory)`
- L485: `function setGasLimit(uint64 dstChainSelector_, uint32 gasLimit_) external onlyOwner`
- L491: `function getGasLimit(uint64 dstChainSelector_) external view returns (uint32)`
- L498: `function getCCIPRouter() external view returns (address)`
- L502: `function supportsInterface( bytes4 interfaceId_ ) public view virtual override(CCIPReceiver, PeripheryEnabler) returns (bool)`
- L514: `function _enable(bytes calldata) internal override`
- L517: `function _disable(bytes calldata) internal override`
- L520: `function _onlyOwner() internal view override`

기존 테스트 참조 후보: src/test/periphery/CCIPCrossChainBridge.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPoolFork.t.sol

## src/periphery/interfaces/ICCIPCrossChainBridge.sol

구분: source / 정의: ICCIPCrossChainBridge

의존 import: `src/external/bridge/ICCIPClient.sol`

- L88: `function getFeeSVM( uint64 dstChainSelector_, bytes32 to_, uint256 amount_ ) external view returns (uint256 fee_)`
- L102: `function getFeeEVM( uint64 dstChainSelector_, address to_, uint256 amount_ ) external view returns (uint256 fee_)`
- L115: `function sendToSVM( uint64 dstChainSelector_, bytes32 to_, uint256 amount_ ) external payable returns (bytes32 messageId)`
- L128: `function sendToEVM( uint64 dstChainSelector_, address to_, uint256 amount_ ) external payable returns (bytes32 messageId)`
- L140: `function getFailedMessage( bytes32 messageId_ ) external view returns (ICCIPClient.Any2EVMMessage memory)`
- L147: `function retryFailedMessage(bytes32 messageId_) external`
- L155: `function withdraw(address recipient_) external`
- L164: `function setTrustedRemoteEVM(uint64 dstChainSelector_, address to_) external`
- L170: `function unsetTrustedRemoteEVM(uint64 dstChainSelector_) external`
- L176: `function getTrustedRemoteEVM( uint64 dstChainSelector_ ) external view returns (TrustedRemoteEVM memory)`
- L185: `function setTrustedRemoteSVM(uint64 dstChainSelector_, bytes32 to_) external`
- L191: `function unsetTrustedRemoteSVM(uint64 dstChainSelector_) external`
- L198: `function getTrustedRemoteSVM( uint64 dstChainSelector_ ) external view returns (TrustedRemoteSVM memory)`
- L208: `function setGasLimit(uint64 dstChainSelector_, uint32 gasLimit_) external`
- L215: `function getGasLimit(uint64 dstChainSelector_) external view returns (uint32)`
- L222: `function getCCIPRouter() external view returns (address)`

기존 테스트 참조 후보: src/test/periphery/CCIPCrossChainBridge.t.sol

## src/periphery/interfaces/ICoolerComposites.sol

구분: source / 정의: ICoolerComposites

의존 import: `../../modules/DLGTE/IDLGTE.v1.sol`, `../../policies/interfaces/cooler/IMonoCooler.sol`, `../../interfaces/IERC20.sol`

- L21: `function addCollateralAndBorrow( IMonoCooler.Authorization memory authorization, IMonoCooler.Signature calldata signature, uint128 collateralAmount, uint128 borrowAmount, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external`
- L37: `function repayAndRemoveCollateral( IMonoCooler.Authorization memory authorization, IMonoCooler.Signature calldata signature, uint128 repayAmount, uint128 collateralAmount, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external`
- L48: `function COOLER() external view returns (IMonoCooler)`
- L51: `function collateralToken() external view returns (IERC20)`
- L54: `function debtToken() external view returns (IERC20)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/periphery/interfaces/ICoolerV2Migrator.sol

구분: source / 정의: ICoolerV2Migrator

의존 import: `src/policies/interfaces/cooler/IMonoCooler.sol`, `src/modules/DLGTE/IDLGTE.v1.sol`

- L54: `function previewConsolidate( address[] calldata coolers_ ) external view returns (uint256 collateralAmount, uint256 borrowAmount)`
- L78: `function consolidate( address[] memory coolers_, address newOwner_, IMonoCooler.Authorization memory authorization_, IMonoCooler.Signature calldata signature_, IDLGTEv1.DelegationRequest[] calldata delegationRequests_ ) external`
- L91: `function addCoolerFactory(address coolerFactory_) external`
- L96: `function removeCoolerFactory(address coolerFactory_) external`
- L101: `function getCoolerFactories() external view returns (address[] memory coolerFactories)`

기존 테스트 참조 후보: src/test/periphery/CoolerV2Migrator.t.sol

## src/periphery/interfaces/IEnabler.sol

구분: source / 정의: IEnabler

의존 import: 없음

- L28: `function isEnabled() external view returns (bool enabled)`
- L34: `function enable(bytes calldata enableData_) external`
- L40: `function disable(bytes calldata disableData_) external`

기존 테스트 참조 후보: src/test/periphery/CCIPCrossChainBridge.t.sol, src/test/periphery/CoolerComposites.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/Burner.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol, src/test/policies/ConvertibleDepositFacility/disable.t.sol, src/test/policies/ConvertibleDepositFacility/enable.t.sol, src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol, src/test/policies/DepositManager/addAsset.t.sol, src/test/policies/DepositManager/supportsInterface.t.sol, src/test/policies/DepositRedemptionVault/supportsInterface.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/V1Migrator/disable.t.sol, src/test/policies/V1Migrator/migrate.t.sol, src/test/policies/V1Migrator/supportsInterface.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/utils/PolicyEnabler/disable.t.sol, src/test/policies/utils/PolicyEnabler/enable.t.sol, src/test/policies/utils/PolicyEnabler/onlyDisabled.t.sol, src/test/policies/utils/PolicyEnabler/onlyEnabled.t.sol, src/test/policies/utils/PolicyEnabler/supportsInterface.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/BondCallback.sol

구분: source / 정의: BondCallback

의존 import: `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `solmate/utils/ReentrancyGuard.sol`, `interfaces/IBondCallback.sol`, `interfaces/IBondAggregator.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/Operator.sol`, `src/Kernel.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`

- L52: `constructor(Kernel kernel_, IBondAggregator aggregator_, ERC20 ohm_) Policy(kernel_)`
- L58: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L83: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L100: `function whitelist( address teller_, uint256 id_ ) external override onlyRole("callback_whitelist")`
- L176: `function blacklist( address teller_, uint256 id_ ) external override onlyRole("callback_whitelist")`
- L188: `function callback( uint256 id_, uint256 inputAmount_, uint256 outputAmount_ ) external override nonReentrant`
- L251: `function batchToTreasury(ERC20[] memory tokens_) external onlyRole("callback_admin")`
- L274: `function setOperator(Operator operator_) external onlyRole("callback_admin")`
- L284: `function useWrappedVersion( address payoutToken_, address wrappedToken_ ) external onlyRole("callback_admin")`
- L296: `function amountsForMarket( uint256 id_ ) external view override returns (uint256 in_, uint256 out_)`

기존 테스트 참조 후보: src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/Operator.t.sol

## src/policies/BondManager.sol

구분: source / 정의: BondManager

의존 import: `solmate/tokens/ERC20.sol`, `src/external/OlympusERC20.sol`, `src/Kernel.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/ROLES/OlympusRoles.sol`, `interfaces/IBondAuctioneer.sol`, `interfaces/IBondCallback.sol`, `interfaces/IBondFixedExpiryTeller.sol`, `interfaces/IEasyAuction.sol`

- L93: `constructor( Kernel kernel_, address fixedExpiryAuctioneer_, address fixedExpiryTeller_, address gnosisEasyAuction_, address ohm_ ) Policy(kernel_)`
- L107: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L129: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L146: `function createFixedExpiryBondMarket( uint256 capacity_, uint48 bondTerm_ ) external onlyRole("bondmanager_admin") returns (uint256 marketId)`
- L190: `function createBatchAuction( uint96 capacity_, uint48 bondTerm_ ) external onlyRole("bondmanager_admin") returns (uint256 auctionId)`
- L232: `function closeFixedExpiryBondMarket(uint256 marketId_) external onlyRole("bondmanager_admin")`
- L238: `function settleBatchAuction(uint256 auctionId_) external onlyRole("bondmanager_admin")`
- L254: `function setFixedExpiryParameters( uint256 initialPrice_, uint256 minPrice_, uint48 auctionTime_, uint32 debtBuffer_, uint32 depositInterval_, bool capacityInQuote_ ) external onlyRole("bondmanager_admin")`
- L278: `function setBatchAuctionParameters( uint48 auctionCancelTime_, uint48 auctionTime_, uint96 minPctSold_, uint256 minBuyAmount_, uint256 minFundingThreshold_ ) external onlyRole("bondmanager_admin")`
- L296: `function setCallback(IBondCallback newCallback_) external onlyRole("bondmanager_admin")`
- L306: `function emergencyShutdownFixedExpiryMarket( uint256 marketId_ ) external onlyRole("bondmanager_admin")`
- L317: `function emergencySetApproval( address contract_, uint256 amount_ ) external onlyRole("bondmanager_admin")`
- L326: `function emergencyWithdraw(uint256 amount_) external onlyRole("bondmanager_admin")`

기존 테스트 참조 후보: src/test/policies/BondManager.t.sol, src/test/policies/LegacyBurner.t.sol

## src/policies/BoostedLiquidity/BLVaultLido.sol

구분: source / 정의: BLVaultLido

의존 import: `policies/BoostedLiquidity/interfaces/IBLVaultLido.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManagerLido.sol`, `policies/BoostedLiquidity/BLVaultManagerLido.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `src/external/OlympusERC20.sol`, `solmate/tokens/ERC20.sol`, `clones/Clone.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`

- L56: `constructor()`
- L60: `function initializeClone() external`
- L67: `function owner() public pure returns (address)`
- L71: `function manager() public pure returns (BLVaultManagerLido)`
- L75: `function TRSRY() public pure returns (address)`
- L79: `function MINTR() public pure returns (address)`
- L83: `function ohm() public pure returns (OlympusERC20Token)`
- L87: `function wsteth() public pure returns (ERC20)`
- L91: `function aura() public pure returns (ERC20)`
- L95: `function bal() public pure returns (ERC20)`
- L99: `function vault() public pure returns (IVault)`
- L103: `function liquidityPool() public pure returns (IBasePool)`
- L107: `function pid() public pure returns (uint256)`
- L111: `function auraBooster() public pure returns (IAuraBooster)`
- L115: `function auraRewardPool() public pure returns (IAuraRewardPool)`
- L119: `function fee() public pure returns (uint64)`
- L155: `function deposit( uint256 amount_, uint256 minLpAmount_ ) external override onlyWhileActive onlyOwner nonReentrant returns (uint256 lpAmountOut)`
- L231: `function withdraw( uint256 lpAmount_, uint256[] calldata minTokenAmountsBalancer_, uint256 minTokenAmountUser_, bool claim_ ) external override onlyOwner nonReentrant returns (uint256, uint256)`
- L295: `function emergencyWithdraw( uint256 lpAmount_, uint256[] calldata minTokenAmounts_ ) external override onlyWhileInactive onlyOwner nonReentrant returns (uint256, uint256)`
- L331: `function claimRewards() external override onlyWhileActive onlyOwner nonReentrant`
- L344: `function canWithdraw() external view override returns (bool)`
- L349: `function getLpBalance() public view override returns (uint256)`
- L354: `function getUserPairShare() public view override returns (uint256)`
- L377: `function getOutstandingRewards() public view override returns (RewardsData[] memory)`
- L413: `function _joinBalancerPool( uint256 ohmAmount_, uint256 wstethAmount_, uint256 minLpAmount_ ) internal`
- L445: `function _exitBalancerPool(uint256 lpAmount_, uint256[] calldata minTokenAmounts_) internal`
- L474: `function _sendRewards() internal`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol

## src/policies/BoostedLiquidity/BLVaultLusd.sol

구분: source / 정의: BLVaultLusd

의존 import: `policies/BoostedLiquidity/interfaces/IBLVault.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManager.sol`, `policies/BoostedLiquidity/BLVaultManagerLusd.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `src/external/OlympusERC20.sol`, `solmate/tokens/ERC20.sol`, `clones/Clone.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`

- L59: `constructor()`
- L63: `function initializeClone() external`
- L70: `function owner() public pure returns (address)`
- L74: `function manager() public pure returns (BLVaultManagerLusd)`
- L78: `function TRSRY() public pure returns (address)`
- L82: `function MINTR() public pure returns (address)`
- L86: `function ohm() public pure returns (OlympusERC20Token)`
- L90: `function lusd() public pure returns (ERC20)`
- L94: `function aura() public pure returns (ERC20)`
- L98: `function bal() public pure returns (ERC20)`
- L102: `function vault() public pure returns (IVault)`
- L106: `function liquidityPool() public pure returns (IBasePool)`
- L110: `function pid() public pure returns (uint256)`
- L114: `function auraBooster() public pure returns (IAuraBooster)`
- L118: `function auraRewardPool() public pure returns (IAuraRewardPool)`
- L122: `function fee() public pure returns (uint64)`
- L158: `function deposit( uint256 amount_, uint256 minLpAmount_ ) external override onlyWhileActive onlyOwner nonReentrant returns (uint256 lpAmountOut)`
- L234: `function withdraw( uint256 lpAmount_, uint256[] calldata minTokenAmountsBalancer_, uint256 minTokenAmountUser_, bool claim_ ) external override onlyOwner nonReentrant returns (uint256, uint256)`
- L297: `function emergencyWithdraw( uint256 lpAmount_, uint256[] calldata minTokenAmounts_ ) external override onlyWhileInactive onlyOwner nonReentrant returns (uint256, uint256)`
- L333: `function claimRewards() external override onlyWhileActive onlyOwner nonReentrant`
- L346: `function canWithdraw() external view override returns (bool)`
- L351: `function getLpBalance() public view override returns (uint256)`
- L356: `function getUserPairShare() public view override returns (uint256)`
- L380: `function getOutstandingRewards() public view override returns (RewardsData[] memory)`
- L416: `function _joinBalancerPool( uint256 ohmAmount_, uint256 lusdAmount_, uint256 minLpAmount_ ) internal`
- L448: `function _exitBalancerPool(uint256 lpAmount_, uint256[] calldata minTokenAmounts_) internal`
- L477: `function _sendRewards() internal`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol

## src/policies/BoostedLiquidity/BLVaultManagerLido.sol

구분: source / 정의: BLVaultManagerLido

의존 import: `src/modules/MINTR/MINTR.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/BLREG/BLREG.v1.sol`, `src/Kernel.sol`, `interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/ILido.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultLido.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManagerLido.sol`, `policies/BoostedLiquidity/BLVaultLido.sol`, `src/external/OlympusERC20.sol`, `clones/ClonesWithImmutableArgs.sol`

- L98: `constructor( Kernel kernel_, TokenData memory tokenData_, BalancerData memory balancerData_, AuraData memory auraData_, address auraMiningLib_, OracleFeed memory ohmEthPriceFeed_, OracleFeed memory ethUsdPriceFeed_, OracleFeed memory stethUsdPriceFeed_, address implementation_, uint256 ohmLimit_, uint64 fee_, uint48 minWithdrawalDelay_ ) Policy(kernel_)`
- L157: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L171: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L207: `function deployVault() external override onlyWhileActive returns (address vault)`
- L249: `function mintOhmToVault(uint256 amount_) external override onlyWhileActive onlyVault`
- L262: `function burnOhmFromVault(uint256 amount_) external override onlyWhileActive onlyVault`
- L282: `function increaseTotalLp(uint256 amount_) external override onlyWhileActive onlyVault`
- L287: `function decreaseTotalLp(uint256 amount_) external override onlyWhileActive onlyVault`
- L297: `function canWithdraw(address user_) external view override returns (bool)`
- L303: `function getLpBalance(address user_) external view override returns (uint256)`
- L309: `function getUserPairShare(address user_) external view override returns (uint256)`
- L315: `function getOutstandingRewards( address user_ ) external view override returns (RewardsData[] memory)`
- L327: `function getMaxDeposit() external view override returns (uint256)`
- L340: `function getExpectedLpAmount(uint256 amount_) external override returns (uint256 bptAmount)`
- L383: `function getExpectedTokensOutProtocol( uint256 lpAmount_ ) external override returns (uint256[] memory expectedTokenAmounts)`
- L413: `function getExpectedPairTokenOutUser( uint256 lpAmount_ ) external override returns (uint256 expectedTknAmount)`
- L452: `function getRewardTokens() external view override returns (address[] memory)`
- L471: `function getRewardRate( address rewardToken_ ) external view override returns (uint256 rewardRate)`
- L500: `function getPoolOhmShare() public view override returns (uint256)`
- L518: `function getOhmSupplyChangeData() external view override returns (uint256 poolOhmShare, uint256 mintedOhm, uint256 netBurnedOhm)`
- L541: `function getOhmTknPrice() public view override returns (uint256)`
- L562: `function getTknOhmPrice() public view override returns (uint256)`
- L583: `function getOhmTknPoolPrice() public view override returns (uint256)`
- L600: `function emergencyBurnOhm(uint256 amount_) external override onlyRole("liquidityvault_admin")`
- L606: `function setLimit(uint256 newLimit_) external override onlyRole("liquidityvault_admin")`
- L612: `function setFee(uint64 newFee_) external override onlyRole("liquidityvault_admin")`
- L618: `function setWithdrawalDelay( uint48 newDelay_ ) external override onlyRole("liquidityvault_admin")`
- L625: `function changeUpdateThresholds( uint48 ohmEthUpdateThreshold_, uint48 ethUsdUpdateThreshold_, uint48 stethUsdUpdateThreshold_ ) external onlyRole("liquidityvault_admin")`
- L636: `function activate() external override onlyRole("liquidityvault_admin")`
- L644: `function deactivate() external override onlyRole("emergency_admin")`
- L655: `function _validatePrice( AggregatorV3Interface priceFeed_, uint48 updateThreshold_ ) internal view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol

## src/policies/BoostedLiquidity/BLVaultManagerLusd.sol

구분: source / 정의: BLVaultManagerLusd

의존 import: `src/modules/MINTR/MINTR.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/BLREG/BLREG.v1.sol`, `src/Kernel.sol`, `interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IBLVault.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManager.sol`, `policies/BoostedLiquidity/BLVaultLusd.sol`, `src/external/OlympusERC20.sol`, `clones/ClonesWithImmutableArgs.sol`

- L99: `constructor( Kernel kernel_, TokenData memory tokenData_, BalancerData memory balancerData_, AuraData memory auraData_, address auraMiningLib_, OracleFeed memory ohmEthPriceFeed_, OracleFeed memory ethUsdPriceFeed_, OracleFeed memory lusdUsdPriceFeed_, address implementation_, uint256 ohmLimit_, uint64 fee_, uint48 minWithdrawalDelay_ ) Policy(kernel_)`
- L158: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L172: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L208: `function deployVault() external override onlyWhileActive returns (address vault)`
- L250: `function mintOhmToVault(uint256 amount_) external override onlyWhileActive onlyVault`
- L263: `function burnOhmFromVault(uint256 amount_) external override onlyWhileActive onlyVault`
- L283: `function increaseTotalLp(uint256 amount_) external override onlyWhileActive onlyVault`
- L288: `function decreaseTotalLp(uint256 amount_) external override onlyWhileActive onlyVault`
- L298: `function canWithdraw(address user_) external view override returns (bool)`
- L304: `function getLpBalance(address user_) external view override returns (uint256)`
- L310: `function getUserPairShare(address user_) external view override returns (uint256)`
- L316: `function getOutstandingRewards( address user_ ) external view override returns (RewardsData[] memory)`
- L328: `function getMaxDeposit() external view override returns (uint256)`
- L341: `function getExpectedLpAmount(uint256 amount_) external override returns (uint256 bptAmount)`
- L384: `function getExpectedTokensOutProtocol( uint256 lpAmount_ ) external override returns (uint256[] memory expectedTokenAmounts)`
- L417: `function getExpectedPairTokenOutUser( uint256 lpAmount_ ) external override returns (uint256 expectedTknAmount)`
- L456: `function getRewardTokens() external view override returns (address[] memory)`
- L475: `function getRewardRate( address rewardToken_ ) external view override returns (uint256 rewardRate)`
- L504: `function getPoolOhmShare() public view override returns (uint256)`
- L522: `function getOhmSupplyChangeData() external view override returns (uint256 poolOhmShare, uint256 mintedOhm, uint256 netBurnedOhm)`
- L545: `function getOhmTknPrice() public view override returns (uint256)`
- L563: `function getTknOhmPrice() public view override returns (uint256)`
- L581: `function getOhmTknPoolPrice() public view override returns (uint256)`
- L598: `function emergencyBurnOhm(uint256 amount_) external override onlyRole("liquidityvault_admin")`
- L604: `function setLimit(uint256 newLimit_) external override onlyRole("liquidityvault_admin")`
- L610: `function setFee(uint64 newFee_) external override onlyRole("liquidityvault_admin")`
- L616: `function setWithdrawalDelay( uint48 newDelay_ ) external override onlyRole("liquidityvault_admin")`
- L622: `function changeUpdateThresholds( uint48 ohmEthUpdateThreshold_, uint48 ethUsdUpdateThreshold_, uint48 lusdUsdUpdateThreshold_ ) external onlyRole("liquidityvault_admin")`
- L633: `function activate() external override onlyRole("liquidityvault_admin")`
- L641: `function deactivate() external override onlyRole("emergency_admin")`
- L652: `function _validatePrice( AggregatorV3Interface priceFeed_, uint48 updateThreshold_ ) internal view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol

## src/policies/BoostedLiquidity/interfaces/IAura.sol

구분: source / 정의: IAuraBooster, IAuraRewardPool, IAuraMiningLib, ISTASHToken

의존 import: 없음

- L6: `function deposit(uint256 pid_, uint256 amount_, bool stake_) external returns (bool)`
- L11: `function balanceOf(address account_) external view returns (uint256)`
- L13: `function earned(address account_) external view returns (uint256)`
- L15: `function rewardRate() external view returns (uint256)`
- L17: `function rewardToken() external view returns (address)`
- L19: `function extraRewardsLength() external view returns (uint256)`
- L21: `function extraRewards(uint256 index) external view returns (address)`
- L23: `function deposit(uint256 assets_, address receiver_) external`
- L25: `function getReward(address account_, bool claimExtras_) external`
- L27: `function withdrawAndUnwrap(uint256 amount_, bool claim_) external returns (bool)`
- L32: `function convertCrvToCvx(uint256 amount_) external view returns (uint256)`
- L37: `function baseToken() external view returns (address)`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol

## src/policies/BoostedLiquidity/interfaces/IBLVault.sol

구분: source / 정의: IBLVault

의존 import: 없음

- L19: `function deposit(uint256 amount_, uint256 minLpAmount_) external returns (uint256 lpAmountOut)`
- L29: `function withdraw( uint256 lpAmount_, uint256[] calldata minTokenAmountsBalancer_, uint256 minTokenAmountUser_, bool claim_ ) external returns (uint256, uint256)`
- L42: `function emergencyWithdraw( uint256 lpAmount_, uint256[] calldata minTokenAmounts_ ) external returns (uint256, uint256)`
- L53: `function claimRewards() external`
- L61: `function canWithdraw() external view returns (bool)`
- L65: `function getLpBalance() external view returns (uint256)`
- L69: `function getUserPairShare() external view returns (uint256)`
- L73: `function getOutstandingRewards() external view returns (RewardsData[] memory)`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol

## src/policies/BoostedLiquidity/interfaces/IBLVaultLido.sol

구분: source / 정의: IBLVaultLido

의존 import: 없음

- L19: `function deposit(uint256 amount_, uint256 minLpAmount_) external returns (uint256 lpAmountOut)`
- L29: `function withdraw( uint256 lpAmount_, uint256[] calldata minTokenAmountsBalancer_, uint256 minTokenAmountUser_, bool claim_ ) external returns (uint256, uint256)`
- L42: `function emergencyWithdraw( uint256 lpAmount_, uint256[] calldata minTokenAmounts_ ) external returns (uint256, uint256)`
- L53: `function claimRewards() external`
- L61: `function canWithdraw() external view returns (bool)`
- L65: `function getLpBalance() external view returns (uint256)`
- L69: `function getUserPairShare() external view returns (uint256)`
- L73: `function getOutstandingRewards() external view returns (RewardsData[] memory)`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol

## src/policies/BoostedLiquidity/interfaces/IBLVaultManager.sol

구분: source / 정의: IBLVaultManager

의존 import: `src/modules/MINTR/MINTR.v1.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `policies/BoostedLiquidity/interfaces/IBLVault.sol`

- L48: `function minWithdrawalDelay() external returns (uint48)`
- L57: `function deployVault() external returns (address)`
- L66: `function mintOhmToVault(uint256 amount_) external`
- L71: `function burnOhmFromVault(uint256 amount_) external`
- L80: `function increaseTotalLp(uint256 amount_) external`
- L85: `function decreaseTotalLp(uint256 amount_) external`
- L94: `function canWithdraw(address user_) external view returns (bool)`
- L99: `function getLpBalance(address user_) external view returns (uint256)`
- L104: `function getUserPairShare(address user_) external view returns (uint256)`
- L109: `function getOutstandingRewards(address user_) external view returns (RewardsData[] memory)`
- L113: `function getMaxDeposit() external view returns (uint256)`
- L118: `function getExpectedLpAmount(uint256 amount_) external returns (uint256)`
- L123: `function getExpectedTokensOutProtocol( uint256 lpAmount_ ) external returns (uint256[] memory expectedTokenAmounts)`
- L130: `function getExpectedPairTokenOutUser( uint256 lpAmount_ ) external returns (uint256 expectedTknAmount)`
- L136: `function getRewardTokens() external view returns (address[] memory)`
- L140: `function getRewardRate(address rewardToken_) external view returns (uint256)`
- L144: `function getPoolOhmShare() external view returns (uint256)`
- L150: `function getOhmSupplyChangeData() external view returns (uint256, uint256, uint256)`
- L154: `function getOhmTknPrice() external view returns (uint256)`
- L158: `function getTknOhmPrice() external view returns (uint256)`
- L162: `function getOhmTknPoolPrice() external view returns (uint256)`
- L171: `function emergencyBurnOhm(uint256 amount_) external`
- L176: `function setLimit(uint256 newLimit_) external`
- L181: `function setFee(uint64 newFee_) external`
- L186: `function setWithdrawalDelay(uint48 newDelay_) external`
- L190: `function activate() external`
- L194: `function deactivate() external`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol

## src/policies/BoostedLiquidity/interfaces/IBLVaultManagerLido.sol

구분: source / 정의: IBLVaultManagerLido

의존 import: `src/modules/MINTR/MINTR.v1.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultLido.sol`

- L48: `function minWithdrawalDelay() external returns (uint48)`
- L57: `function deployVault() external returns (address)`
- L66: `function mintOhmToVault(uint256 amount_) external`
- L71: `function burnOhmFromVault(uint256 amount_) external`
- L80: `function increaseTotalLp(uint256 amount_) external`
- L85: `function decreaseTotalLp(uint256 amount_) external`
- L94: `function canWithdraw(address user_) external view returns (bool)`
- L99: `function getLpBalance(address user_) external view returns (uint256)`
- L104: `function getUserPairShare(address user_) external view returns (uint256)`
- L109: `function getOutstandingRewards(address user_) external view returns (RewardsData[] memory)`
- L113: `function getMaxDeposit() external view returns (uint256)`
- L118: `function getExpectedLpAmount(uint256 amount_) external returns (uint256)`
- L123: `function getExpectedTokensOutProtocol( uint256 lpAmount_ ) external returns (uint256[] memory expectedTokenAmounts)`
- L130: `function getExpectedPairTokenOutUser( uint256 lpAmount_ ) external returns (uint256 expectedTknAmount)`
- L136: `function getRewardTokens() external view returns (address[] memory)`
- L140: `function getRewardRate(address rewardToken_) external view returns (uint256)`
- L144: `function getPoolOhmShare() external view returns (uint256)`
- L150: `function getOhmSupplyChangeData() external view returns (uint256, uint256, uint256)`
- L154: `function getOhmTknPrice() external view returns (uint256)`
- L158: `function getTknOhmPrice() external view returns (uint256)`
- L162: `function getOhmTknPoolPrice() external view returns (uint256)`
- L171: `function emergencyBurnOhm(uint256 amount_) external`
- L176: `function setLimit(uint256 newLimit_) external`
- L181: `function setFee(uint64 newFee_) external`
- L186: `function setWithdrawalDelay(uint48 newDelay_) external`
- L193: `function changeUpdateThresholds( uint48 ohmEthUpdateThreshold_, uint48 ethUsdUpdateThreshold_, uint48 stethUsdUpdateThreshold_ ) external`
- L201: `function activate() external`
- L205: `function deactivate() external`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol

## src/policies/BoostedLiquidity/interfaces/IBalancer.sol

구분: source / 정의: IVault, IBasePool, IFactory, IBalancerHelper

의존 import: `solmate/tokens/ERC20.sol`

- L24: `function joinPool( bytes32 poolId, address sender, address recipient, JoinPoolRequest memory request ) external payable`
- L31: `function exitPool( bytes32 poolId, address sender, address payable recipient, ExitPoolRequest memory request ) external`
- L38: `function getPoolTokens( bytes32 poolId ) external view returns (address[] memory, uint256[] memory, uint256)`
- L45: `function getPoolId() external view returns (bytes32)`
- L47: `function balanceOf(address user_) external view returns (uint256)`
- L49: `function totalSupply() external view returns (uint256)`
- L51: `function approve(address spender_, uint256 amount_) external returns (bool)`
- L56: `function create( string memory name, string memory symbol, ERC20[] memory tokens, uint256[] memory weights, uint256 swapFeePercentage, address owner ) external returns (address)`
- L67: `function queryJoin( bytes32 poolId, address sender, address recipient, JoinPoolRequest memory request ) external returns (uint256 bptOut, uint256[] memory amountsIn)`
- L74: `function queryExit( bytes32 poolId, address sender, address recipient, ExitPoolRequest memory request ) external returns (uint256 bptIn, uint256[] memory amountsOut)`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol

## src/policies/BoostedLiquidity/interfaces/ILido.sol

구분: source / 정의: IWsteth

의존 import: 없음

- L5: `function stEthPerToken() external view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol

## src/policies/Burner.sol

구분: source / 정의: Burner

의존 import: `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/interfaces/IVersioned.sol`, `libraries/TransferHelper.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/TRSRY/TRSRY.v1.sol`, `src/Kernel.sol`, `src/policies/utils/PolicyEnabler.sol`

- L66: `constructor(Kernel kernel_, ERC20 ohm_) Policy(kernel_)`
- L73: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L98: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L120: `function _onlyApproved(bytes32 category_) internal view`
- L126: `function burnFromTreasury( uint256 amount_, bytes32 category_ ) external onlyEnabled onlyRole("burner_admin") onlyApproved(category_)`
- L147: `function burnFrom( address from_, uint256 amount_, bytes32 category_ ) external onlyEnabled onlyRole("burner_admin") onlyApproved(category_)`
- L164: `function burn( uint256 amount_, bytes32 category_ ) external onlyEnabled onlyRole("burner_admin") onlyApproved(category_)`
- L179: `function addCategory(bytes32 category_) external onlyEnabled onlyRole("burner_admin")`
- L189: `function removeCategory(bytes32 category_) external onlyEnabled onlyRole("burner_admin")`
- L207: `function VERSION() external pure returns (uint8, uint8)`
- L215: `function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool)`
- L225: `function getCategories() external view returns (bytes32[] memory)`

기존 테스트 참조 후보: src/test/policies/Burner.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol

## src/policies/Clearinghouse.sol

구분: source / 정의: Clearinghouse

의존 import: `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `interfaces/IStaking.sol`, `src/external/cooler/CoolerFactory.sol`, `src/external/cooler/CoolerCallback.sol`, `src/Kernel.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/CHREG/CHREG.v1.sol`, `modules/ROLES/OlympusRoles.sol`

- L87: `constructor( address ohm_, address gohm_, address staking_, address sReserve_, address coolerFactory_, address kernel_ ) Policy(Kernel(kernel_)) CoolerCallback(coolerFactory_)`
- L106: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L136: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L154: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L166: `function lendToCooler(Cooler cooler_, uint256 amount_) external returns (uint256)`
- L203: `function extendLoan(Cooler cooler_, uint256 loanID_, uint8 times_) external`
- L229: `function claimDefaulted(address[] calldata coolers_, uint256[] calldata loans_) external`
- L298: `function _onRepay(uint256, uint256 principalPaid_, uint256 interestPaid_) internal override`
- L316: `function _onDefault(uint256, uint256, uint256, uint256) internal override`
- L327: `function rebalance() public returns (bool)`
- L382: `function sweepIntoSavingsVault() public`
- L388: `function _sweepIntoSavingsVault(uint256 amount_) internal`
- L395: `function burn() public`
- L405: `function activate() external onlyRole("cooler_overseer")`
- L416: `function emergencyShutdown() external onlyRole("emergency_shutdown")`
- L436: `function defund(ERC20 token_, uint256 amount_) external onlyRole("cooler_overseer")`
- L444: `function _defund(ERC20 token_, uint256 amount_) internal`
- L468: `function getCollateralForLoan(uint256 principal_) external pure returns (uint256)`
- L475: `function getLoanForCollateral(uint256 collateral_) public pure returns (uint256, uint256)`
- L484: `function interestForLoan(uint256 principal_, uint256 duration_) public pure returns (uint256)`
- L491: `function getTotalReceivables() external view returns (uint256)`

기존 테스트 참조 후보: src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/policies/ContractRegistryAdmin.sol

구분: source / 정의: ContractRegistryAdmin

의존 import: `src/modules/ROLES/ROLES.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/RGSTY/RGSTY.v1.sol`, `src/Kernel.sol`

- L35: `constructor(address kernel_) Policy(Kernel(kernel_))`
- L43: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L61: `function requestPermissions() external pure override returns (Permissions[] memory permissions)`
- L79: `function VERSION() external pure returns (uint8)`
- L101: `function registerImmutableContract( bytes5 name_, address contractAddress_ ) external onlyPolicyActive onlyRole(CONTRACT_REGISTRY_ADMIN_ROLE)`
- L116: `function registerContract( bytes5 name_, address contractAddress_ ) external onlyPolicyActive onlyRole(CONTRACT_REGISTRY_ADMIN_ROLE)`
- L131: `function updateContract( bytes5 name_, address contractAddress_ ) external onlyPolicyActive onlyRole(CONTRACT_REGISTRY_ADMIN_ROLE)`
- L145: `function deregisterContract( bytes5 name_ ) external onlyPolicyActive onlyRole(CONTRACT_REGISTRY_ADMIN_ROLE)`

기존 테스트 참조 후보: src/test/policies/ContractRegistryAdmin.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/proposals/ContractRegistryProposal.t.sol

## src/policies/CrossChainBridge.sol

구분: source / 정의: CrossChainBridge

의존 import: `solmate/tokens/ERC20.sol`, `layer-zero/interfaces/ILayerZeroUserApplicationConfig.sol`, `layer-zero/interfaces/ILayerZeroEndpoint.sol`, `layer-zero/interfaces/ILayerZeroReceiver.sol`, `layer-zero/util/BytesLib.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `src/Kernel.sol`

- L89: `constructor(Kernel kernel_, address endpoint_) Policy(kernel_)`
- L95: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L115: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L134: `function sendOhm(uint16 dstChainId_, address to_, uint256 amount_) external payable`
- L148: `function _receiveMessage( uint16 srcChainId_, bytes memory, uint64, bytes memory payload_ ) internal`
- L165: `function lzReceive( uint16 srcChainId_, bytes calldata srcAddress_, uint64 nonce_, bytes calldata payload_ ) public virtual override`
- L204: `function receiveMessage( uint16 srcChainId_, bytes memory srcAddress_, uint64 nonce_, bytes memory payload_ ) public`
- L216: `function retryMessage( uint16 srcChainId_, bytes calldata srcAddress_, uint64 nonce_, bytes calldata payload_ ) public payable virtual`
- L240: `function _sendMessage( uint16 dstChainId_, bytes memory payload_, address payable refundAddress_, address zroPaymentAddress_, bytes memory adapterParams_, uint256 nativeFee_ ) internal`
- L266: `function estimateSendFee( uint16 dstChainId_, address to_, uint256 amount_, bytes calldata adapterParams_ ) external view returns (uint256 nativeFee, uint256 zroFee)`
- L280: `function setConfig( uint16 version_, uint16 chainId_, uint256 configType_, bytes calldata config_ ) external override onlyRole("bridge_admin")`
- L290: `function setSendVersion(uint16 version_) external override onlyRole("bridge_admin")`
- L295: `function setReceiveVersion(uint16 version_) external override onlyRole("bridge_admin")`
- L301: `function forceResumeReceive( uint16 srcChainId_, bytes calldata srcAddress_ ) external override onlyRole("bridge_admin")`
- L310: `function setTrustedRemote( uint16 srcChainId_, bytes calldata path_ ) external onlyRole("bridge_admin")`
- L319: `function setTrustedRemoteAddress( uint16 remoteChainId_, bytes calldata remoteAddress_ ) external onlyRole("bridge_admin")`
- L328: `function setPrecrime(address precrime_) external onlyRole("bridge_admin")`
- L334: `function setBridgeStatus(bool isActive_) external onlyRole("bridge_admin")`
- L342: `function getConfig( uint16 version_, uint16 chainId_, address, uint256 configType_ ) external view returns (bytes memory)`
- L352: `function getTrustedRemoteAddress(uint16 remoteChainId_) external view returns (bytes memory)`
- L360: `function isTrustedRemote( uint16 srcChainId_, bytes calldata srcAddress_ ) external view returns (bool)`

기존 테스트 참조 후보: src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol

## src/policies/Distributor/Distributor.sol

구분: source / 정의: Distributor

의존 import: `solmate/tokens/ERC20.sol`, `src/Kernel.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/interfaces/IDistributor.sol`, `src/interfaces/IStaking.sol`, `src/interfaces/Uniswap/IUniswapV2Pair.sol`

- L50: `constructor( Kernel kernel_, address ohm_, address staking_, uint256 initialRate_ ) Policy(kernel_)`
- L69: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L91: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L112: `function triggerRebase() external`
- L124: `function distribute() external`
- L158: `function retrieveBounty() external returns (uint256)`
- L173: `function nextRewardFor(address who_) public view returns (uint256)`
- L184: `function setBounty(uint256 bounty_) external onlyRole("distributor_admin")`
- L191: `function setPools(address[] calldata pools_) external onlyRole("distributor_admin")`
- L199: `function removePool(uint256 index_, address pool_) external onlyRole("distributor_admin")`
- L207: `function addPool(uint256 index_, address pool_) external onlyRole("distributor_admin")`
- L219: `function setRewardRate(uint256 newRewardRate_) external onlyRole("distributor_admin")`

기존 테스트 참조 후보: src/test/policies/Distributor.t.sol, src/test/policies/Heart.t.sol

## src/policies/Distributor/ZeroDistributor.sol

구분: source / 정의: ZeroDistributor

의존 import: `src/policies/interfaces/IDistributor.sol`, `src/interfaces/IStaking.sol`

- L11: `constructor(address staking_)`
- L20: `function triggerRebase() external`
- L27: `function distribute() external`
- L34: `function retrieveBounty() external pure returns (uint256)`

기존 테스트 참조 후보: src/test/policies/Heart.t.sol

## src/policies/Emergency.sol

구분: source / 정의: Emergency

의존 import: `solmate/tokens/ERC20.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `src/Kernel.sol`

- L28: `constructor(Kernel kernel_) Policy(kernel_)`
- L31: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L53: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L69: `function shutdown() external onlyRole("emergency_shutdown")`
- L76: `function shutdownWithdrawals() external onlyRole("emergency_shutdown")`
- L82: `function shutdownMinting() external onlyRole("emergency_shutdown")`
- L88: `function restart() external onlyRole("emergency_restart")`
- L95: `function restartWithdrawals() external onlyRole("emergency_restart")`
- L101: `function restartMinting() external onlyRole("emergency_restart")`
- L107: `function _reportStatus() internal`

기존 테스트 참조 후보: src/test/policies/Emergency.t.sol

## src/policies/EmissionManager.sol

구분: source / 정의: EmissionManager

의존 import: `@solmate-6.2.0/tokens/ERC20.sol`, `@solmate-6.2.0/mixins/ERC4626.sol`, `src/libraries/TransferHelper.sol`, `src/libraries/FullMath.sol`, `src/interfaces/IBondSDA.sol`, `src/interfaces/IgOHM.sol`, `src/policies/interfaces/IEmissionManager.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/policies/interfaces/IGenericClearinghouse.sol`, `src/interfaces/IPeriodicTask.sol`, `@openzeppelin-4.8.0/interfaces/IERC165.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/Kernel.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/PRICE/PRICE.v1.sol`, `src/modules/MINTR/MINTR.v1.sol`, `src/modules/CHREG/CHREG.v1.sol`, `src/policies/utils/PolicyEnabler.sol`

- L127: `constructor( Kernel kernel_, address ohm_, address gohm_, address reserve_, address sReserve_, address bondAuctioneer_, address cdAuctioneer_, address teller_ ) Policy(kernel_)`
- L178: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L198: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L216: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L236: `function execute() external onlyRole(ROLE_HEART)`
- L331: `function _enable(bytes calldata params_) internal override`
- L374: `function callback(uint256 id_, uint256 inputAmount_, uint256 outputAmount_) external`
- L403: `function _createMarket(uint256 saleAmount) internal`
- L449: `function _updateBacking(uint256 supplyAdded, uint256 reservesAdded) internal`
- L469: `function _getPriceDecimals(uint256 price_) internal view returns (int8)`
- L485: `function _onlyAdminOrEmManagerRole() internal view`
- L500: `function _disable(bytes calldata) internal override`
- L516: `function restart() external onlyAdminRole`
- L529: `function rescue(address token_) external onlyAdminRole`
- L542: `function changeBaseRate( uint256 changeBy_, uint48 forNumBeats_, bool add ) external onlyAdminOrEmManagerRole`
- L566: `function setMinimumPremium(uint256 newMinimumPremium_) external onlyAdminOrEmManagerRole`
- L580: `function setVestingPeriod(uint48 newVestingPeriod_) external onlyAdminRole`
- L599: `function setBacking(uint256 newBacking) external onlyAdminRole`
- L613: `function setRestartTimeframe(uint48 newTimeframe) external onlyAdminRole`
- L630: `function setBondContracts(address bondAuctioneer_, address teller_) external onlyAdminRole`
- L648: `function setCDAuctionContract(address cdAuctioneer_) external onlyAdminRole`
- L668: `function setTickSize(uint256 newTickSize_) external onlyAdminOrEmManagerRole`
- L681: `function setMinPriceScalar(uint256 newScalar) external onlyAdminOrEmManagerRole`
- L694: `function setBondMarketCapacityScalar(uint256 newScalar) external onlyAdminOrEmManagerRole`
- L705: `function getReserves() public view returns (uint256 reserves)`
- L717: `function getSupply() public view returns (uint256 supply)`
- L722: `function getPremium() public view returns (uint256)`
- L729: `function getNextEmission() public view returns (uint256 premium, uint256 emissionRate, uint256 emission)`
- L752: `function getSizeFor(uint256 target) public view returns (uint256 size)`
- L763: `function getMinPriceFor(uint256 price) public view returns (uint256)`
- L771: `function _getCurrentPrice() internal view returns (uint256)`
- L789: `function createPendingBondMarket() external onlyEnabled`
- L808: `function supportsInterface( bytes4 interfaceId ) public view virtual override(PolicyEnabler, IPeriodicTask) returns (bool)`

기존 테스트 참조 후보: src/test/policies/EmissionManager.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/Heart.sol

구분: source / 정의: OlympusHeart

의존 import: `@solmate-6.2.0/utils/ReentrancyGuard.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `src/libraries/TransferHelper.sol`, `src/policies/interfaces/IDistributor.sol`, `src/policies/interfaces/IHeart.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/PRICE/PRICE.v1.sol`, `src/modules/MINTR/MINTR.v1.sol`, `src/bases/BasePeriodicTaskManager.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/Kernel.sol`

- L62: `constructor( Kernel kernel_, IDistributor distributor_, uint256 maxReward_, uint48 auctionDuration_ ) Policy(kernel_)`
- L79: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L106: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L133: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L142: `function beat() external nonReentrant`
- L178: `function _syncBeatWithDistributor() internal`
- L184: `function _resetBeat() internal`
- L190: `function resetBeat() external onlyManagerOrAdminRole`
- L195: `function _enable(bytes calldata) internal override`
- L201: `function setDistributor(address distributor_) external onlyAdminRole`
- L214: `function setRewardAuctionParams( uint256 maxReward_, uint48 auctionDuration_ ) external onlyAdminRole notWhileBeatAvailable`
- L231: `function frequency() public view returns (uint48)`
- L236: `function currentReward() public view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/Heart.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/LegacyBurner.sol

구분: source / 정의: IInverseBondDepo, LegacyBurner

의존 import: `src/external/OlympusERC20.sol`, `libraries/TransferHelper.sol`, `modules/MINTR/MINTR.v1.sol`, `src/Kernel.sol`

- L11: `function burn() external`
- L46: `constructor( Kernel kernel_, address ohm_, address bondManager_, address inverseBondDepo_, uint256 reward_ ) Policy(kernel_)`
- L63: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L71: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L90: `function burn() external`
- L117: `function _burnBondManagerOhm(uint256 amount_) internal`
- L128: `function _burnInverseBondDepoOhm() internal`

기존 테스트 참조 후보: src/test/policies/LegacyBurner.t.sol

## src/policies/LoanConsolidator.sol

구분: source / 정의: LoanConsolidator

의존 import: `forge-std/interfaces/IERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/modules/CHREG/CHREG.v1.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/RGSTY/RGSTY.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `solmate/utils/ReentrancyGuard.sol`, `src/interfaces/maker-dao/IERC3156FlashBorrower.sol`, `src/interfaces/maker-dao/IERC3156FlashLender.sol`, `src/interfaces/maker-dao/IDaiUsdsMigrator.sol`, `src/policies/Clearinghouse.sol`, `src/external/cooler/Cooler.sol`, `src/external/cooler/CoolerFactory.sol`

- L161: `constructor(address kernel_, uint256 feePercentage_) Policy(Kernel(kernel_))`
- L179: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L217: `function requestPermissions() external pure override returns (Permissions[] memory requests)`
- L250: `function consolidate( address clearinghouseFrom_, address clearinghouseTo_, address coolerFrom_, address coolerTo_, uint256[] calldata ids_ ) public onlyPolicyActive onlyConsolidatorActive nonReentrant`
- L297: `function consolidateWithNewOwner( address clearinghouseFrom_, address clearinghouseTo_, address coolerFrom_, address coolerTo_, uint256[] calldata ids_ ) public onlyPolicyActive onlyConsolidatorActive nonReentrant`
- L331: `function _consolidateWithFlashLoan( address clearinghouseFrom_, address clearinghouseTo_, address coolerFrom_, address coolerTo_, uint256[] calldata ids_ ) internal`
- L405: `function onFlashLoan( address initiator_, address, uint256 amount_, uint256 lenderFee_, bytes calldata params_ ) external override returns (bytes32)`
- L523: `function setFeePercentage( uint256 feePercentage_ ) external onlyPolicyActive onlyRole(ROLE_ADMIN)`
- L538: `function activate() external onlyPolicyActive onlyRole(ROLE_EMERGENCY_SHUTDOWN)`
- L552: `function deactivate() external onlyPolicyActive onlyRole(ROLE_EMERGENCY_SHUTDOWN)`
- L580: `function _getDebtForLoans( address cooler_, uint256[] calldata ids_ ) internal view returns (uint256, uint256)`
- L603: `function _repayDebtForLoans(address cooler_, uint256[] memory ids_) internal`
- L621: `function _isValidClearinghouse(address clearinghouse_) internal view returns (bool)`
- L641: `function _isValidCooler(address clearinghouse_, address cooler_) internal view returns (bool)`
- L653: `function _getClearinghouseReserveToken(address clearinghouse_) internal view returns (address)`
- L681: `function _getMigrationType( address clearinghouseFrom_, address clearinghouseTo_ ) internal view returns (MigrationType migrationType, IERC20 reserveFrom, IERC20 reserveTo)`
- L727: `function _getFlashloanParameters( Clearinghouse clearinghouseFrom_, Clearinghouse clearinghouseTo_, Cooler coolerFrom_, Cooler coolerTo_, uint256[] calldata ids_, MigrationType migrationType_, IERC20 reserveFrom_, IERC20 reserveTo_ ) internal view returns (uint256 flashloanAmount, FlashLoanData memory flashloanParams)`
- L770: `function getProtocolFee(uint256 totalDebt_) public view returns (uint256)`
- L788: `function requiredApprovals( address clearinghouseTo_, address coolerFrom_, uint256[] calldata ids_ ) external view onlyPolicyActive returns (address, uint256, address, uint256, uint256)`
- L831: `function collateralRequired( address clearinghouse_, address cooler_, uint256[] memory ids_ ) public view returns ( uint256 consolidatedLoanCollateral, uint256 existingLoanCollateral, uint256 additionalCollateral )`
- L877: `function fundsRequired( address clearinghouseTo_, address coolerFrom_, uint256[] calldata ids_ ) public view onlyPolicyActive returns (address reserveTo, uint256 interest, uint256 lenderFee, uint256 protocolFee)`
- L902: `function VERSION() external pure returns (uint256)`

기존 테스트 참조 후보: src/test/policies/LoanConsolidatorFork.t.sol, src/test/proposals/LoanConsolidatorProposal.t.sol

## src/policies/Minter.sol

구분: source / 정의: Minter

의존 import: `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `src/Kernel.sol`

- L41: `constructor(Kernel kernel_) Policy(kernel_)`
- L44: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L62: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L80: `function mint( address to_, uint256 amount_, bytes32 category_ ) external onlyRole("minter_admin") onlyApproved(category_)`
- L99: `function addCategory(bytes32 category_) external onlyRole("minter_admin")`
- L109: `function removeCategory(bytes32 category_) external onlyRole("minter_admin")`
- L127: `function getCategories() external view returns (bytes32[] memory)`

기존 테스트 참조 후보: src/test/policies/Minter.t.sol

## src/policies/Operator.sol

구분: source / 정의: Operator

의존 import: `solmate/utils/ReentrancyGuard.sol`, `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`, `policies/interfaces/IOperator.sol`, `interfaces/IBondCallback.sol`, `interfaces/IBondSDA.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/PRICE/PRICE.v1.sol`, `modules/RANGE/RANGE.v2.sol`, `src/Kernel.sol`

- L85: `constructor( Kernel kernel_, IBondSDA auctioneer_, IBondCallback callback_, address[4] memory tokens_, uint32[8] memory configParams ) Policy(kernel_)`
- L156: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L195: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L232: `function _onlyWhileActive() internal view`
- L242: `function operate() external override onlyRole("heart")`
- L326: `function swap( ERC20 tokenIn_, uint256 amountIn_, uint256 minAmountOut_ ) external override nonReentrant returns (uint256 amountOut)`
- L412: `function bondPurchase(uint256 id_, uint256 amountOut_) external onlyRole("operator_reporter")`
- L428: `function _activate(bool high_) internal`
- L550: `function _deactivate(bool high_) internal`
- L561: `function _getPriceDecimals(uint256 price_) internal view returns (int8)`
- L578: `function _updateCapacity(bool high_, uint256 reduceBy_) internal`
- L584: `function _updateRangePrices() internal`
- L590: `function _addObservation() internal`
- L608: `function _updateRegenOnObservation( Regen storage regen_, bool positive_, uint32 observe_ ) internal`
- L630: `function _regenerate(bool high_) internal`
- L695: `function _checkCushion(bool high_) internal`
- L715: `function setSpreads( bool high_, uint256 cushionSpread_, uint256 wallSpread_ ) external onlyRole(OPERATOR_POLICY_ROLE)`
- L728: `function setThresholdFactor(uint256 thresholdFactor_) external onlyRole(OPERATOR_POLICY_ROLE)`
- L734: `function setCushionFactor(uint32 cushionFactor_) external onlyRole(OPERATOR_POLICY_ROLE)`
- L745: `function setCushionParams( uint32 duration_, uint32 debtBuffer_, uint32 depositInterval_ ) external onlyRole(OPERATOR_POLICY_ROLE)`
- L768: `function setReserveFactor(uint32 reserveFactor_) external onlyRole(OPERATOR_POLICY_ROLE)`
- L779: `function setRegenParams( uint32 wait_, uint32 threshold_, uint32 observe_ ) external onlyRole(OPERATOR_POLICY_ROLE)`
- L811: `function setBondContracts( IBondSDA auctioneer_, IBondCallback callback_ ) external onlyRole(OPERATOR_POLICY_ROLE)`
- L823: `function initialize() external onlyRole(OPERATOR_ADMIN_ROLE)`
- L840: `function regenerate(bool high_) external onlyRole(OPERATOR_POLICY_ROLE)`
- L846: `function activate() external onlyRole(OPERATOR_POLICY_ROLE)`
- L851: `function deactivate() external onlyRole(OPERATOR_POLICY_ROLE)`
- L859: `function deactivateCushion(bool high_) external onlyRole(OPERATOR_POLICY_ROLE)`
- L864: `function _checkFactor(uint32 factor_) internal pure`
- L873: `function getAmountOut(ERC20 tokenIn_, uint256 amountIn_) public view returns (uint256)`
- L902: `function fullCapacity(bool high_) public view override returns (uint256)`
- L919: `function status() external view override returns (Status memory)`
- L924: `function config() external view override returns (Config memory)`

기존 테스트 참조 후보: src/test/libraries/CloneableReceiptToken.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/DepositManager/claimYield.t.sol, src/test/policies/DepositManager/setOperatorName.t.sol, src/test/policies/DepositManager/withdraw.t.sol, src/test/policies/Operator.t.sol

## src/policies/Parthenon.sol

구분: source / 정의: Parthenon

의존 import: `src/modules/INSTR/INSTR.v1.sol`, `src/modules/VOTES/VOTES.v1.sol`, `src/modules/INSTR/OlympusInstructions.sol`, `src/modules/VOTES/OlympusVotes.sol`, `src/Kernel.sol`

- L106: `constructor(Kernel kernel_) Policy(kernel_)`
- L108: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L125: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L137: `function _max(uint256 a, uint256 b) public pure returns (uint256)`
- L141: `function submitProposal( Instruction[] calldata instructions_, string calldata title_, string calldata proposalURI_ ) external`
- L168: `function activateProposal(uint256 proposalId_) external`
- L194: `function vote(uint256 proposalId_, bool approve_) external`
- L234: `function executeProposal(uint256 proposalId_) external`
- L279: `function reclaimCollateral(uint256 proposalId_) external`

기존 테스트 참조 후보: src/test/modules/INSTR.t.sol, src/test/policies/Parthenon.t.sol

## src/policies/PriceConfig.sol

구분: source / 정의: OlympusPriceConfig

의존 import: `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/PRICE/PRICE.v1.sol`, `src/Kernel.sol`

- L19: `constructor(Kernel kernel_) Policy(kernel_)`
- L21: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L38: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L64: `function initialize( uint256[] memory startObservations_, uint48 lastObservationTime_ ) external onlyRole("price_admin")`
- L77: `function changeMovingAverageDuration( uint48 movingAverageDuration_ ) external onlyRole("price_admin")`
- L87: `function changeObservationFrequency( uint48 observationFrequency_ ) external onlyRole("price_admin")`
- L97: `function changeUpdateThresholds( uint48 ohmEthUpdateThreshold_, uint48 reserveEthUpdateThreshold_ ) external onlyRole("price_admin")`
- L107: `function changeMinimumTargetPrice( uint256 minimumTargetPrice_ ) external onlyRole("price_admin")`

기존 테스트 참조 후보: src/test/policies/PriceConfig.t.sol

## src/policies/ReserveMigrator.sol

구분: source / 정의: IDaiUsds, ReserveMigrator

의존 import: `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `libraries/TransferHelper.sol`, `src/Kernel.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/TRSRY/TRSRY.v1.sol`, `policies/interfaces/IReserveMigrator.sol`

- L14: `function daiToUsds(address usr, uint256 wad) external`
- L38: `constructor(Kernel kernel_, address sFrom_, address sTo_, address migrator_) Policy(kernel_)`
- L52: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L69: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L85: `function migrate() external override onlyRole("heart")`
- L146: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L154: `function activate() external onlyRole("reserve_migrator_admin")`
- L162: `function deactivate() external onlyRole("reserve_migrator_admin")`
- L171: `function rescue(address token_) external onlyRole("reserve_migrator_admin")`

기존 테스트 참조 후보: src/test/policies/ReserveMigrator.t.sol

## src/policies/ReserveWrapper.sol

구분: source / 정의: ReserveWrapper

의존 import: `src/interfaces/IPeriodicTask.sol`, `src/policies/interfaces/IReserveWrapper.sol`, `src/policies/utils/RoleDefinitions.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@solmate-6.2.0/mixins/ERC4626.sol`, `src/libraries/TransferHelper.sol`, `src/Kernel.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/utils/PolicyEnabler.sol`

- L38: `constructor(address kernel_, address reserve_, address sReserve_) Policy(Kernel(kernel_))`
- L53: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L71: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L94: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L101: `function getReserve() external view override returns (address)`
- L106: `function getSReserve() external view override returns (address)`
- L121: `function execute() external override onlyRole(HEART_ROLE)`
- L159: `function supportsInterface( bytes4 interfaceId ) public view override(PolicyEnabler, IPeriodicTask) returns (bool)`

기존 테스트 참조 후보: src/test/policies/ReserveWrapper.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/RolesAdmin.sol

구분: source / 정의: RolesAdmin

의존 import: `src/modules/ROLES/ROLES.v1.sol`, `src/Kernel.sol`

- L33: `constructor(Kernel _kernel) Policy(_kernel)`
- L37: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L51: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L68: `function grantRole(bytes32 role_, address wallet_) external onlyAdmin`
- L72: `function revokeRole(bytes32 role_, address wallet_) external onlyAdmin`
- L80: `function pushNewAdmin(address newAdmin_) external onlyAdmin`
- L85: `function pullNewAdmin() external`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol, src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/BondManager.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol, src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol, src/test/policies/Burner.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/ContractRegistryAdmin.t.sol, src/test/policies/CrossChainBridge.t.sol, src/test/policies/CrossChainBridgeFork.t.sol, src/test/policies/Distributor.t.sol, src/test/policies/Emergency.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Heart.t.sol, src/test/policies/LegacyBurner.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/policies/Minter.t.sol, src/test/policies/Operator.t.sol, src/test/policies/PriceConfig.t.sol, src/test/policies/ReserveMigrator.t.sol, src/test/policies/ReserveWrapper.t.sol, src/test/policies/RolesAdmin.t.sol, src/test/policies/TreasuryCustodian.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPoolFork.t.sol, src/test/policies/cooler/CoolerLtvOracle.t.sol, src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerAdmin.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/cooler/MonoCoolerLiquidations.t.sol, src/test/policies/pOLY.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol, src/test/proposals/OIP_166.t.sol

## src/policies/TreasuryCustodian.sol

구분: source / 정의: TreasuryCustodian

의존 import: `solmate/tokens/ERC20.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/TRSRY/TRSRY.v1.sol`, `src/Kernel.sol`

- L31: `constructor(Kernel kernel_) Policy(kernel_)`
- L34: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L52: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L69: `function grantWithdrawerApproval( address for_, ERC20 token_, uint256 amount_ ) external onlyRole("custodian")`
- L78: `function reduceWithdrawerApproval( address for_, ERC20 token_, uint256 amount_ ) external onlyRole("custodian")`
- L88: `function withdrawReservesTo( address to_, ERC20 token_, uint256 amount_ ) external onlyRole("custodian")`
- L97: `function grantDebtorApproval( address for_, ERC20 token_, uint256 amount_ ) external onlyRole("custodian")`
- L106: `function reduceDebtorApproval( address for_, ERC20 token_, uint256 amount_ ) external onlyRole("custodian")`
- L115: `function increaseDebt( ERC20 token_, address debtor_, uint256 amount_ ) external onlyRole("custodian")`
- L125: `function decreaseDebt( ERC20 token_, address debtor_, uint256 amount_ ) external onlyRole("custodian")`
- L135: `function revokePolicyApprovals( address policy_, ERC20[] memory tokens_ ) external onlyRole("custodian")`

기존 테스트 참조 후보: src/test/external/governance/GovernorBravoDelegate.t.sol, src/test/policies/TreasuryCustodian.t.sol

## src/policies/V1Migrator.sol

구분: source / 정의: V1Migrator

의존 import: `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC20BurnableMintable.sol`, `src/policies/interfaces/IV1Migrator.sol`, `src/interfaces/IVersioned.sol`, `src/interfaces/IgOHM.sol`, `@openzeppelin-5.3.0/utils/cryptography/MerkleProof.sol`, `@solmate-6.2.0/utils/SafeTransferLib.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `src/Kernel.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `src/policies/utils/PolicyEnabler.sol`

- L88: `constructor(Kernel kernel_, IERC20 ohmV1_, IgOHM gOHM_, bytes32 merkleRoot_) Policy(kernel_)`
- L104: `function ohmV1() external view returns (IERC20 ohmV1_)`
- L109: `function ohmV2() external view returns (IERC20 ohmV2_)`
- L114: `function gOHM() external view returns (address gOHM_)`
- L119: `function remainingMintApproval() external view returns (uint256 remaining_)`
- L125: `function migratedAmounts(address account_) external view returns (uint256 migratedAmount_)`
- L133: `function _calculateOHMv2Amount(uint256 amount_) internal view returns (uint256 ohmV2Amount_)`
- L140: `function previewMigrate(uint256 amount_) external view returns (uint256 ohmV2Amount_)`
- L147: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L167: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L193: `function _enable(bytes calldata enableData_) internal override`
- L206: `function _setRemainingMintApproval(uint256 approval_) internal`
- L224: `function VERSION() external pure returns (uint8, uint8)`
- L232: `function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool)`
- L242: `function _onlyAdminOrLegacyMigrationAdmin() internal view`
- L261: `function _verifyClaim( address account_, uint256 allocatedAmount_, bytes32[] calldata proof_ ) internal view returns (bool valid)`
- L275: `function verifyClaim( address account_, uint256 allocatedAmount_, bytes32[] calldata proof_ ) external view returns (bool valid_)`
- L284: `function migrate( uint256 amount_, bytes32[] calldata proof_, uint256 allocatedAmount_ ) external onlyEnabled`
- L331: `function setMerkleRoot(bytes32 merkleRoot_) external onlyAdminOrLegacyMigrationAdmin`
- L344: `function setRemainingMintApproval(uint256 approval_) external onlyAdminRole`
- L350: `function rescue(IERC20 token_) external onlyAdminOrLegacyMigrationAdmin`

기존 테스트 참조 후보: src/test/policies/V1Migrator/V1MigratorFork.t.sol, src/test/policies/V1Migrator/rescue.t.sol, src/test/proposals/MigrationProposal.t.sol

## src/policies/VohmVault.sol

구분: source / 정의: VohmVault

의존 import: `solmate/tokens/ERC20.sol`, `../modules/VOTES/VOTES.v1.sol`, `../Kernel.sol`

- L24: `constructor(Kernel kernel_) Policy(kernel_)`
- L27: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L44: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L69: `function deposit(uint256 assets_) public`
- L74: `function mint(uint256 shares_) public`
- L80: `function withdraw(uint256 assets_) public onlyVested`
- L84: `function redeem(uint256 shares_) public onlyVested`

기존 테스트 참조 후보: src/test/policies/VohmVault.t.sol

## src/policies/YieldRepurchaseFacility.sol

구분: source / 정의: BurnableERC20, Clearinghouse, YieldRepurchaseFacility

의존 import: `src/Kernel.sol`, `solmate/utils/ReentrancyGuard.sol`, `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`, `interfaces/IBondSDA.sol`, `policies/interfaces/IYieldRepo.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/PRICE/PRICE.v1.sol`, `modules/CHREG/CHREG.v1.sol`

- L22: `function burn(uint256 amount) external`
- L26: `function principalReceivables() external view returns (uint256)`
- L77: `constructor( Kernel kernel_, address ohm_, address sReserve_, address teller_, address auctioneer_ ) Policy(kernel_)`
- L99: `function initialize( uint256 initialReserveBalance, uint256 initialConversionRate, uint256 initialYield ) external onlyRole("loop_daddy")`
- L115: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L130: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L147: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L154: `function endEpoch() public override onlyRole("heart")`
- L196: `function adjustNextYield(uint256 newNextYield) external onlyRole("loop_daddy")`
- L206: `function shutdown(ERC20[] memory tokensToTransfer) external onlyRole("loop_daddy")`
- L224: `function _createMarket(uint256 bidAmount) internal`
- L272: `function _getBackingForPurchased() internal`
- L286: `function _withdraw(uint256 amount) internal`
- L298: `function _getPriceDecimals(uint256 price_) internal view returns (int8)`
- L313: `function getReserveBalance() public view override returns (uint256 balance)`
- L324: `function getNextYield() public view override returns (uint256 yield)`
- L341: `function getOhmBalanceAndBacking() public view override returns (uint256 balance, uint256 backing)`

기존 테스트 참조 후보: src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/Clearinghouse.t.sol, src/test/policies/LoanConsolidatorFork.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/policies/bridge/BurnMintTokenPoolBase.sol

구분: source / 정의: BurnMintTokenPoolBase

의존 import: `@chainlink-ccip-1.6.0/ccip/interfaces/IPool.sol`, `@chainlink-ccip-1.6.0/ccip/pools/BurnMintTokenPoolAbstract.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/Pool.sol`

- L18: `function _mint(address receiver_, uint256 amount_) internal virtual`
- L22: `function releaseOrMint( Pool.ReleaseOrMintInV1 calldata releaseOrMintIn ) public virtual override returns (Pool.ReleaseOrMintOutV1 memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/policies/bridge/CCIPBurnMintTokenPool.sol

구분: source / 정의: CCIPBurnMintTokenPool

의존 import: `@chainlink-ccip-1.6.0/vendor/openzeppelin-solidity/v4.8.3/contracts/token/ERC20/IERC20.sol`, `src/policies/interfaces/ICCIPTokenPool.sol`, `@chainlink-ccip-1.6.0/shared/interfaces/ITypeAndVersion.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/Kernel.sol`, `src/modules/MINTR/MINTR.v1.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/policies/bridge/BurnMintTokenPoolBase.sol`, `@chainlink-ccip-1.6.0/ccip/pools/TokenPool.sol`

- L43: `constructor( address kernel_, address ohm_, address rmnProxy_, address ccipRouter_ ) Policy(Kernel(kernel_)) TokenPool(IERC20(ohm_), 9, new address[](0), rmnProxy_, ccipRouter_)`
- L55: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L79: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L97: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L105: `function _burn(uint256 amount_) internal override onlyEnabled`
- L114: `function _mint(address receiver_, uint256 amount_) internal override onlyEnabled`
- L126: `function getBridgedSupply() external pure returns (uint256)`
- L133: `function typeAndVersion() external pure override returns (string memory)`
- L139: `function supportsInterface( bytes4 interfaceId ) public pure override(TokenPool, PolicyEnabler) returns (bool)`

기존 테스트 참조 후보: src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPoolFork.t.sol

## src/policies/cooler/CoolerLtvOracle.sol

구분: source / 정의: CoolerLtvOracle

의존 import: `src/Kernel.sol`, `modules/ROLES/OlympusRoles.sol`, `src/policies/utils/PolicyAdmin.sol`, `policies/interfaces/cooler/ICoolerLtvOracle.sol`, `solmate/tokens/ERC20.sol`, `src/interfaces/IERC20.sol`, `libraries/SafeCast.sol`

- L66: `constructor( address kernel_, address collateralToken_, address debtToken_, uint96 initialOriginationLtv_, uint96 maxOriginationLtvDelta_, uint32 minOriginationLtvTargetTimeDelta_, uint96 maxOriginationLtvRateOfChange_, uint16 maxLiquidationLtvPremiumBps_, uint16 liquidationLtvPremiumBps_ ) Policy(Kernel(kernel_))`
- L106: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L119: `function setMaxOriginationLtvDelta(uint96 maxDelta) external override onlyAdminRole`
- L125: `function setMinOriginationLtvTargetTimeDelta( uint32 minTargetTimeDelta ) external override onlyAdminRole`
- L133: `function setMaxOriginationLtvRateOfChange( uint96 originationLtvDelta, uint32 timeDelta ) external override onlyAdminRole`
- L144: `function setOriginationLtvAt( uint96 targetValue, uint40 targetTime ) external override onlyAdminRole`
- L186: `function setMaxLiquidationLtvPremiumBps(uint16 maxPremiumBps) external override onlyAdminRole`
- L193: `function setLiquidationLtvPremiumBps(uint16 premiumBps) external override onlyAdminRole`
- L208: `function collateralToken() external view override returns (IERC20)`
- L213: `function debtToken() external view override returns (IERC20)`
- L217: `function currentLtvs() public view override returns (uint96 originationLtv, uint96 liquidationLtv)`
- L228: `function currentLiquidationLtv() external view override returns (uint96)`
- L233: `function currentOriginationLtv() public view override returns (uint96)`
- L250: `function _currentLiquidationLtv(uint96 oltv) private view returns (uint96)`

기존 테스트 참조 후보: src/test/policies/cooler/CoolerLtvOracle.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol

## src/policies/cooler/CoolerTreasuryBorrower.sol

구분: source / 정의: CoolerTreasuryBorrower

의존 import: `src/Kernel.sol`, `src/policies/utils/PolicyEnabler.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/TRSRY/TRSRY.v1.sol`, `src/interfaces/IERC20.sol`, `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `solmate/utils/SafeTransferLib.sol`, `policies/interfaces/cooler/ICoolerTreasuryBorrower.sol`

- L42: `constructor(address kernel_, address susds_) Policy(Kernel(kernel_))`
- L53: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L71: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L80: `function borrow( uint256 amountInWad, address recipient ) external override onlyEnabled onlyRole(COOLER_ROLE)`
- L103: `function repay() external override onlyEnabled onlyRole(COOLER_ROLE)`
- L112: `function writeOffDebt( uint256 debtTokenAmount ) external override onlyEnabled onlyRole(COOLER_ROLE)`
- L119: `function setDebt(uint256 debtTokenAmount) external override onlyEnabled onlyAdminRole`
- L124: `function debtToken() external view override returns (IERC20)`
- L129: `function convertToDebtTokenAmount( uint256 amountInWad ) external view override returns (IERC20 dToken, uint256 dTokenAmount)`
- L137: `function _reduceDebtToTreasury(uint256 debtTokenAmount) private`

기존 테스트 참조 후보: src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerAdmin.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol

## src/policies/cooler/MonoCooler.sol

구분: source / 정의: MonoCooler

의존 import: `src/interfaces/IERC20.sol`, `solmate/tokens/ERC20.sol`, `solmate/utils/SafeTransferLib.sol`, `solmate/utils/FixedPointMathLib.sol`, `openzeppelin/utils/cryptography/ECDSA.sol`, `interfaces/IStaking.sol`, `src/Kernel.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/ROLES/OlympusRoles.sol`, `src/policies/utils/PolicyAdmin.sol`, `src/policies/utils/RoleDefinitions.sol`, `modules/DLGTE/IDLGTE.v1.sol`, `modules/DLGTE/DLGTE.v1.sol`, `policies/interfaces/cooler/IMonoCooler.sol`, `policies/interfaces/cooler/ICoolerLtvOracle.sol`, `policies/interfaces/cooler/ICoolerTreasuryBorrower.sol`, `libraries/SafeCast.sol`, `libraries/CompoundedInterest.sol`

- L141: `constructor( address ohm_, address gohm_, address staking_, address kernel_, address ltvOracle_, uint96 interestRateWad_, uint256 minDebtRequired_ ) Policy(Kernel(kernel_))`
- L171: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L211: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L229: `function setAuthorization(address authorized, uint96 authorizationDeadline) external override`
- L235: `function setAuthorizationWithSig( Authorization memory authorization, Signature calldata signature ) external override`
- L265: `function isSenderAuthorized( address sender, address onBehalfOf ) public view override returns (bool)`
- L272: `function _requireSenderAuthorized(address sender, address onBehalfOf) internal view`
- L281: `function addCollateral( uint128 collateralAmount, address onBehalfOf, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external override`
- L321: `function withdrawCollateral( uint128 collateralAmount, address onBehalfOf, address recipient, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external override returns (uint128 collateralWithdrawn)`
- L401: `function borrow( uint128 borrowAmount, address onBehalfOf, address recipient ) external override returns (uint128 amountBorrowed)`
- L464: `function repay( uint128 repayAmount, address onBehalfOf ) external override returns (uint128 amountRepaid)`
- L526: `function applyDelegations( IDLGTEv1.DelegationRequest[] calldata delegationRequests, address onBehalfOf ) external override returns (uint256 totalDelegated, uint256 totalUndelegated, uint256 undelegatedBalance)`
- L542: `function applyUnhealthyDelegations( address account, uint256 autoRescindMaxNumDelegates ) external override returns (uint256 totalUndelegated, uint256 undelegatedBalance)`
- L559: `function batchLiquidate( address[] calldata accounts ) external override returns ( uint128 totalCollateralClaimed, uint128 totalDebtWiped, uint128 totalLiquidationIncentive )`
- L633: `function setLtvOracle(address newOracle) external override onlyAdminRole`
- L645: `function setTreasuryBorrower(address newTreasuryBorrower) external override`
- L656: `function setLiquidationsPaused(bool isPaused) external override onlyEmergencyOrAdminRole`
- L662: `function setBorrowPaused(bool isPaused) external override onlyEmergencyOrAdminRole`
- L668: `function setInterestRateWad(uint96 newInterestRate) external override onlyAdminRole`
- L679: `function setMaxDelegateAddresses( address account, uint32 maxDelegateAddresses ) external override onlyAdminRole`
- L687: `function checkpointDebt() external override returns (uint128 , uint256 )`
- L701: `function collateralToken() external view override returns (IERC20)`
- L706: `function ohm() external view override returns (IERC20)`
- L711: `function debtToken() external view override returns (IERC20)`
- L716: `function staking() external view override returns (IStaking)`
- L721: `function minDebtRequired() external view override returns (uint256)`
- L726: `function loanToValues() external view override returns (uint96 maxOriginationLtv, uint96 liquidationLtv)`
- L736: `function debtDeltaForMaxOriginationLtv( address account, int128 collateralDelta ) external view override returns (int128 debtDelta)`
- L756: `function accountPosition( address account ) external view override returns (AccountPosition memory position)`
- L794: `function computeLiquidity( address[] calldata accounts ) external view override returns (LiquidationStatus[] memory status)`
- L806: `function accountDelegationsList( address account, uint256 startIndex, uint256 maxItems ) external view override returns (IDLGTEv1.AccountDelegation[] memory delegations)`
- L815: `function accountState(address account) external view override returns (AccountState memory)`
- L820: `function accountCollateral(address account) external view override returns (uint128)`
- L825: `function accountDebt(address account) external view override returns (uint128)`
- L837: `function globalState() external view override returns (uint128 , uint256 )`
- L878: `function _globalStateRW() private returns (GlobalStateCache memory gStateCache)`
- L892: `function _globalStateRO() private view returns (GlobalStateCache memory gStateCache)`
- L899: `function _initGlobalStateCache( GlobalStateCache memory gStateCache ) private view returns (bool dirty)`
- L935: `function _reduceTotalDebt(GlobalStateCache memory gStateCache, uint128 repayAmount) private`
- L951: `function _maxDebt( uint128 collateral, uint256 maxOriginationLtv ) private pure returns (uint128)`
- L964: `function _minCollateral( uint128 debt, uint256 maxOriginationLtv ) private pure returns (uint128)`
- L976: `function _validateOriginationLtv(uint128 ltv, uint256 maxOriginationLtv) private pure`
- L985: `function _calculateCurrentLtv( uint128 currentDebt, uint128 collateral ) private pure returns (uint128)`
- L999: `function _computeLiquidity( AccountState memory aStateCache, GlobalStateCache memory gStateCache ) private pure returns (LiquidationStatus memory status)`
- L1040: `function _currentAccountDebt( uint128 accountDebtCheckpoint_, uint256 accountInterestAccumulatorRay_, uint256 globalInterestAccumulatorRay_ ) private pure returns (uint128 result)`
- L1059: `function _requireAmountNonZero(uint256 amount_) internal pure`
- L1063: `function _requireAddressNonZero(address addr_) internal pure`

기존 테스트 참조 후보: src/test/policies/cooler/MonoCoolerAdmin.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/cooler/MonoCoolerLiquidations.t.sol

## src/policies/deposits/BaseDepositFacility.sol

구분: source / 정의: BaseDepositFacility

의존 import: `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/bases/interfaces/IAssetManager.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `src/libraries/FullMath.sol`, `src/libraries/TransferHelper.sol`, `src/Kernel.sol`, `@openzeppelin-5.3.0/utils/ReentrancyGuard.sol`, `@openzeppelin-5.3.0/utils/structs/EnumerableSet.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/DEPOS/DEPOS.v1.sol`

- L67: `function _onlyAuthorizedOperator() internal view`
- L81: `constructor(address kernel_, address depositManager_) Policy(Kernel(kernel_))`
- L88: `function authorizeOperator(address operator_) external onlyEnabled onlyAdminRole`
- L98: `function deauthorizeOperator(address operator_) external onlyEnabled onlyEmergencyOrAdminRole`
- L108: `function isAuthorizedOperator(address operator_) external view returns (bool)`
- L113: `function getOperators() external view returns (address[] memory operators)`
- L119: `function _getCommittedDepositsKey( IERC20 depositToken_, address operator_ ) internal pure returns (bytes32)`
- L130: `function _getAssetPeriodKey( IERC20 asset_, uint8 depositPeriod_ ) internal pure returns (bytes32)`
- L143: `function handleCommit( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator`
- L183: `function handleCommitCancel( IERC20 depositToken_, uint8, uint256 amount_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator`
- L211: `function handleCommitWithdraw( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address recipient_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator returns (uint256)`
- L258: `function handleBorrow( IERC20 depositToken_, uint8, uint256 amount_, address recipient_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator returns (uint256)`
- L304: `function handleLoanRepay( IERC20 depositToken_, uint8, uint256 amount_, uint256 maxAmount_, address payer_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator returns (uint256)`
- L340: `function handleLoanDefault( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address payer_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator`
- L366: `function handlePositionRedemption( uint256 positionId_, uint256 amount_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator`
- L389: `function handlePositionCancelRedemption( uint256 positionId_, uint256 amount_ ) external nonReentrant onlyEnabled onlyAuthorizedOperator`
- L408: `function getAvailableDeposits(IERC20 depositToken_) public view returns (uint256)`
- L429: `function getCommittedDeposits( IERC20 depositToken_, address operator_ ) public view returns (uint256)`
- L440: `function getCommittedDeposits(IERC20 depositToken_) public view returns (uint256)`
- L446: `function _validateAvailableDeposits(IERC20 depositToken_, uint256 amount_) internal view`
- L453: `function _previewReclaim( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_ ) internal view returns (uint256 reclaimed)`
- L472: `function previewReclaim( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_ ) public view onlyEnabled returns (uint256 reclaimed)`
- L492: `function reclaim( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_ ) external nonReentrant onlyEnabled returns (uint256 reclaimed)`
- L547: `function split( uint256 positionId_, uint256 amount_, address to_, bool wrap_ ) external nonReentrant onlyEnabled returns (uint256)`
- L605: `function _split(uint256 oldPositionId_, uint256 amount_) internal virtual`
- L618: `function setAssetPeriodReclaimRate( IERC20 asset_, uint8 depositPeriod_, uint16 reclaimRate_ ) external onlyEnabled onlyManagerOrAdminRole`
- L647: `function getAssetPeriodReclaimRate( IERC20 asset_, uint8 depositPeriod_ ) external view returns (uint16 reclaimRate)`
- L656: `function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/policies/deposits/ConvertibleDepositAuctioneer.sol

구분: source / 정의: ConvertibleDepositAuctioneer

의존 import: `@solmate-6.2.0/utils/ReentrancyGuard.sol`, `@solmate-6.2.0/utils/FixedPointMathLib.sol`, `src/libraries/FullMath.sol`, `@openzeppelin-5.3.0/utils/structs/EnumerableSet.sol`, `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`

- L152: `constructor( address kernel_, address cdFacility_, address depositAsset_ ) Policy(Kernel(kernel_))`
- L169: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L177: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L184: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L209: `function bid( uint8 depositPeriod_, uint256 depositAmount_, uint256 minOhmOut_, bool wrapPosition_, bool wrapReceipt_ ) external override nonReentrant onlyEnabled onlyDepositPeriodEnabled(depositPeriod_) returns (uint256, uint256, uint256, uint256)`
- L237: `function _bid(BidParams memory params) internal returns (uint256, uint256, uint256, uint256)`
- L338: `function _previewBid( uint256 deposit_, Tick memory tick_ ) internal view returns (BidOutput memory output)`
- L412: `function previewBid( uint8 depositPeriod_, uint256 bidAmount_ ) external view override onlyEnabled onlyDepositPeriodEnabled(depositPeriod_) returns (uint256 ohmOut)`
- L451: `function _getConvertedDeposit( uint256 deposit_, uint256 price_ ) internal pure returns (uint256 convertibleAmount)`
- L466: `function _getNewTickPrice( uint256 currentPrice_, uint256 tickStep_ ) internal pure returns (uint256 newPrice)`
- L480: `function _getNewTickSize( uint256 ohmOut_, AuctionParameters memory auctionParams_ ) internal view returns (uint256 newTickSize)`
- L523: `function _getOhmUntilNextThreshold( uint256 currentConvertible_, uint256 target_ ) internal pure returns (uint256 ohmUntilThreshold)`
- L535: `function _getCurrentTick(uint8 depositPeriod_) internal view returns (Tick memory tick)`
- L596: `function getCurrentTick( uint8 depositPeriod_ ) external view onlyDepositPeriodEnabled(depositPeriod_) returns (Tick memory tick)`
- L605: `function getPreviousTick(uint8 depositPeriod_) public view override returns (Tick memory tick)`
- L610: `function getCurrentTickSize() external view override returns (uint256)`
- L615: `function getAuctionParameters() external view override returns (AuctionParameters memory)`
- L620: `function isAuctionActive() external view override returns (bool)`
- L625: `function getDayState() external view override returns (Day memory)`
- L630: `function getTickStep() external view override returns (uint24)`
- L635: `function getMinimumBid() external view override returns (uint256)`
- L640: `function getAuctionTrackingPeriod() external view override returns (uint8)`
- L645: `function getAuctionResultsNextIndex() external view override returns (uint8)`
- L650: `function getAuctionResults() external view override returns (int256[] memory)`
- L659: `function _validateNoDuplicatePendingChange(uint8 depositPeriod_, bool enable_) internal view`
- L676: `function _getEffectiveDepositPeriodState( uint8 depositPeriod_ ) internal view returns (bool effectiveState)`
- L700: `function _processPendingDepositPeriodChanges(uint256 tickSize_, uint256 minPrice_) internal`
- L723: `function _enableDepositPeriod( uint8 depositPeriod_, uint256 tickSize_, uint256 minPrice_ ) internal`
- L753: `function _disableDepositPeriod(uint8 depositPeriod_) internal`
- L776: `function getDepositAsset() external view override returns (IERC20)`
- L781: `function getDepositPeriods() external view override returns (uint8[] memory)`
- L792: `function isDepositPeriodEnabled( uint8 depositPeriod_ ) public view override returns (bool isEnabled, bool isPendingEnabled)`
- L800: `function _onlyDepositPeriodEnabled(uint8 depositPeriod_) internal view`
- L826: `function enableDepositPeriod(uint8 depositPeriod_) external override onlyManagerOrAdminRole`
- L852: `function disableDepositPeriod(uint8 depositPeriod_) external override onlyManagerOrAdminRole`
- L870: `function getDepositPeriodsCount() external view override returns (uint256)`
- L875: `function getPendingDepositPeriodChanges() external view returns (PendingDepositPeriodChange[] memory)`
- L885: `function _setAuctionParameters(uint256 target_, uint256 tickSize_, uint256 minPrice_) internal`
- L911: `function _storeAuctionResults(uint256 previousTarget_) internal`
- L955: `function _setNewTickParameters( uint256 tickSize_, uint256 minPrice_, bool enforceCapacity_, bool enforceMinPrice_, bool setLastUpdate_ ) internal`
- L1000: `function _updateCurrentTicks(uint8 excludedDepositPeriod_) internal`
- L1036: `function setAuctionParameters( uint256 target_, uint256 tickSize_, uint256 minPrice_ ) external override onlyRole(ROLE_EMISSION_MANAGER)`
- L1069: `function setTickStep(uint24 newStep_) public override onlyManagerOrAdminRole`
- L1085: `function getTickSizeBase() external view override returns (uint256)`
- L1095: `function setTickSizeBase(uint256 newBase_) public override onlyManagerOrAdminRole`
- L1115: `function setAuctionTrackingPeriod(uint8 days_) public override onlyManagerOrAdminRole`
- L1135: `function setMinimumBid(uint256 minimumBid_) external override onlyManagerOrAdminRole`
- L1160: `function _enable(bytes calldata enableData_) internal override`

기존 테스트 참조 후보: src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/deposits/ConvertibleDepositFacility.sol

구분: source / 정의: ConvertibleDepositFacility

의존 import: `src/interfaces/IERC20.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/interfaces/IPeriodicTask.sol`, `src/libraries/FullMath.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/MINTR/MINTR.v1.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/DEPOS/DEPOS.v1.sol`, `src/policies/utils/RoleDefinitions.sol`, `src/policies/deposits/BaseDepositFacility.sol`

- L46: `constructor( address kernel_, address depositManager_ ) BaseDepositFacility(kernel_, depositManager_)`
- L54: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L72: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L95: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L109: `function createPosition( CreatePositionParams calldata params_ ) external onlyRole(ROLE_AUCTIONEER) nonReentrant onlyEnabled returns (uint256 positionId, uint256 receiptTokenId, uint256 actualAmount)`
- L157: `function deposit( IERC20 asset_, uint8 periodMonths_, uint256 amount_, bool wrapReceipt_ ) external nonReentrant onlyEnabled returns (uint256 receiptTokenId, uint256 actualAmount)`
- L190: `function _previewConvert( address depositor_, uint256 positionId_, uint256 amount_, address previousAsset_, uint8 previousPeriodMonths_ ) internal view returns (uint256 convertedTokenOut, address currentAsset, uint8 currentPeriodMonths)`
- L253: `function previewConvert( address depositor_, uint256[] memory positionIds_, uint256[] memory amounts_ ) external view onlyEnabled returns (uint256 receiptTokenIn, uint256 convertedTokenOut)`
- L301: `function convert( uint256[] memory positionIds_, uint256[] memory amounts_, bool wrappedReceipt_ ) external nonReentrant onlyEnabled returns (uint256 receiptTokenIn, uint256 convertedTokenOut)`
- L372: `function previewClaimYield(IERC20 asset_) public view returns (uint256 yieldAssets)`
- L378: `function claimYield(IERC20 asset_) public returns (uint256)`
- L387: `function claimYield(IERC20 asset_, uint256 amount_) public returns (uint256)`
- L406: `function claimAllYield() external`
- L420: `function convertedToken() external view returns (address)`
- L434: `function execute() external onlyRole(HEART_ROLE)`
- L448: `function supportsInterface( bytes4 interfaceId ) public view virtual override(BaseDepositFacility, IPeriodicTask) returns (bool)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositFacility/authorizeOperator.t.sol, src/test/policies/ConvertibleDepositFacility/claimAllYield.t.sol, src/test/policies/ConvertibleDepositFacility/claimYield.t.sol, src/test/policies/ConvertibleDepositFacility/constructor.t.sol, src/test/policies/ConvertibleDepositFacility/convert.t.sol, src/test/policies/ConvertibleDepositFacility/deauthorizeOperator.t.sol, src/test/policies/ConvertibleDepositFacility/execute.t.sol, src/test/policies/ConvertibleDepositFacility/handleBorrow.t.sol, src/test/policies/ConvertibleDepositFacility/handleCommit.t.sol, src/test/policies/ConvertibleDepositFacility/handleCommitCancel.t.sol, src/test/policies/ConvertibleDepositFacility/handleCommitWithdraw.t.sol, src/test/policies/ConvertibleDepositFacility/handleLoanDefault.t.sol, src/test/policies/ConvertibleDepositFacility/handleLoanRepay.t.sol, src/test/policies/DepositRedemptionVault/authorizeFacility.t.sol, src/test/policies/DepositRedemptionVault/deauthorizeFacility.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/deposits/DepositManager.sol

구분: source / 정의: DepositManager

의존 import: `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `src/interfaces/IERC4626.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@openzeppelin-5.3.0/utils/structs/EnumerableSet.sol`, `src/libraries/TransferHelper.sol`, `src/Kernel.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/bases/BaseAssetManager.sol`, `src/policies/deposits/ReceiptTokenManager.sol`

- L74: `function _onlyAssetPeriodExists( IERC20 asset_, uint8 depositPeriod_, address operator_ ) internal view`
- L100: `function _onlyAssetPeriodEnabled( IERC20 asset_, uint8 depositPeriod_, address operator_ ) internal view`
- L132: `constructor(address kernel_, address tokenManager_) Policy(Kernel(kernel_))`
- L146: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L154: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L161: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L185: `function deposit( DepositParams calldata params_ ) external onlyEnabled onlyRole(ROLE_DEPOSIT_OPERATOR) onlyAssetPeriodEnabled(params_.asset, params_.depositPeriod, msg.sender) returns (uint256 receiptTokenId, uint256 actualAmount)`
- L228: `function maxClaimYield(IERC20 asset_, address operator_) external view returns (uint256)`
- L252: `function claimYield( IERC20 asset_, address recipient_, uint256 amount_ ) external onlyEnabled onlyRole(ROLE_DEPOSIT_OPERATOR) onlyConfiguredAsset(asset_) returns (uint256 actualAmount)`
- L293: `function withdraw( WithdrawParams calldata params_ ) external onlyEnabled onlyRole(ROLE_DEPOSIT_OPERATOR) returns (uint256 actualAmount)`
- L327: `function getOperatorLiabilities( IERC20 asset_, address operator_ ) external view returns (uint256)`
- L336: `function _getAssetLiabilitiesKey( IERC20 asset_, address operator_ ) internal pure returns (bytes32)`
- L353: `function _validateOperatorSolvency(IERC20 asset_, address operator_) internal view`
- L382: `function setOperatorName( address operator_, string calldata name_ ) external onlyEnabled onlyManagerOrAdminRole`
- L432: `function getOperatorName(address operator_) public view returns (string memory)`
- L450: `function isAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) public view override returns (AssetPeriodStatus memory status)`
- L476: `function addAsset( IERC20 asset_, IERC4626 vault_, uint256 depositCap_, uint256 minimumDeposit_ ) external onlyEnabled onlyManagerOrAdminRole`
- L491: `function setAssetDepositCap( IERC20 asset_, uint256 depositCap_ ) external onlyEnabled onlyManagerOrAdminRole`
- L504: `function setAssetMinimumDeposit( IERC20 asset_, uint256 minimumDeposit_ ) external onlyEnabled onlyManagerOrAdminRole`
- L523: `function addAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external onlyEnabled onlyManagerOrAdminRole onlyConfiguredAsset(asset_) returns (uint256 receiptTokenId)`
- L562: `function enableAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external onlyEnabled onlyManagerOrAdminRole onlyAssetPeriodExists(asset_, depositPeriod_, operator_)`
- L595: `function disableAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external onlyEnabled onlyManagerOrAdminRole onlyAssetPeriodExists(asset_, depositPeriod_, operator_)`
- L621: `function getAssetPeriods() external view override returns (AssetPeriod[] memory assetPeriods)`
- L635: `function getAssetPeriod(uint256 tokenId_) public view override returns (AssetPeriod memory)`
- L640: `function getAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) public view override returns (AssetPeriod memory)`
- L662: `function borrowingWithdraw( BorrowingWithdrawParams calldata params_ ) external onlyEnabled onlyRole(ROLE_DEPOSIT_OPERATOR) returns (uint256 actualAmount)`
- L719: `function borrowingRepay( BorrowingRepayParams calldata params_ ) external onlyEnabled onlyRole(ROLE_DEPOSIT_OPERATOR) returns (uint256 actualAmount)`
- L765: `function borrowingDefault( BorrowingDefaultParams calldata params_ ) external onlyEnabled onlyRole(ROLE_DEPOSIT_OPERATOR)`
- L815: `function getBorrowedAmount( IERC20 asset_, address operator_ ) public view returns (uint256 borrowed)`
- L823: `function getBorrowingCapacity( IERC20 asset_, address operator_ ) public view returns (uint256 capacity)`
- L840: `function _setReceiptTokenData( IERC20 asset_, uint8 depositPeriod_, address operator_ ) internal returns (uint256 tokenId)`
- L874: `function getReceiptTokenId( IERC20 asset_, uint8 depositPeriod_, address operator_ ) public view override returns (uint256)`
- L889: `function getReceiptTokenManager() external view override returns (IReceiptTokenManager)`
- L894: `function getReceiptTokenIds() external view override returns (uint256[] memory)`
- L899: `function getReceiptToken( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external view override returns (uint256 tokenId, address wrappedToken)`
- L916: `function supportsInterface( bytes4 interfaceId ) public view virtual override(BaseAssetManager, PolicyEnabler) returns (bool)`
- L934: `function rescue(address token_) external onlyEnabled onlyAdminRole`

기존 테스트 참조 후보: src/test/policies/DepositManager/addAsset.t.sol, src/test/policies/DepositManager/borrowingDefault.t.sol, src/test/policies/DepositManager/borrowingRepay.t.sol, src/test/policies/DepositManager/borrowingWithdraw.t.sol, src/test/policies/DepositManager/setAssetDepositCap.t.sol, src/test/policies/DepositManager/setAssetMinimumDeposit.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/deposits/DepositRedemptionVault.sol

구분: source / 정의: DepositRedemptionVault

의존 import: `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@solmate-6.2.0/utils/ReentrancyGuard.sol`, `@openzeppelin-5.3.0/utils/structs/EnumerableSet.sol`, `src/libraries/FullMath.sol`, `src/libraries/TransferHelper.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/DEPOS/DEPOS.v1.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`

- L89: `constructor(address kernel_, address depositManager_) Policy(Kernel(kernel_))`
- L101: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L113: `function requestPermissions() external pure override returns (Permissions[] memory permissions)`
- L123: `function authorizeFacility(address facility_) external onlyAdminRole`
- L146: `function deauthorizeFacility(address facility_) external onlyEmergencyOrAdminRole`
- L156: `function isAuthorizedFacility(address facility_) external view returns (bool)`
- L161: `function getAuthorizedFacilities() external view returns (address[] memory)`
- L168: `function _pullReceiptToken( IERC20 depositToken_, uint8 depositPeriod_, address facility_, uint256 amount_ ) internal`
- L186: `function _getUserRedemptionKey( address user_, uint16 redemptionId_ ) internal pure returns (bytes32)`
- L197: `function _getAssetFacilityKey( address asset_, address facility_ ) internal pure returns (bytes32)`
- L205: `function getUserRedemptionCount(address user_) external view returns (uint16 count)`
- L210: `function getUserRedemption( address user_, uint16 redemptionId_ ) external view returns (UserRedemption memory redemption)`
- L226: `function getUserRedemptions(address user_) external view returns (UserRedemption[] memory)`
- L239: `function _onlyValidRedemptionId(address user_, uint16 redemptionId_) internal view`
- L251: `function _validateFacility(address facility_) internal view`
- L268: `function startRedemption( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address facility_ ) external nonReentrant onlyEnabled onlyValidFacility(facility_) returns (uint16 redemptionId)`
- L316: `function startRedemption( uint256 positionId_, uint256 amount_ ) external nonReentrant onlyEnabled returns (uint16 redemptionId)`
- L384: `function cancelRedemption( uint16 redemptionId_, uint256 amount_ ) external nonReentrant onlyEnabled onlyValidRedemptionId(msg.sender, redemptionId_)`
- L462: `function finishRedemption( uint16 redemptionId_ ) external nonReentrant onlyEnabled onlyValidRedemptionId(msg.sender, redemptionId_) returns (uint256 actualAmount)`
- L528: `function _calculateInterest( uint256 principal_, uint256 interestRate_, uint256 depositPeriod_ ) internal pure returns (uint256)`
- L541: `function _previewBorrowAgainstRedemption( address user_, uint16 redemptionId_ ) internal view returns (uint256, uint256, uint48)`
- L579: `function previewBorrowAgainstRedemption( address user_, uint16 redemptionId_ ) external view returns (uint256, uint256, uint48)`
- L598: `function borrowAgainstRedemption( uint16 redemptionId_ ) external nonReentrant onlyEnabled onlyValidRedemptionId(msg.sender, redemptionId_) returns (uint256)`
- L670: `function repayLoan( uint16 redemptionId_, uint256 amount_, uint256 maxSlippage_ ) external nonReentrant onlyEnabled onlyValidRedemptionId(msg.sender, redemptionId_)`
- L767: `function _previewExtendLoan( address asset_, address facility_, uint256 principal_, uint48 dueDate_, uint8 extensionMonths_ ) internal view returns (uint48, uint256)`
- L796: `function previewExtendLoan( address user_, uint16 redemptionId_, uint8 months_ ) external view onlyValidRedemptionId(user_, redemptionId_) returns (uint48, uint256)`
- L840: `function extendLoan( uint16 redemptionId_, uint8 months_ ) external nonReentrant onlyEnabled onlyValidRedemptionId(msg.sender, redemptionId_)`
- L898: `function claimDefaultedLoan( address user_, uint16 redemptionId_ ) external nonReentrant onlyEnabled onlyValidRedemptionId(user_, redemptionId_)`
- L1021: `function getRedemptionLoan( address user_, uint16 redemptionId_ ) external view returns (Loan memory)`
- L1041: `function setMaxBorrowPercentage( IERC20 asset_, address facility_, uint16 percent_ ) external onlyEnabled onlyManagerOrAdminRole`
- L1058: `function getMaxBorrowPercentage( IERC20 asset_, address facility_ ) external view returns (uint16)`
- L1076: `function setAnnualInterestRate( IERC20 asset_, address facility_, uint16 rate_ ) external onlyEnabled onlyManagerOrAdminRole`
- L1091: `function getAnnualInterestRate( IERC20 asset_, address facility_ ) external view returns (uint16)`
- L1101: `function setClaimDefaultRewardPercentage( uint16 percent_ ) external onlyEnabled onlyManagerOrAdminRole`
- L1112: `function getClaimDefaultRewardPercentage() external view returns (uint16)`
- L1118: `function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool)`

기존 테스트 참조 후보: src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/deposits/LimitOrders.sol

구분: source / 정의: CDAuctioneerLimitOrders

의존 import: `../interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `../interfaces/deposits/ILimitOrders.sol`, `../../interfaces/IVersioned.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@openzeppelin-5.3.0/token/ERC721/IERC721Receiver.sol`, `@openzeppelin-5.3.0/utils/ReentrancyGuardTransient.sol`, `@openzeppelin-5.3.0/token/ERC20/utils/SafeERC20.sol`, `@openzeppelin-5.3.0/access/Ownable.sol`, `@openzeppelin-5.3.0/token/ERC20/ERC20.sol`, `@openzeppelin-5.3.0/token/ERC721/ERC721.sol`, `@openzeppelin-5.3.0/token/ERC20/extensions/ERC4626.sol`, `@openzeppelin-5.3.0/token/ERC721/utils/ERC721Utils.sol`, `@openzeppelin-5.3.0/utils/math/Math.sol`, `src/periphery/PeripheryEnabler.sol`

- L87: `constructor( address owner_, address depositManager_, address cdAuctioneer_, address usds_, address sUsds_, address positionNft_, address yieldRecipient_, uint8[] memory depositPeriods_, address[] memory receiptTokens_ ) Ownable(owner_)`
- L124: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L135: `function setYieldRecipient(address newRecipient_) external onlyOwner onlyEnabled`
- L152: `function addDepositPeriod( uint8 depositPeriod_, address receiptToken_ ) external onlyOwner onlyEnabled`
- L168: `function _addDepositPeriod(uint8 depositPeriod_, address receiptToken_) internal`
- L200: `function removeDepositPeriod(uint8 depositPeriod_) external onlyOwner onlyEnabled`
- L221: `function _deposit( uint256 depositBudget_, uint256 incentiveBudget_ ) internal returns (uint256 actualDepositBudget, uint256 actualIncentiveBudget)`
- L271: `function createOrder( uint8 depositPeriod_, uint256 depositBudget_, uint256 incentiveBudget_, uint256 maxPrice_, uint256 minFillSize_ ) external nonReentrant onlyEnabled returns (uint256 orderId)`
- L340: `function _calculateFillAndIncentive( LimitOrder storage order_, uint256 fillAmount_ ) internal view returns (uint256 cappedFill, uint256 incentive, uint256 remainingDeposit)`
- L375: `function fillOrder( uint256 orderId_, uint256 fillAmount_ ) external nonReentrant onlyEnabled returns (uint256, uint256, uint256)`
- L457: `function cancelOrder(uint256 orderId_) external nonReentrant`
- L486: `function getAccruedYield() external view returns (uint256)`
- L494: `function getAccruedYieldShares() public view returns (uint256)`
- L506: `function sweepYield() external nonReentrant onlyEnabled returns (uint256 shares)`
- L523: `function getOrder(uint256 orderId_) external view returns (LimitOrder memory)`
- L531: `function getOrdersForUser(address user_) external view returns (uint256[] memory)`
- L543: `function previewFillOrder( uint256 orderId_, uint256 fillAmount_ ) external view returns (bool canFill, string memory reason, uint256 effectivePrice, uint256 incentive)`
- L561: `function calculateIncentive( uint256 orderId_, uint256 fillAmount_ ) public view returns (uint256 incentive, uint256 incentiveRate)`
- L581: `function canFillOrder( uint256 orderId_, uint256 fillAmount_ ) public view returns (bool canFill, string memory reason, uint256 effectivePrice)`
- L626: `function getRemaining( uint256 orderId_ ) external view returns (uint256 deposit, uint256 incentive)`
- L639: `function getExecutionPrice( uint8 depositPeriod_, uint256 fillAmount_ ) external view returns (uint256)`
- L653: `function getFillableOrders(uint8 depositPeriod_) external view returns (uint256[] memory)`
- L665: `function getFillableOrders( uint8 depositPeriod_, uint256 index0, uint256 index1 ) external view returns (uint256[] memory)`
- L681: `function _getFillableOrders( uint8 depositPeriod_, uint256 index0, uint256 index1 ) internal view returns (uint256[] memory)`
- L706: `function _isOrderFillable(uint256 orderId_, uint8 depositPeriod_) internal view returns (bool)`
- L726: `function _requireEnabledDepositPeriod(uint8 depositPeriod_) private view`
- L735: `function _onlyOwner() internal view override`
- L741: `function _enable(bytes calldata enableData_) internal override`
- L747: `function _disable(bytes calldata disableData_) internal override`
- L756: `function onERC721Received( address, address, uint256, bytes calldata ) external pure override returns (bytes4)`
- L767: `function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrdersFork.t.sol

## src/policies/deposits/ReceiptTokenManager.sol

구분: source / 정의: ReceiptTokenManager

의존 import: `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/libraries/ERC6909Wrappable.sol`, `src/libraries/CloneableReceiptToken.sol`, `src/libraries/Uint2Str.sol`, `src/libraries/String.sol`, `src/interfaces/IDepositReceiptToken.sol`

- L40: `constructor() ERC6909Wrappable(address(new CloneableReceiptToken()))`
- L50: `function createToken( IERC20 asset_, uint8 depositPeriod_, address operator_, string memory operatorName_ ) external returns (uint256 tokenId)`
- L115: `function _onlyTokenOwner(uint256 tokenId_) internal view`
- L133: `function mint( address to_, uint256 tokenId_, uint256 amount_, bool shouldWrap_ ) external onlyValidTokenId(tokenId_) onlyTokenOwner(tokenId_)`
- L151: `function burn( address from_, uint256 tokenId_, uint256 amount_, bool isWrapped_ ) external onlyValidTokenId(tokenId_) onlyTokenOwner(tokenId_)`
- L163: `function getReceiptTokenId( address owner_, IERC20 asset_, uint8 depositPeriod_, address operator_ ) public pure override returns (uint256)`
- L173: `function getTokenName(uint256 tokenId_) public view override returns (string memory)`
- L178: `function getTokenSymbol(uint256 tokenId_) public view override returns (string memory)`
- L183: `function getTokenDecimals(uint256 tokenId_) public view override returns (uint8)`
- L188: `function getTokenOwner(uint256 tokenId_) public view override returns (address)`
- L193: `function getTokenAsset(uint256 tokenId_) external view override returns (IERC20)`
- L200: `function getTokenDepositPeriod(uint256 tokenId_) external view override returns (uint8)`
- L207: `function getTokenOperator(uint256 tokenId_) external view override returns (address)`
- L215: `function supportsInterface( bytes4 interfaceId ) public view virtual override(ERC6909Wrappable, IERC165) returns (bool)`

기존 테스트 참조 후보: src/test/policies/ReceiptTokenManager/createToken.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/ICCIPTokenPool.sol

구분: source / 정의: ICCIPTokenPool

의존 import: 없음

- L13: `function getBridgedSupply() external view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol

## src/policies/interfaces/IDistributor.sol

구분: source / 정의: IDistributor

의존 import: `interfaces/IStaking.sol`

- L20: `function triggerRebase() external`
- L28: `function distribute() external`
- L32: `function retrieveBounty() external returns (uint256)`
- L36: `function staking() external view returns (IStaking)`

기존 테스트 참조 후보: src/test/policies/Distributor.t.sol, src/test/policies/Heart.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/IEmissionManager.sol

구분: source / 정의: IEmissionManager

의존 import: 없음


기존 테스트 참조 후보: src/test/policies/EmissionManager.t.sol

## src/policies/interfaces/IEmissionManager_v1_1.sol

구분: source / 정의: IEmissionManager

의존 import: 없음

- L7: `function locallyActive() external view returns (bool)`

기존 테스트 참조 후보: src/test/policies/EmissionManager.t.sol

## src/policies/interfaces/IGenericClearinghouse.sol

구분: source / 정의: IGenericClearinghouse

의존 import: `src/interfaces/IERC20.sol`, `src/external/cooler/interfaces/ICooler.sol`

- L34: `function debtToken() external view returns (IERC20)`
- L37: `function collateralToken() external view returns (IERC20)`
- L40: `function duration() external view returns (uint48)`
- L44: `function interestRate() external view returns (uint256)`
- L47: `function loanToCollateral() external view returns (uint256)`
- L50: `function maxRewardPerLoan() external view returns (uint256)`
- L59: `function lendToCooler(ICooler cooler_, uint256 amount_) external returns (uint256 loanId)`
- L66: `function extendLoan(ICooler cooler_, uint256 loanId_, uint8 times_) external`
- L73: `function claimDefaulted(address[] calldata coolers_, uint256[] calldata loans_) external`
- L81: `function getCollateralForLoan(uint256 principal_) external view returns (uint256)`
- L88: `function getLoanForCollateral( uint256 collateral_ ) external view returns (uint256 principal, uint256 interest)`
- L97: `function interestForLoan( uint256 principal_, uint256 duration_ ) external view returns (uint256 interest)`
- L103: `function principalReceivables() external view returns (uint256)`
- L106: `function interestReceivables() external view returns (uint256)`
- L110: `function getTotalReceivables() external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/policies/interfaces/IHeart.sol

구분: source / 정의: IHeart

의존 import: 없음

- L26: `function beat() external`
- L32: `function resetBeat() external`
- L37: `function setDistributor(address distributor_) external`
- L43: `function setRewardAuctionParams(uint256 maxReward_, uint48 auctionDuration_) external`
- L48: `function frequency() external view returns (uint48)`
- L51: `function currentReward() external view returns (uint256)`

기존 테스트 참조 후보: src/test/policies/Heart.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/IHeart_v1_6.sol

구분: source / 정의: IHeart

의존 import: 없음

- L26: `function beat() external`
- L32: `function resetBeat() external`
- L37: `function activate() external`
- L42: `function deactivate() external`
- L47: `function setOperator(address operator_) external`
- L52: `function setDistributor(address distributor_) external`
- L57: `function setYieldRepo(address yieldRepo_) external`
- L62: `function setReserveMigrator(address reserveMigrator_) external`
- L67: `function setEmissionManager(address emissionManager_) external`
- L73: `function setRewardAuctionParams(uint256 maxReward_, uint48 auctionDuration_) external`
- L78: `function frequency() external view returns (uint48)`
- L81: `function currentReward() external view returns (uint256)`
- L84: `function active() external view returns (bool)`

기존 테스트 참조 후보: src/test/policies/Heart.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/IOperator.sol

구분: source / 정의: IOperator

의존 import: `solmate/tokens/ERC20.sol`, `interfaces/IBondSDA.sol`, `interfaces/IBondCallback.sol`

- L65: `function operate() external`
- L76: `function swap( ERC20 tokenIn_, uint256 amountIn_, uint256 minAmountOut_ ) external returns (uint256 amountOut)`
- L88: `function getAmountOut(ERC20 tokenIn_, uint256 amountIn_) external view returns (uint256)`
- L98: `function setSpreads(bool high_, uint256 cushionSpread_, uint256 wallSpread_) external`
- L104: `function setThresholdFactor(uint256 thresholdFactor_) external`
- L109: `function setCushionFactor(uint32 cushionFactor_) external`
- L116: `function setCushionParams( uint32 duration_, uint32 debtBuffer_, uint32 depositInterval_ ) external`
- L125: `function setReserveFactor(uint32 reserveFactor_) external`
- L133: `function setRegenParams(uint32 wait_, uint32 threshold_, uint32 observe_) external`
- L139: `function setBondContracts(IBondSDA auctioneer_, IBondCallback callback_) external`
- L145: `function initialize() external`
- L151: `function regenerate(bool high_) external`
- L156: `function deactivate() external`
- L161: `function activate() external`
- L167: `function deactivateCushion(bool high_) external`
- L174: `function fullCapacity(bool high_) external view returns (uint256)`
- L177: `function status() external view returns (Status memory)`
- L180: `function config() external view returns (Config memory)`

기존 테스트 참조 후보: src/test/policies/Heart.t.sol

## src/policies/interfaces/IPOLY.sol

구분: source / 정의: IPOLY, IPreviousPOLY, IGenesisClaim

의존 import: 없음

- L38: `function terms(address account_) external view returns (uint256, uint256, uint256)`
- L47: `function claim(address to_, uint256 amount_) external`
- L55: `function pushWalletChange(address newAddress_) external`
- L59: `function pullWalletChange(address oldAddress_) external`
- L68: `function redeemableFor(address account_) external view returns (uint256)`
- L73: `function redeemableFor(Term memory accountTerms_) external view returns (uint256)`
- L77: `function getCirculatingSupply() external view returns (uint256)`
- L82: `function getAccountClaimed(address account_) external returns (uint256)`
- L87: `function getAccountClaimed(Term memory accountTerms_) external returns (uint256)`
- L93: `function validateClaim( uint256 amount_, Term memory accountTerms_ ) external view returns (uint256)`
- L105: `function migrate(address[] calldata accounts_) external`
- L113: `function migrateGenesis(address[] calldata accounts_) external`
- L121: `function setTerms(address account_, uint256 percent_, uint256 gClaimed_, uint256 max_) external`
- L125: `function terms(address account_) external view returns (IPOLY.Term memory)`
- L129: `function terms(address account_) external view returns (IPOLY.GenesisTerm memory)`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol

## src/policies/interfaces/IReserveMigrator.sol

구분: source / 정의: IReserveMigrator

의존 import: 없음

- L21: `function migrate() external`

기존 테스트 참조 후보: src/test/policies/Heart.t.sol

## src/policies/interfaces/IReserveWrapper.sol

구분: source / 정의: IReserveWrapper

의존 import: 없음

- L20: `function getReserve() external view returns (address)`
- L23: `function getSReserve() external view returns (address)`

기존 테스트 참조 후보: src/test/policies/ReserveWrapper.t.sol

## src/policies/interfaces/IV1Migrator.sol

구분: source / 정의: IV1Migrator

의존 import: `src/interfaces/IERC20.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/interfaces/IVersioned.sol`

- L75: `function ohmV1() external view returns (IERC20 ohmV1_)`
- L80: `function ohmV2() external view returns (IERC20 ohmV2_)`
- L86: `function gOHM() external view returns (address gOHM_)`
- L91: `function merkleRoot() external view returns (bytes32 merkleRoot_)`
- L96: `function migratedAmounts(address account_) external view returns (uint256 migratedAmount_)`
- L103: `function remainingMintApproval() external view returns (uint256 remaining_)`
- L108: `function totalMigrated() external view returns (uint256 totalMigrated_)`
- L117: `function previewMigrate(uint256 amount_) external view returns (uint256 ohmV2Amount_)`
- L128: `function migrate(uint256 amount_, bytes32[] calldata proof_, uint256 allocatedAmount_) external`
- L133: `function setMerkleRoot(bytes32 merkleRoot_) external`
- L142: `function setRemainingMintApproval(uint256 approval_) external`
- L148: `function rescue(IERC20 token_) external`
- L156: `function verifyClaim( address account_, uint256 allocatedAmount_, bytes32[] calldata proof_ ) external view returns (bool valid_)`

기존 테스트 참조 후보: src/test/policies/V1Migrator/migrate.t.sol, src/test/policies/V1Migrator/rescue.t.sol, src/test/policies/V1Migrator/setMerkleRoot.t.sol, src/test/policies/V1Migrator/setRemainingMintApproval.t.sol, src/test/policies/V1Migrator/supportsInterface.t.sol

## src/policies/interfaces/IYieldRepo.sol

구분: source / 정의: IYieldRepo

의존 import: 없음

- L14: `function endEpoch() external`
- L19: `function epoch() external view returns (uint48)`
- L22: `function isShutdown() external view returns (bool)`
- L25: `function getReserveBalance() external view returns (uint256)`
- L30: `function getNextYield() external view returns (uint256)`
- L34: `function getOhmBalanceAndBacking() external view returns (uint256, uint256)`

기존 테스트 참조 후보: src/test/policies/Heart.t.sol

## src/policies/interfaces/cooler/ICoolerLtvOracle.sol

구분: source / 정의: ICoolerLtvOracle

의존 import: `../../../interfaces/IERC20.sol`

- L38: `function collateralToken() external view returns (IERC20)`
- L41: `function debtToken() external view returns (IERC20)`
- L44: `function currentLtvs() external view returns (uint96 originationLtv, uint96 liquidationLtv)`
- L47: `function currentOriginationLtv() external view returns (uint96)`
- L50: `function currentLiquidationLtv() external view returns (uint96)`
- L56: `function maxOriginationLtvDelta() external view returns (uint96)`
- L62: `function minOriginationLtvTargetTimeDelta() external view returns (uint32)`
- L67: `function maxOriginationLtvRateOfChange() external view returns (uint96)`
- L70: `function originationLtvData() external view returns ( uint96 startingValue, uint40 startTime, uint96 targetValue, uint40 targetTime, uint96 slope )`
- L83: `function maxLiquidationLtvPremiumBps() external view returns (uint16)`
- L86: `function liquidationLtvPremiumBps() external view returns (uint16)`
- L90: `function setLiquidationLtvPremiumBps(uint16 premiumBps) external`
- L93: `function setMaxLiquidationLtvPremiumBps(uint16 premiumBps) external`
- L98: `function setMaxOriginationLtvDelta(uint96 maxDelta) external`
- L103: `function setMinOriginationLtvTargetTimeDelta(uint32 minTargetTimeDelta) external`
- L108: `function setMaxOriginationLtvRateOfChange( uint96 originationLtvDelta, uint32 timeDelta ) external`
- L116: `function setOriginationLtvAt(uint96 targetOriginationLtv, uint40 targetTime) external`
- L119: `function DECIMALS() external view returns (uint8)`

기존 테스트 참조 후보: src/test/policies/cooler/CoolerLtvOracle.t.sol, src/test/policies/cooler/MonoCoolerLiquidations.t.sol

## src/policies/interfaces/cooler/ICoolerTreasuryBorrower.sol

구분: source / 정의: ICoolerTreasuryBorrower

의존 import: `../../../interfaces/IERC20.sol`

- L26: `function borrow(uint256 amountInWad, address recipient) external`
- L30: `function repay() external`
- L34: `function writeOffDebt(uint256 debtTokenAmount) external`
- L40: `function setDebt(uint256 debtTokenAmount) external`
- L43: `function debtToken() external view returns (IERC20)`
- L46: `function convertToDebtTokenAmount( uint256 amountInWad ) external view returns (IERC20 dToken, uint256 dTokenAmount)`
- L52: `function DECIMALS() external view returns (uint8)`

기존 테스트 참조 후보: src/test/policies/cooler/CoolerTreasuryBorrower.t.sol, src/test/policies/cooler/MonoCoolerAdmin.t.sol

## src/policies/interfaces/cooler/IMonoCooler.sol

구분: source / 정의: IMonoCooler

의존 import: `../../../interfaces/IERC20.sol`, `../../../modules/DLGTE/IDLGTE.v1.sol`, `./ICoolerLtvOracle.sol`, `./ICoolerTreasuryBorrower.sol`, `../../../interfaces/IStaking.sol`

- L164: `function collateralToken() external view returns (IERC20)`
- L167: `function debtToken() external view returns (IERC20)`
- L170: `function ohm() external view returns (IERC20)`
- L173: `function staking() external view returns (IStaking)`
- L178: `function minDebtRequired() external view returns (uint256)`
- L182: `function totalCollateral() external view returns (uint128)`
- L187: `function totalDebt() external view returns (uint128)`
- L191: `function liquidationsPaused() external view returns (bool)`
- L194: `function borrowsPaused() external view returns (bool)`
- L199: `function interestRateWad() external view returns (uint96)`
- L202: `function ltvOracle() external view returns (ICoolerLtvOracle)`
- L205: `function treasuryBorrower() external view returns (ICoolerTreasuryBorrower)`
- L209: `function loanToValues() external view returns (uint96 maxOriginationLtv, uint96 liquidationLtv)`
- L212: `function interestAccumulatorUpdatedAt() external view returns (uint40)`
- L216: `function interestAccumulatorRay() external view returns (uint256)`
- L221: `function authorizations( address authorizer, address authorized ) external view returns (uint96 authorizationDeadline)`
- L227: `function authorizationNonces(address authorizer) external view returns (uint256)`
- L230: `function DOMAIN_SEPARATOR() external view returns (bytes32)`
- L236: `function setAuthorization(address authorized, uint96 authorizationDeadline) external`
- L246: `function setAuthorizationWithSig( Authorization calldata authorization, Signature calldata signature ) external`
- L252: `function isSenderAuthorized(address sender, address onBehalf) external view returns (bool)`
- L270: `function addCollateral( uint128 collateralAmount, address onBehalfOf, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external`
- L292: `function withdrawCollateral( uint128 collateralAmount, address onBehalfOf, address recipient, IDLGTEv1.DelegationRequest[] calldata delegationRequests ) external returns (uint128 collateralWithdrawn)`
- L311: `function applyDelegations( IDLGTEv1.DelegationRequest[] calldata delegationRequests, address onBehalfOf ) external returns (uint256 totalDelegated, uint256 totalUndelegated, uint256 undelegatedBalance)`
- L336: `function borrow( uint128 borrowAmountInWad, address onBehalfOf, address recipient ) external returns (uint128 amountBorrowedInWad)`
- L354: `function repay( uint128 repayAmountInWad, address onBehalfOf ) external returns (uint128 amountRepaidInWad)`
- L370: `function batchLiquidate( address[] calldata accounts ) external returns ( uint128 totalCollateralClaimed, uint128 totalDebtWiped, uint128 totalLiquidationIncentive )`
- L385: `function applyUnhealthyDelegations( address account, uint256 autoRescindMaxNumDelegates ) external returns (uint256 totalUndelegated, uint256 undelegatedBalance)`
- L395: `function setLtvOracle(address newOracle) external`
- L398: `function setTreasuryBorrower(address newTreasuryBorrower) external`
- L402: `function setLiquidationsPaused(bool isPaused) external`
- L406: `function setBorrowPaused(bool isPaused) external`
- L412: `function setInterestRateWad(uint96 newInterestRateWad) external`
- L416: `function setMaxDelegateAddresses(address account, uint32 maxDelegateAddresses) external`
- L420: `function checkpointDebt() external returns (uint128 totalDebtInWad, uint256 interestAccumulatorRay)`
- L436: `function debtDeltaForMaxOriginationLtv( address account, int128 collateralDelta ) external view returns (int128 debtDeltaInWad)`
- L445: `function accountPosition( address account ) external view returns (AccountPosition memory position)`
- L454: `function computeLiquidity( address[] calldata accounts ) external view returns (LiquidationStatus[] memory status)`
- L463: `function accountDelegationsList( address account, uint256 startIndex, uint256 maxItems ) external view returns (IDLGTEv1.AccountDelegation[] memory delegations)`
- L470: `function accountState(address account) external view returns (AccountState memory)`
- L474: `function accountCollateral(address account) external view returns (uint128 collateralInWad)`
- L478: `function accountDebt(address account) external view returns (uint128 debtInWad)`
- L481: `function globalState() external view returns (uint128 totalDebt, uint256 interestAccumulatorRay)`

기존 테스트 참조 후보: src/test/periphery/CoolerComposites.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/cooler/MonoCoolerAdmin.t.sol, src/test/policies/cooler/MonoCoolerAuthorization.t.sol, src/test/policies/cooler/MonoCoolerBase.t.sol, src/test/policies/cooler/MonoCoolerBorrow.t.sol, src/test/policies/cooler/MonoCoolerChangedDebt.t.sol, src/test/policies/cooler/MonoCoolerCollateral.t.sol, src/test/policies/cooler/MonoCoolerLiquidations.t.sol, src/test/policies/cooler/MonoCoolerRepay.t.sol

## src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol

구분: source / 정의: IConvertibleDepositAuctioneer

의존 import: `src/interfaces/IERC20.sol`

- L199: `function bid( uint8 depositPeriod_, uint256 depositAmount_, uint256 minOhmOut_, bool wrapPosition_, bool wrapReceipt_ ) external returns (uint256 ohmOut, uint256 positionId, uint256 receiptTokenId, uint256 actualAmount)`
- L214: `function previewBid( uint8 depositPeriod_, uint256 depositAmount_ ) external view returns (uint256 ohmOut)`
- L224: `function getPreviousTick(uint8 depositPeriod_) external view returns (Tick memory tick)`
- L230: `function getCurrentTick(uint8 depositPeriod_) external view returns (Tick memory tick)`
- L235: `function getCurrentTickSize() external view returns (uint256 tickSize)`
- L240: `function getAuctionParameters() external view returns (AuctionParameters memory auctionParameters)`
- L249: `function isAuctionActive() external view returns (bool isActive)`
- L254: `function getDayState() external view returns (Day memory day)`
- L260: `function getTickStep() external view returns (uint24 tickStep)`
- L265: `function getAuctionTrackingPeriod() external view returns (uint8 daysTracked)`
- L270: `function getAuctionResults() external view returns (int256[] memory results)`
- L275: `function getAuctionResultsNextIndex() external view returns (uint8 index)`
- L280: `function getMinimumBid() external view returns (uint256 minimumBid)`
- L287: `function getDepositAsset() external view returns (IERC20 asset)`
- L292: `function getDepositPeriods() external view returns (uint8[] memory periods)`
- L297: `function getDepositPeriodsCount() external view returns (uint256 count)`
- L304: `function isDepositPeriodEnabled( uint8 depositPeriod_ ) external view returns (bool isEnabled, bool isPendingEnabled)`
- L315: `function enableDepositPeriod(uint8 depositPeriod_) external`
- L324: `function disableDepositPeriod(uint8 depositPeriod_) external`
- L335: `function setAuctionParameters(uint256 target_, uint256 tickSize_, uint256 minPrice_) external`
- L342: `function setTickStep(uint24 tickStep_) external`
- L348: `function setAuctionTrackingPeriod(uint8 days_) external`
- L354: `function setMinimumBid(uint256 minimumBid_) external`
- L359: `function getTickSizeBase() external view returns (uint256 baseWad)`
- L365: `function setTickSizeBase(uint256 newBase_) external`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositAuctioneer/LimitOrdersFork.t.sol, src/test/policies/ConvertibleDepositAuctioneer/bid.t.sol, src/test/policies/ConvertibleDepositAuctioneer/disableDepositPeriod.t.sol, src/test/policies/ConvertibleDepositAuctioneer/enable.t.sol, src/test/policies/ConvertibleDepositAuctioneer/enableDepositPeriod.t.sol, src/test/policies/ConvertibleDepositAuctioneer/getCurrentTick.t.sol, src/test/policies/ConvertibleDepositAuctioneer/setAuctionParameters.t.sol, src/test/policies/ConvertibleDepositAuctioneer/setAuctionTrackingPeriod.t.sol, src/test/policies/ConvertibleDepositAuctioneer/setTickSizeBase.t.sol, src/test/policies/ConvertibleDepositAuctioneer/setTickStep.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/deposits/IConvertibleDepositFacility.sol

구분: source / 정의: IConvertibleDepositFacility

의존 import: `src/interfaces/IERC20.sol`

- L80: `function createPosition( CreatePositionParams calldata params_ ) external returns (uint256 positionId, uint256 receiptTokenId, uint256 actualAmount)`
- L92: `function deposit( IERC20 asset_, uint8 periodMonths_, uint256 amount_, bool wrapReceipt_ ) external returns (uint256 receiptTokenId, uint256 actualAmount)`
- L115: `function convert( uint256[] memory positionIds_, uint256[] memory amounts_, bool wrappedReceipt_ ) external returns (uint256 receiptTokenIn, uint256 convertedTokenOut)`
- L134: `function previewConvert( address account_, uint256[] memory positionIds_, uint256[] memory amounts_ ) external view returns (uint256 receiptTokenIn, uint256 convertedTokenOut)`
- L146: `function previewClaimYield(IERC20 asset_) external view returns (uint256 assets)`
- L152: `function claimYield(IERC20 asset_) external returns (uint256 assets)`
- L159: `function claimYield(IERC20 asset_, uint256 amount_) external returns (uint256 assets)`
- L162: `function claimAllYield() external`
- L167: `function convertedToken() external view returns (address)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositFacility/convert.t.sol, src/test/policies/ConvertibleDepositFacility/previewConvert.t.sol, src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol

## src/policies/interfaces/deposits/IDepositFacility.sol

구분: source / 정의: IDepositFacility

의존 import: `src/interfaces/IERC20.sol`

- L55: `function authorizeOperator(address operator_) external`
- L60: `function deauthorizeOperator(address operator_) external`
- L66: `function isAuthorizedOperator(address operator_) external view returns (bool isAuthorized)`
- L71: `function getOperators() external view returns (address[] memory operators)`
- L80: `function handleCommit(IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_) external`
- L87: `function handleCommitCancel( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_ ) external`
- L100: `function handleCommitWithdraw( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address recipient_ ) external returns (uint256 actualAmount)`
- L111: `function handlePositionRedemption(uint256 positionId_, uint256 amount_) external`
- L117: `function handlePositionCancelRedemption(uint256 positionId_, uint256 amount_) external`
- L128: `function handleBorrow( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address recipient_ ) external returns (uint256 actualAmount)`
- L143: `function handleLoanRepay( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, uint256 maxAmount_, address payer_ ) external returns (uint256 actualAmount)`
- L157: `function handleLoanDefault( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address payer_ ) external`
- L174: `function previewReclaim( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_ ) external view returns (uint256 reclaimed)`
- L192: `function reclaim( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_ ) external returns (uint256 reclaimed)`
- L203: `function setAssetPeriodReclaimRate( IERC20 asset_, uint8 depositPeriod_, uint16 reclaimRate_ ) external`
- L214: `function getAssetPeriodReclaimRate( IERC20 asset_, uint8 depositPeriod_ ) external view returns (uint16 reclaimRate)`
- L228: `function split( uint256 positionId_, uint256 amount_, address to_, bool wrap_ ) external returns (uint256 newPositionId)`
- L242: `function getAvailableDeposits(IERC20 depositToken_) external view returns (uint256 balance)`
- L250: `function getCommittedDeposits(IERC20 depositToken_) external view returns (uint256 committed)`
- L259: `function getCommittedDeposits( IERC20 depositToken_, address operator_ ) external view returns (uint256 committed)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositFacility/setAssetPeriodReclaimRate.t.sol, src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/deposits/IDepositManager.sol

구분: source / 정의: IDepositManager

의존 import: `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`

- L234: `function borrowingWithdraw( BorrowingWithdrawParams calldata params_ ) external returns (uint256 actualAmount)`
- L247: `function borrowingRepay( BorrowingRepayParams calldata params_ ) external returns (uint256 actualAmount)`
- L257: `function borrowingDefault(BorrowingDefaultParams calldata params_) external`
- L264: `function getBorrowedAmount( IERC20 asset_, address operator_ ) external view returns (uint256 borrowed)`
- L274: `function getBorrowingCapacity( IERC20 asset_, address operator_ ) external view returns (uint256 capacity)`
- L291: `function deposit( DepositParams calldata params_ ) external returns (uint256 receiptTokenId, uint256 actualAmount)`
- L300: `function maxClaimYield( IERC20 asset_, address operator_ ) external view returns (uint256 yieldAssets)`
- L317: `function claimYield( IERC20 asset_, address recipient_, uint256 amount_ ) external returns (uint256 actualAmount)`
- L332: `function withdraw(WithdrawParams calldata params_) external returns (uint256 actualAmount)`
- L339: `function getOperatorLiabilities( IERC20 asset_, address operator_ ) external view returns (uint256 liabilities)`
- L351: `function setOperatorName(address operator_, string calldata name_) external`
- L357: `function getOperatorName(address operator_) external view returns (string memory name)`
- L371: `function addAsset( IERC20 asset_, IERC4626 vault_, uint256 depositCap_, uint256 minimumDeposit_ ) external`
- L386: `function setAssetDepositCap(IERC20 asset_, uint256 depositCap_) external`
- L396: `function setAssetMinimumDeposit(IERC20 asset_, uint256 minimumDeposit_) external`
- L408: `function addAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external returns (uint256 receiptTokenId)`
- L423: `function disableAssetPeriod(IERC20 asset_, uint8 depositPeriod_, address operator_) external`
- L434: `function enableAssetPeriod(IERC20 asset_, uint8 depositPeriod_, address operator_) external`
- L442: `function getAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external view returns (AssetPeriod memory configuration)`
- L452: `function getAssetPeriod( uint256 tokenId_ ) external view returns (AssetPeriod memory configuration)`
- L463: `function isAssetPeriod( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external view returns (AssetPeriodStatus memory status)`
- L472: `function getAssetPeriods() external view returns (AssetPeriod[] memory assetPeriods)`
- L483: `function getReceiptTokenId( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external view returns (uint256 receiptTokenId)`
- L496: `function getReceiptToken( IERC20 asset_, uint8 depositPeriod_, address operator_ ) external view returns (uint256 tokenId, address wrappedToken)`
- L505: `function getReceiptTokenManager() external view returns (IReceiptTokenManager manager)`
- L510: `function getReceiptTokenIds() external view returns (uint256[] memory tokenIds)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositAuctioneer/LimitOrdersFork.t.sol, src/test/policies/ConvertibleDepositFacility/setAssetPeriodReclaimRate.t.sol, src/test/policies/DepositManager/addAssetPeriod.t.sol, src/test/policies/DepositManager/borrowingDefault.t.sol, src/test/policies/DepositManager/borrowingRepay.t.sol, src/test/policies/DepositManager/borrowingWithdraw.t.sol, src/test/policies/DepositManager/deposit.t.sol, src/test/policies/DepositManager/rescue.t.sol, src/test/policies/DepositManager/setOperatorName.t.sol, src/test/policies/DepositManager/supportsInterface.t.sol, src/test/policies/DepositManager/withdraw.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/deposits/IDepositRedemptionVault.sol

구분: source / 정의: IDepositRedemptionVault

의존 import: `src/interfaces/IERC20.sol`

- L145: `function authorizeFacility(address facility_) external`
- L150: `function deauthorizeFacility(address facility_) external`
- L156: `function isAuthorizedFacility(address facility_) external view returns (bool isAuthorized)`
- L161: `function getAuthorizedFacilities() external view returns (address[] memory facilities)`
- L170: `function getUserRedemption( address user_, uint16 redemptionId_ ) external view returns (UserRedemption memory redemption)`
- L179: `function getUserRedemptionCount(address user_) external view returns (uint16 count)`
- L185: `function getUserRedemptions(address user_) external view returns (UserRedemption[] memory)`
- L194: `function startRedemption( IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address facility_ ) external returns (uint16 redemptionId)`
- L206: `function startRedemption( uint256 positionId_, uint256 amount_ ) external returns (uint16 redemptionId)`
- L215: `function cancelRedemption(uint16 redemptionId_, uint256 amount_) external`
- L222: `function finishRedemption(uint16 redemptionId_) external returns (uint256 actualAmount)`
- L230: `function borrowAgainstRedemption(uint16 redemptionId_) external returns (uint256 actualAmount)`
- L239: `function previewBorrowAgainstRedemption( address user_, uint16 redemptionId_ ) external view returns (uint256 principal, uint256 interest, uint48 dueDate)`
- L249: `function repayLoan(uint16 redemptionId_, uint256 amount_, uint256 maxSlippage_) external`
- L258: `function previewExtendLoan( address user_, uint16 redemptionId_, uint8 months_ ) external view returns (uint48 newDueDate, uint256 interestPayable)`
- L268: `function extendLoan(uint16 redemptionId_, uint8 months_) external`
- L274: `function claimDefaultedLoan(address user_, uint16 redemptionId_) external`
- L283: `function getRedemptionLoan( address user_, uint16 redemptionId_ ) external view returns (Loan memory loan)`
- L295: `function setMaxBorrowPercentage(IERC20 asset_, address facility_, uint16 percent_) external`
- L302: `function getMaxBorrowPercentage( IERC20 asset_, address facility_ ) external view returns (uint16 percent)`
- L312: `function setAnnualInterestRate(IERC20 asset_, address facility_, uint16 rate_) external`
- L319: `function getAnnualInterestRate( IERC20 asset_, address facility_ ) external view returns (uint16 rate)`
- L327: `function setClaimDefaultRewardPercentage(uint16 percent_) external`
- L332: `function getClaimDefaultRewardPercentage() external view returns (uint16 percent)`

기존 테스트 참조 후보: src/test/policies/DepositRedemptionVault/cancelRedemption.t.sol, src/test/policies/DepositRedemptionVault/claimDefaultedLoan.t.sol, src/test/policies/DepositRedemptionVault/deauthorizeFacility.t.sol, src/test/policies/DepositRedemptionVault/extendLoan.t.sol, src/test/policies/DepositRedemptionVault/finishRedemption.t.sol, src/test/policies/DepositRedemptionVault/repayLoan.t.sol, src/test/policies/DepositRedemptionVault/startRedemption.t.sol, src/test/policies/DepositRedemptionVault/supportsInterface.t.sol, src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/policies/interfaces/deposits/ILimitOrders.sol

구분: source / 정의: ILimitOrders

의존 import: 없음

- L136: `function yieldRecipient() external view returns (address)`
- L139: `function nextOrderId() external view returns (uint256)`
- L142: `function totalUsdsOwed() external view returns (uint256)`
- L149: `function setYieldRecipient(address newRecipient_) external`
- L162: `function addDepositPeriod(uint8 depositPeriod_, address receiptToken_) external`
- L174: `function removeDepositPeriod(uint8 depositPeriod_) external`
- L193: `function createOrder( uint8 depositPeriod_, uint256 depositBudget_, uint256 incentiveBudget_, uint256 maxPrice_, uint256 minFillSize_ ) external returns (uint256 orderId)`
- L217: `function fillOrder( uint256 orderId_, uint256 fillAmount_ ) external returns (uint256, uint256, uint256)`
- L231: `function cancelOrder(uint256 orderId_) external`
- L238: `function getAccruedYield() external view returns (uint256)`
- L244: `function getAccruedYieldShares() external view returns (uint256)`
- L249: `function sweepYield() external returns (uint256 shares)`
- L257: `function getOrder(uint256 orderId_) external view returns (LimitOrder memory)`
- L263: `function getOrdersForUser(address user_) external view returns (uint256[] memory)`
- L273: `function previewFillOrder( uint256 orderId_, uint256 fillAmount_ ) external view returns (bool canFill, string memory reason, uint256 effectivePrice, uint256 incentive)`
- L287: `function calculateIncentive( uint256 orderId_, uint256 fillAmount_ ) external view returns (uint256 incentive, uint256 incentiveRate)`
- L299: `function canFillOrder( uint256 orderId_, uint256 fillAmount_ ) external view returns (bool canFill, string memory reason, uint256 effectivePrice)`
- L309: `function getRemaining( uint256 orderId_ ) external view returns (uint256 deposit, uint256 incentive)`
- L318: `function getExecutionPrice( uint8 depositPeriod_, uint256 fillAmount_ ) external view returns (uint256)`
- L328: `function getFillableOrders(uint8 depositPeriod_) external view returns (uint256[] memory)`
- L338: `function getFillableOrders( uint8 depositPeriod_, uint256 index0, uint256 index1 ) external view returns (uint256[] memory)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrdersFork.t.sol

## src/policies/interfaces/deposits/IReceiptTokenManager.sol

구분: source / 정의: IReceiptTokenManager

의존 import: `src/interfaces/IERC20.sol`, `@openzeppelin-5.3.0/interfaces/draft-IERC6909.sol`, `src/interfaces/IERC6909Wrappable.sol`

- L37: `function createToken( IERC20 asset_, uint8 depositPeriod_, address operator_, string memory operatorName_ ) external returns (uint256 tokenId)`
- L51: `function mint(address to_, uint256 tokenId_, uint256 amount_, bool shouldWrap_) external`
- L60: `function burn(address from_, uint256 tokenId_, uint256 amount_, bool isWrapped_) external`
- L69: `function getReceiptTokenId( address owner_, IERC20 asset_, uint8 depositPeriod_, address operator_ ) external pure returns (uint256 tokenId)`
- L80: `function getTokenName(uint256 tokenId_) external view returns (string memory name)`
- L86: `function getTokenSymbol(uint256 tokenId_) external view returns (string memory symbol)`
- L92: `function getTokenDecimals(uint256 tokenId_) external view returns (uint8 decimals)`
- L98: `function getTokenOwner(uint256 tokenId_) external view returns (address owner)`
- L104: `function getTokenAsset(uint256 tokenId_) external view returns (IERC20 asset)`
- L110: `function getTokenDepositPeriod(uint256 tokenId_) external view returns (uint8 depositPeriod)`
- L116: `function getTokenOperator(uint256 tokenId_) external view returns (address operator)`

기존 테스트 참조 후보: src/test/policies/ReceiptTokenManager/burn.t.sol, src/test/policies/ReceiptTokenManager/createToken.t.sol, src/test/policies/ReceiptTokenManager/mint.t.sol, src/test/policies/ReceiptTokenManager/supportsInterface.t.sol

## src/policies/interfaces/utils/IPolicyAdmin.sol

구분: source / 정의: IPolicyAdmin

의존 import: 없음


기존 테스트 참조 후보: src/test/policies/DepositManager/addAsset.t.sol, src/test/policies/DepositManager/setAssetMinimumDeposit.t.sol, src/test/policies/Heart.t.sol, src/test/policies/V1Migrator/disable.t.sol, src/test/policies/V1Migrator/rescue.t.sol, src/test/policies/V1Migrator/setMerkleRoot.t.sol

## src/policies/pOLY.sol

구분: source / 정의: pOLY

의존 import: `modules/MINTR/MINTR.v1.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/ROLES/OlympusRoles.sol`, `src/Kernel.sol`, `policies/interfaces/IPOLY.sol`, `interfaces/IgOHM.sol`, `solmate/tokens/ERC20.sol`, `libraries/TransferHelper.sol`

- L56: `constructor( Kernel kernel_, address previous_, address previousGenesis_, address ohm_, address gohm_, address dai_, address dao_, uint256 maximumAllocated_ ) Policy(kernel_)`
- L76: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L88: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L106: `function claim(address to_, uint256 amount_) external`
- L122: `function pushWalletChange(address newAddress_) external`
- L129: `function pullWalletChange(address oldAddress_) external`
- L148: `function redeemableFor(address account_) public view returns (uint256)`
- L165: `function redeemableFor(Term memory accountTerms_) public view returns (uint256)`
- L180: `function getCirculatingSupply() public view returns (uint256)`
- L185: `function getAccountClaimed(address account_) public view returns (uint256)`
- L191: `function getAccountClaimed(Term memory accountTerms_) public view returns (uint256)`
- L196: `function validateClaim( uint256 amount_, Term memory accountTerms_ ) public view returns (uint256)`
- L218: `function migrate(address[] calldata accounts_) external onlyRole("poly_admin")`
- L231: `function migrateGenesis(address[] calldata accounts_) external onlyRole("poly_admin")`
- L245: `function setTerms( address account_, uint256 percent_, uint256 gClaimed_, uint256 max_ ) public onlyRole("poly_admin")`
- L264: `function _claim(uint256 amount_) internal returns (uint256 toSend)`

기존 테스트 참조 후보: src/test/external/ClaimTransfer.t.sol, src/test/policies/pOLY.t.sol

## src/policies/utils/PolicyAdmin.sol

구분: source / 정의: PolicyAdmin

의존 import: `src/modules/ROLES/ROLES.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `./RoleDefinitions.sol`

- L45: `function _isAdmin(address account_) internal view returns (bool)`
- L53: `function _isEmergency(address account_) internal view returns (bool)`
- L61: `function _isManager(address account_) internal view returns (bool)`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositAuctioneer/disable.t.sol, src/test/policies/ConvertibleDepositFacility/disable.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol, src/test/policies/cooler/MonoCoolerAccess.t.sol, src/test/policies/utils/PolicyAdmin/onlyEmergencyOrAdminRole.t.sol, src/test/policies/utils/PolicyEnabler/disable.t.sol

## src/policies/utils/PolicyEnabler.sol

구분: source / 정의: PolicyEnabler

의존 import: `src/periphery/interfaces/IEnabler.sol`, `./PolicyAdmin.sol`

- L25: `function _onlyEnabled() internal view`
- L35: `function _onlyDisabled() internal view`
- L56: `function enable(bytes calldata enableData_) public onlyAdminRole onlyDisabled`
- L77: `function _enable(bytes calldata enableData_) internal virtual`
- L88: `function disable(bytes calldata disableData_) public onlyEmergencyOrAdminRole onlyEnabled`
- L109: `function _disable(bytes calldata disableData_) internal virtual`
- L113: `function supportsInterface(bytes4 interfaceId) public view virtual returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/policies/utils/RoleDefinitions.sol

구분: source / 정의: 파일 수준 함수

의존 import: 없음


기존 테스트 참조 후보: 자동 탐지 없음

## src/proposals/CCIPBridgeSolana.sol

구분: proposal / 정의: SolanaCCIPBridgeProposal, that, that, that, SolanaCCIPBridgeProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `src/interfaces/IERC20.sol`, `./ProposalScript.sol`

- L20: `function id() public pure override returns (uint256)`
- L25: `function name() public pure override returns (string memory)`
- L31: `function description() public pure override returns (string memory)`
- L58: `function _deploy(Addresses addresses, address) internal override`
- L63: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L66: `function _build(Addresses addresses) internal override`
- L79: `function _run(Addresses addresses, address) internal override`
- L90: `function _validate(Addresses addresses, address) internal view override`
- L96: `constructor() ProposalScript(new SolanaCCIPBridgeProposal())`

기존 테스트 참조 후보: src/test/proposals/CCIPBridgeSolanaProposal.t.sol

## src/proposals/ContractRegistryProposal.sol

구분: proposal / 정의: ContractRegistryProposal, addresses, ContractRegistryProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `forge-std/interfaces/IERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/policies/ContractRegistryAdmin.sol`, `src/modules/RGSTY/RGSTY.v1.sol`, `./ProposalScript.sol`

- L38: `function id() public pure override returns (uint256)`
- L43: `function name() public pure override returns (string memory)`
- L48: `function description() public pure override returns (string memory)`
- L80: `function _deploy(Addresses addresses, address) internal override`
- L85: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L88: `function _build(Addresses addresses) internal override`
- L184: `function _run(Addresses addresses, address) internal override`
- L195: `function _validate(Addresses addresses, address) internal view override`
- L226: `constructor() ProposalScript(new ContractRegistryProposal())`

기존 테스트 참조 후보: src/test/proposals/ContractRegistryProposal.t.sol, src/test/proposals/CoolerV2DelegatesForHohmProposal.t.sol, src/test/proposals/CoolerV2Proposal.t.sol, src/test/proposals/LoanConsolidatorProposal.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/OIP_166.t.sol, src/test/proposals/OIP_170.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/proposals/ConvertibleDepositActivator.sol

구분: proposal / 정의: ConvertibleDepositActivator

의존 import: `@solmate-6.2.0/auth/Owned.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/policies/interfaces/IEmissionManager.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/policies/interfaces/IReserveMigrator.sol`, `src/policies/interfaces/IOperator.sol`, `src/policies/interfaces/IYieldRepo.sol`, `src/periphery/interfaces/IEnabler.sol`

- L80: `constructor( address owner_, address depositManager_, address cdFacility_, address cdAuctioneer_, address redemptionVault_, address emissionManager_, address heart_, address reserveWrapper_ ) Owned(owner_)`
- L108: `function _activateContracts() internal`
- L128: `function _configureAssets() internal`
- L146: `function _configureAuction() internal`
- L185: `function _configurePeriodicTasks() internal`
- L235: `function activate() external onlyOwner`

기존 테스트 참조 후보: src/test/proposals/ConvertibleDepositActivatorFork.t.sol

## src/proposals/ConvertibleDepositProposal.sol

구분: proposal / 정의: ConvertibleDepositProposal, ConvertibleDepositProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `src/proposals/ProposalScript.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/interfaces/IERC20.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/policies/interfaces/IHeart_v1_6.sol`, `src/policies/interfaces/IEmissionManager_v1_1.sol`, `src/policies/EmissionManager.sol`, `src/proposals/ConvertibleDepositActivator.sol`

- L70: `function id() public pure override returns (uint256)`
- L74: `function name() public pure override returns (string memory)`
- L78: `function description() public pure override returns (string memory)`
- L90: `function _getHeaderSection() private pure returns (string memory)`
- L106: `function _getContractsSection() private pure returns (string memory)`
- L126: `function _getResourcesAndPrerequisitesSection() private pure returns (string memory)`
- L142: `function _getProposalStepsSection() private pure returns (string memory)`
- L152: `function _getProposalStepsPhase1and2() private pure returns (string memory)`
- L173: `function _getProposalStepsPhase3Part1() private pure returns (string memory)`
- L189: `function _getProposalStepsPhase3Part2() private pure returns (string memory)`
- L207: `function _getConclusionSection() private pure returns (string memory)`
- L217: `function _deploy(Addresses addresses, address) internal override`
- L222: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L225: `function _build(Addresses addresses) internal override`
- L383: `function _run(Addresses addresses, address) internal override`
- L394: `function _validate(Addresses addresses, address) internal view override`
- L815: `constructor() ProposalScript(new ConvertibleDepositProposal())`

기존 테스트 참조 후보: src/test/proposals/ConvertibleDepositProposal.t.sol

## src/proposals/CoolerV2DelegatesForHohmProposal.sol

구분: proposal / 정의: CoolerV2DelegatesForHohmProposal, CoolerV2ProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `src/Kernel.sol`, `src/policies/interfaces/cooler/IMonoCooler.sol`, `./ProposalScript.sol`, `@openzeppelin-4.8.0/utils/Strings.sol`

- L27: `function id() public pure override returns (uint256)`
- L32: `function name() public pure override returns (string memory)`
- L38: `function description() public pure override returns (string memory)`
- L79: `function _deploy(Addresses addresses, address) internal override`
- L84: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L87: `function _build(Addresses addresses) internal override`
- L104: `function _run(Addresses addresses, address) internal override`
- L115: `function _validate(Addresses addresses, address) internal view override`
- L129: `constructor() ProposalScript(new CoolerV2DelegatesForHohmProposal())`

기존 테스트 참조 후보: src/test/proposals/CoolerV2DelegatesForHohmProposal.t.sol

## src/proposals/CoolerV2Proposal.sol

구분: proposal / 정의: CoolerV2Proposal, CoolerV2ProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/policies/interfaces/cooler/IMonoCooler.sol`, `src/policies/Clearinghouse.sol`, `src/policies/interfaces/cooler/ICoolerLtvOracle.sol`, `./ProposalScript.sol`, `forge-std/console2.sol`

- L28: `function id() public pure override returns (uint256)`
- L33: `function name() public pure override returns (string memory)`
- L53: `function description() public pure override returns (string memory)`
- L103: `function _deploy(Addresses addresses, address) internal override`
- L108: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L111: `function _build(Addresses addresses) internal override`
- L210: `function _run(Addresses addresses, address) internal override`
- L221: `function _validate(Addresses addresses, address) internal view override`
- L266: `constructor() ProposalScript(new CoolerV2Proposal())`

기존 테스트 참조 후보: src/test/proposals/CoolerV2DelegatesForHohmProposal.t.sol, src/test/proposals/CoolerV2Proposal.t.sol

## src/proposals/EmissionManagerProposal.sol

구분: proposal / 정의: EmissionManagerProposal, EmissionManagerProposalScript

의존 import: `src/proposals/ProposalScript.sol`, `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `forge-std/interfaces/IERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/policies/BondCallback.sol`, `src/policies/Operator.sol`, `src/policies/Clearinghouse.sol`, `src/policies/YieldRepurchaseFacility.sol`, `src/policies/EmissionManager.sol`

- L40: `function id() public pure override returns (uint256)`
- L46: `function name() public pure override returns (string memory)`
- L51: `function description() public pure override returns (string memory)`
- L82: `function _deploy(Addresses addresses, address) internal override`
- L87: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L94: `function _build(Addresses addresses) internal override`
- L141: `function _run(Addresses addresses, address) internal override`
- L152: `function _validate(Addresses addresses, address) internal view override`
- L174: `constructor() ProposalScript(new EmissionManagerProposal())`

기존 테스트 참조 후보: src/test/proposals/EmissionManagerProposal.t.sol

## src/proposals/LoanConsolidatorProposal.sol

구분: proposal / 정의: LoanConsolidatorProposal, addresses, has, LoanConsolidatorProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `forge-std/interfaces/IERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/policies/LoanConsolidator.sol`, `./ProposalScript.sol`

- L25: `function id() public pure override returns (uint256)`
- L30: `function name() public pure override returns (string memory)`
- L35: `function description() public pure override returns (string memory)`
- L71: `function _deploy(Addresses addresses, address) internal override`
- L76: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L79: `function _build(Addresses addresses) internal override`
- L104: `function _run(Addresses addresses, address) internal override`
- L115: `function _validate(Addresses addresses, address) internal view override`
- L154: `constructor() ProposalScript(new LoanConsolidatorProposal())`

기존 테스트 참조 후보: src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol, src/test/proposals/ContractRegistryProposal.t.sol, src/test/proposals/CoolerV2DelegatesForHohmProposal.t.sol, src/test/proposals/CoolerV2Proposal.t.sol, src/test/proposals/LoanConsolidatorProposal.t.sol, src/test/proposals/MigrationProposal.t.sol, src/test/proposals/OIP_166.t.sol, src/test/proposals/OIP_170.t.sol, src/test/proposals/OIP_XXX.t.sol

## src/proposals/MigrationProposal.sol

구분: proposal / 정의: MigrationProposal, MigrationProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `./ProposalScript.sol`, `src/policies/RolesAdmin.sol`, `src/proposals/MigrationProposalHelper.sol`, `src/policies/V1Migrator.sol`, `src/policies/Burner.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/interfaces/IERC20.sol`, `src/modules/ROLES/ROLES.v1.sol`

- L41: `constructor()`
- L46: `function id() public pure override returns (uint256)`
- L51: `function name() public pure override returns (string memory)`
- L56: `function description() public pure override returns (string memory)`
- L103: `function _deploy(Addresses addresses, address) internal override`
- L123: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L126: `function _build(Addresses addresses) internal override`
- L197: `function _run(Addresses addresses, address) internal override`
- L208: `function _validate(Addresses addresses, address) internal view override`
- L284: `constructor() ProposalScript(new MigrationProposal())`

기존 테스트 참조 후보: src/test/proposals/MigrationProposal.t.sol

## src/proposals/MigrationProposalHelper.sol

구분: proposal / 정의: MigrationProposalHelper

의존 import: `@solmate-6.2.0/auth/Owned.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@solmate-6.2.0/utils/SafeTransferLib.sol`, `@openzeppelin-5.3.0/token/ERC20/extensions/ERC20Burnable.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IgOHM.sol`, `src/interfaces/IStaking.sol`, `src/policies/Burner.sol`, `src/interfaces/IOlympusTokenMigrator.sol`, `src/interfaces/IOlympusTreasury.sol`

- L60: `constructor( address owner_, address admin_, address burner_, address tempOHM_, uint256 OHMv1ToMigrate_ ) Owned(owner_)`
- L78: `function _onlyOwnerOrAdmin() internal view`
- L91: `function setOHMv1ToMigrate(uint256 maxOHMv1_) external onlyOwnerOrAdmin`
- L99: `function rescue(IERC20 token_) external onlyOwnerOrAdmin`
- L109: `function getTempOHMToDeposit() public view returns (uint256)`
- L125: `function activate() external onlyOwner`
- L155: `function _depositTempOHMToTreasury() internal returns (uint256 ohmV1Minted)`
- L172: `function _migrateOHMv1ToGOHM(uint256 ohmV1Amount) internal`
- L187: `function _burnExcess() internal`
- L202: `function _unstakeAndBurn() internal`

기존 테스트 참조 후보: src/test/proposals/MigrationProposal.t.sol, src/test/proposals/MigrationProposalHelperFork.t.sol

## src/proposals/OIP_166.sol

구분: proposal / 정의: OIP_166, OIP_166ProposalScript

의존 import: `forge-std/console2.sol`, `src/proposals/ProposalScript.sol`, `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `forge-std/interfaces/IERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/external/governance/GovernorBravoDelegate.sol`

- L26: `function id() public pure override returns (uint256)`
- L31: `function name() public pure override returns (string memory)`
- L36: `function description() public pure override returns (string memory)`
- L42: `function _deploy(Addresses addresses, address) internal override`
- L47: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L54: `function _build(Addresses addresses) internal override`
- L174: `function _run(Addresses addresses, address) internal override`
- L185: `function _validate(Addresses addresses, address) internal view override`
- L265: `constructor() ProposalScript(new OIP_166())`

기존 테스트 참조 후보: src/test/proposals/OIP_166.t.sol

## src/proposals/OIP_168.sol

구분: proposal / 정의: OIP_168, OIP_168ProposalScript

의존 import: `src/proposals/ProposalScript.sol`, `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `forge-std/interfaces/IERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/policies/BondCallback.sol`, `src/policies/Operator.sol`, `src/policies/Clearinghouse.sol`, `src/policies/YieldRepurchaseFacility.sol`

- L27: `function id() public pure override returns (uint256)`
- L32: `function name() public pure override returns (string memory)`
- L37: `function description() public pure override returns (string memory)`
- L80: `function _deploy(Addresses addresses, address) internal override`
- L85: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L92: `function _build(Addresses addresses) internal override`
- L187: `function _run(Addresses addresses, address) internal override`
- L198: `function _validate(Addresses addresses, address) internal view override`
- L241: `constructor() ProposalScript(new OIP_168())`

기존 테스트 참조 후보: src/test/proposals/OIP_168.t.sol

## src/proposals/OIP_170.sol

구분: proposal / 정의: OIP_170, the, logic, OIP_170_Script

의존 import: `forge-std/console2.sol`, `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `src/Kernel.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/external/governance/GovernorBravoDelegator.sol`, `proposal-sim/script/ScriptSuite.s.sol`

- L18: `function id() public view override returns (uint256)`
- L23: `function name() public pure override returns (string memory)`
- L28: `function description() public pure override returns (string memory)`
- L71: `function _deploy(Addresses addresses, address) internal override`
- L76: `function _afterDeploy(Addresses addresses, address deployer) internal override`
- L83: `function _build(Addresses addresses) internal override`
- L97: `function _run(Addresses addresses, address) internal override`
- L108: `function _validate(Addresses addresses, address) internal override`
- L128: `constructor() ScriptSuite(ADDRESSES_PATH, new OIP_170())`
- L130: `function run() public override`

기존 테스트 참조 후보: src/test/modules/DEPOS/transferFrom.t.sol, src/test/modules/MINTR.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol, src/test/policies/DepositManager/addAssetPeriod.t.sol, src/test/policies/DepositRedemptionVault/cancelRedemption.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/Parthenon.t.sol, src/test/policies/ReceiptTokenManager/createToken.t.sol, src/test/policies/ReceiptTokenManager/mint.t.sol, src/test/policies/ReceiptTokenManager/transfer.t.sol, src/test/policies/YieldRepurchaseFacility.t.sol, src/test/policies/cooler/MonoCoolerLiquidations.t.sol, src/test/proposals/OIP_170.t.sol

## src/proposals/OIP_194A.sol

구분: proposal / 정의: OIP_194A, OIP_194AProposalScript

의존 import: `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `src/Kernel.sol`, `src/policies/interfaces/cooler/ICoolerLtvOracle.sol`, `./ProposalScript.sol`

- L38: `function id() public pure override returns (uint256)`
- L43: `function name() public pure override returns (string memory)`
- L49: `function description() public pure override returns (string memory)`
- L70: `function _deploy(Addresses addresses, address) internal override`
- L75: `function _afterDeploy(Addresses addresses, address) internal override`
- L78: `function _build(Addresses addresses) internal override`
- L116: `function _run(Addresses addresses, address) internal override`
- L128: `function _validate(Addresses addresses, address) internal view override`
- L167: `constructor() ProposalScript(new OIP_194A())`

기존 테스트 참조 후보: src/test/proposals/OIP_194A.t.sol

## src/proposals/OIP_XXX.sol

구분: proposal / 정의: OIP_XXX

의존 import: `forge-std/console2.sol`, `proposal-sim/addresses/Addresses.sol`, `proposal-sim/proposals/OlympusGovernorBravoProposal.sol`, `forge-std/interfaces/IERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/Kernel.sol`, `modules/CHREG/CHREG.v1.sol`, `modules/TRSRY/TRSRY.v1.sol`, `policies/Clearinghouse.sol`

- L34: `function id() public pure override returns (uint256)`
- L39: `function name() public pure override returns (string memory)`
- L44: `function description() public pure override returns (string memory)`
- L49: `function _deploy(Addresses addresses, address) internal override`
- L68: `function _afterDeploy(Addresses addresses, address) internal override`
- L88: `function _build(Addresses addresses) internal override`
- L126: `function _run(Addresses addresses, address) internal override`
- L137: `function _validate(Addresses addresses, address) internal override`

기존 테스트 참조 후보: src/test/proposals/OIP_XXX.t.sol

## src/proposals/ProposalScript.sol

구분: proposal / 정의: ProposalScript

의존 import: `proposal-sim/script/ScriptSuite.s.sol`, `proposal-sim/utils/Address.sol`, `@surl-1.0.0/Surl.sol`, `forge-std/console2.sol`, `proposal-sim/proposals/IProposal.sol`

- L20: `constructor(IProposal _proposal) ScriptSuite(ADDRESSES_PATH, _proposal)`
- L22: `function run() public override`
- L49: `function printProposalInputs() public`
- L113: `function executeOnTenderly() public`
- L184: `function executeOnAnvilFork() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/WithEnvironment.s.sol

구분: script / 정의: WithEnvironment

의존 import: `forge-std/Script.sol`, `forge-std/StdJson.sol`

- L14: `function _loadEnv(string memory chain_) internal`
- L22: `function _isDebugLogLevel() internal view returns (bool)`
- L33: `function _envAddress(string memory chain_, string memory key_) internal view returns (address)`
- L55: `function _envAddress(string memory key_) internal view returns (address)`
- L65: `function _envAddressNotZero( string memory chain_, string memory key_ ) internal view returns (address)`
- L84: `function _envAddressNotZero(string memory key_) internal view returns (address)`
- L93: `function _envLastAddress( string memory chain_, string memory key_ ) internal view returns (address)`
- L121: `function _envString( string memory chain_, string memory key_ ) internal view returns (string memory)`
- L142: `function _envString(string memory key_) internal view returns (string memory)`
- L146: `function _envStringNotEmpty( string memory chain_, string memory key_ ) internal view returns (string memory)`
- L160: `function _envStringNotEmpty(string memory key_) internal view returns (string memory)`
- L171: `function _envStringArray( string memory chain_, string memory key_ ) internal view returns (string[] memory)`
- L202: `function _envStringArray(string memory key_) internal view returns (string[] memory)`
- L206: `function _envStringArrayNotEmpty( string memory chain_, string memory key_ ) internal view returns (string[] memory)`
- L220: `function _envStringArrayNotEmpty(string memory key_) internal view returns (string[] memory)`
- L226: `function _envUint(string memory chain_, string memory key_) internal view returns (uint256)`
- L244: `function _envUint(string memory key_) internal view returns (uint256)`
- L248: `function _envUintNotZero( string memory chain_, string memory key_ ) internal view returns (uint256)`
- L258: `function _envUintNotZero(string memory key_) internal view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/WithLayerZeroConstants.sol

구분: script / 정의: WithLayerZeroConstants

의존 import: 없음

- L7: `function _getRemoteEndpointId(string memory chain_) internal pure returns (uint16)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/deploy/DeployUsdsMocks.sol

구분: script / 정의: DeployUsdsMocks

의존 import: `src/scripts/WithEnvironment.s.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockDaiUsds.sol`, `src/test/mocks/MockFlashloanLender.sol`, `forge-std/console2.sol`

- L13: `function deploy(string calldata chain_) public`
- L52: `function mint(string calldata chain_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/deploy/DeployV2.sol

구분: script / 정의: OlympusDeploy

의존 import: `forge-std/Script.sol`, `forge-std/StdJson.sol`, `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `libraries/TransferHelper.sol`, `interfaces/AggregatorV2V3Interface.sol`, `interfaces/IBondAggregator.sol`, `interfaces/IBondSDA.sol`, `interfaces/IBondTeller.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `src/external/OlympusAuthority.sol`, `src/external/cooler/CoolerFactory.sol`, `src/external/governance/Timelock.sol`, `src/external/governance/GovernorBravoDelegator.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/Kernel.sol`, `modules/PRICE/OlympusPrice.sol`, `modules/RANGE/OlympusRange.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/INSTR/OlympusInstructions.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/CHREG/OlympusClearinghouseRegistry.sol`, `policies/Operator.sol`, `policies/Heart.sol`, `policies/BondCallback.sol`, `policies/PriceConfig.sol`, `policies/RolesAdmin.sol`, `policies/TreasuryCustodian.sol`, `policies/Distributor/Distributor.sol`, `policies/Distributor/ZeroDistributor.sol`, `policies/Emergency.sol`, `policies/BondManager.sol`, `policies/BoostedLiquidity/BLVaultManagerLido.sol`, `policies/BoostedLiquidity/BLVaultLido.sol`, `policies/BoostedLiquidity/BLVaultManagerLusd.sol`, `policies/BoostedLiquidity/BLVaultLusd.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManagerLido.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManager.sol`, `policies/CrossChainBridge.sol`, `policies/LegacyBurner.sol`, `policies/pOLY.sol`, `src/external/ClaimTransfer.sol`, `policies/Clearinghouse.sol`, `policies/YieldRepurchaseFacility.sol`, `modules/RGSTY/OlympusContractRegistry.sol`, `policies/ContractRegistryAdmin.sol`, `policies/ReserveMigrator.sol`, `policies/EmissionManager.sol`, `modules/DLGTE/OlympusGovDelegation.sol`, `policies/cooler/CoolerLtvOracle.sol`, `policies/cooler/CoolerTreasuryBorrower.sol`, `policies/cooler/MonoCooler.sol`, `src/external/cooler/DelegateEscrowFactory.sol`, `src/periphery/CoolerComposites.sol`, `src/periphery/CoolerV2Migrator.sol`, `src/test/mocks/MockPriceFeed.sol`, `src/test/mocks/AuraMocks.sol`, `src/test/mocks/BalancerMocks.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/Faucet.sol`, `src/policies/LoanConsolidator.sol`, `libraries/TransferHelper.sol`, `libraries/SafeCast.sol`

- L222: `function _setUp(string calldata chain_, string calldata deployFilePath_) internal`
- L437: `function envAddress(string memory key_) internal view returns (address)`
- L441: `function deploy(string calldata chain_, string calldata deployFilePath_) external`
- L481: `function _deployPrice(bytes memory args) public returns (address)`
- L508: `function _deployRange(bytes memory args) public returns (address)`
- L539: `function _deployTreasury(bytes memory) public returns (address)`
- L550: `function _deployMinter(bytes memory) public returns (address)`
- L561: `function _deployRoles(bytes memory) public returns (address)`
- L572: `function _deployBoostedLiquidityRegistry(bytes memory) public returns (address)`
- L584: `function _deployOperator(bytes memory args) public returns (address)`
- L643: `function _deployBondCallback(bytes memory) public returns (address)`
- L654: `function _deployHeart(bytes memory args) public returns (address)`
- L673: `function _deployPriceConfig(bytes memory) public returns (address)`
- L684: `function _deployRolesAdmin(bytes memory) public returns (address)`
- L695: `function _deployTreasuryCustodian(bytes memory) public returns (address)`
- L706: `function _deployDistributor(bytes memory args) public returns (address)`
- L718: `function _deployZeroDistributor(bytes memory) public returns (address)`
- L730: `function _deployEmergency(bytes memory) public returns (address)`
- L741: `function _deployBondManager(bytes memory) public returns (address)`
- L756: `function _deployBLVaultLido(bytes memory) public returns (address)`
- L768: `function _deployBLVaultManagerLido(bytes memory) public returns (address)`
- L848: `function _deployBLVaultLusd(bytes memory) public returns (address)`
- L859: `function _deployBLVaultManagerLusd(bytes memory args) public returns (address)`
- L948: `function _deployCrossChainBridge(bytes memory args) public returns (address)`
- L959: `function _deployLegacyBurner(bytes memory args) public returns (address)`
- L982: `function _deployReplacementAuthority(bytes memory) public returns (address)`
- L1001: `function _deployPoly(bytes memory args) public returns (address)`
- L1031: `function _deployClaimTransfer(bytes memory) public returns (address)`
- L1058: `function _deployClearinghouse(bytes memory) public returns (address)`
- L1084: `function _deployClearinghouseRegistry(bytes calldata args) public returns (address)`
- L1096: `function _deployContractRegistry(bytes calldata) public returns (address)`
- L1111: `function _deployContractRegistryAdmin(bytes calldata) public returns (address)`
- L1126: `function _deployLoanConsolidator(bytes calldata args_) public returns (address)`
- L1144: `function _deployDelegateEscrowFactory(bytes calldata) public returns (address)`
- L1162: `function _deployGovDelegation(bytes calldata) public returns (address)`
- L1184: `function _deployCoolerV2LtvOracle(bytes calldata) public returns (address)`
- L1254: `function _deployCoolerV2TreasuryBorrower(bytes calldata) public returns (address)`
- L1274: `function _deployCoolerV2(bytes calldata) public returns (address)`
- L1317: `function _deployCoolerV2Composites(bytes calldata) public returns (address)`
- L1337: `function _deployCoolerV2Migrator(bytes calldata) public returns (address)`
- L1392: `function _deployTimelock(bytes calldata args) public returns (address)`
- L1406: `function _deployGovernorBravoDelegate(bytes calldata) public returns (address)`
- L1417: `function _deployGovernorBravoDelegator(bytes calldata args) public returns (address)`
- L1452: `function _deployYieldRepurchaseFacility(bytes calldata) public returns (address)`
- L1480: `function _deployReserveMigrator(bytes calldata) public returns (address)`
- L1506: `function _deployEmissionManager(bytes calldata) public returns (address)`
- L1544: `function verifyKernelInstallation() external`
- L1607: `function verifyAndPushAuth(address guardian_, address policy_, address emergency_) external`
- L1652: `function verifyAuth(address guardian_, address policy_, address emergency_) external`
- L1694: `function _saveDeployment(string memory chain_) internal`
- L1727: `function _readDeploymentArgString( string memory deploymentName_, string memory key_ ) internal view returns (string memory)`
- L1737: `function _readDeploymentArgBytes32( string memory deploymentName_, string memory key_ ) internal view returns (bytes32)`
- L1747: `function _readDeploymentArgAddress( string memory deploymentName_, string memory key_ ) internal view returns (address)`
- L1757: `function _readDeploymentArgUint256( string memory deploymentName_, string memory key_ ) internal view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/deploy/DeployV3.s.sol

구분: script / 정의: DeployV3

의존 import: `src/scripts/WithEnvironment.s.sol`, `@forge-std-1.9.6/StdJson.sol`, `@forge-std-1.9.6/console2.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `@forge-std-1.9.6/Vm.sol`, `src/libraries/SafeCast.sol`, `@chainlink-ccip-1.6.0/vendor/openzeppelin-solidity/v4.8.3/contracts/token/ERC20/IERC20.sol`, `src/policies/interfaces/IDistributor.sol`, `src/interfaces/AggregatorV2V3Interface.sol`, `src/interfaces/IgOHM.sol`, `src/interfaces/IERC20.sol`, `src/Kernel.sol`, `src/policies/bridge/CCIPBurnMintTokenPool.sol`, `@chainlink-ccip-1.6.0/ccip/pools/LockReleaseTokenPool.sol`, `src/periphery/bridge/CCIPCrossChainBridge.sol`, `src/policies/Heart.sol`, `src/policies/deposits/ReceiptTokenManager.sol`, `src/policies/deposits/DepositManager.sol`, `src/policies/EmissionManager.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`, `src/policies/deposits/ConvertibleDepositAuctioneer.sol`, `src/policies/deposits/LimitOrders.sol`, `src/modules/DEPOS/OlympusDepositPositionManager.sol`, `src/modules/DEPOS/PositionTokenRenderer.sol`, `src/policies/deposits/DepositRedemptionVault.sol`, `src/policies/ReserveWrapper.sol`, `src/policies/Distributor/ZeroDistributor.sol`, `src/modules/PRICE/OlympusPrice.sol`, `src/policies/PriceConfig.sol`, `src/test/mocks/MockPriceFeedOwned.sol`, `src/external/OwnedERC20.sol`, `src/policies/Burner.sol`, `src/proposals/MigrationProposalHelper.sol`, `src/policies/V1Migrator.sol`, `solmate/tokens/ERC20.sol`, `src/proposals/ConvertibleDepositActivator.sol`

- L79: `function _setUp(string calldata deployFilePath_) internal`
- L112: `function deploy(string calldata deployFilePath_) external`
- L162: `function _saveDeployment(string memory chain_) internal`
- L251: `function _getAddressNotZero(string memory key_) internal view returns (address)`
- L263: `function _readDeploymentArgString( string memory deploymentName_, string memory key_ ) internal view returns (string memory)`
- L273: `function _readDeploymentArgBytes32( string memory deploymentName_, string memory key_ ) internal view returns (bytes32)`
- L283: `function _readDeploymentArgAddress( string memory deploymentName_, string memory key_ ) internal view returns (address)`
- L293: `function _readDeploymentArgUint256( string memory deploymentName_, string memory key_ ) internal view returns (uint256)`
- L303: `function _readDeploymentArgUint8Array( string memory deploymentName_, string memory key_ ) internal view returns (uint8[] memory)`
- L321: `function _readDeploymentArgAddressArray( string memory deploymentName_, string memory key_ ) internal view returns (address[] memory)`
- L331: `function _getDeployer() internal returns (address)`
- L345: `function deployCCIPBurnMintTokenPool() public returns (address, string memory)`
- L373: `function deployCCIPLockReleaseTokenPool() public returns (address, string memory)`
- L407: `function deployCCIPCrossChainBridge() public returns (address, string memory)`
- L431: `function deployOlympusHeart() public returns (address, string memory)`
- L462: `function deployReceiptTokenManager() public returns (address, string memory)`
- L470: `function deployDepositManager() public returns (address, string memory)`
- L488: `function deployEmissionManager() public returns (address, string memory)`
- L529: `function deployConvertibleDepositFacility() public returns (address, string memory)`
- L550: `function deployConvertibleDepositAuctioneer() public returns (address, string memory)`
- L574: `function deployOlympusDepositPositionManager() public returns (address, string memory)`
- L595: `function deployPositionTokenRenderer() public returns (address, string memory)`
- L609: `function deployDepositRedemptionVault() public returns (address, string memory)`
- L627: `function deployReserveWrapper() public returns (address, string memory)`
- L647: `function deployZeroDistributor() public returns (address, string memory)`
- L663: `function deployOlympusPrice() public returns (address, string memory)`
- L713: `function deployOlympusPriceConfig() public returns (address, string memory)`
- L728: `function deploydaiEthPriceFeed() public returns (address, string memory)`
- L747: `function deployohmEthPriceFeed() public returns (address, string memory)`
- L768: `function deployConvertibleDepositActivator() public returns (address, string memory)`
- L809: `function deployConvertibleDepositAuctioneerLimitOrders() public returns (address, string memory)`
- L868: `function deployTempOHM() public returns (address, string memory)`
- L887: `function deployBurner() public returns (address, string memory)`
- L905: `function deployMigrationProposalHelper() public returns (address, string memory)`
- L940: `function deployV1Migrator() public returns (address, string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/deploy/GovernanceDeploy.sol

구분: script / 정의: GovernanceDeploy

의존 import: `forge-std/Script.sol`, `solmate/tokens/ERC20.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/Kernel.sol`, `modules/VOTES/OlympusVotes.sol`, `modules/INSTR/OlympusInstructions.sol`, `policies/Parthenon.sol`, `policies/VohmVault.sol`

- L30: `function deploy() external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/deploy/L2Deploy.s.sol

구분: script / 정의: L2Deploy

의존 import: `forge-std/console2.sol`, `../WithEnvironment.s.sol`, `../WithLayerZeroConstants.sol`, `src/Kernel.sol`, `src/external/OlympusAuthority.sol`, `src/external/OlympusERC20.sol`, `src/modules/MINTR/OlympusMinter.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/policies/CrossChainBridge.sol`, `src/policies/RolesAdmin.sol`, `src/policies/Emergency.sol`, `src/policies/TreasuryCustodian.sol`, `src/policies/Minter.sol`

- L25: `function _getLzEndpoint() internal view returns (address)`
- L29: `function _getDaoMultisig() internal view returns (address)`
- L33: `function _getEmergencyMultisig() internal view returns (address)`
- L37: `function _endsWith(string memory str, string memory suffix) internal pure returns (bool)`
- L50: `function isTestnet(string calldata chain_) internal pure returns (bool)`
- L68: `function _bytesEqual(bytes memory a_, bytes memory b_) internal pure returns (bool)`
- L84: `function grantRoles(string calldata chain_) external`
- L162: `function deploy(string calldata chain_, bool shouldDeployOhm_) external`
- L251: `function deployBridge(string calldata chain_) public`
- L269: `function installBridge(string calldata chain_) public`
- L293: `function setupBridge(string calldata localChain_, string calldata remoteChain_) public`
- L322: `function grantBridgeAdminRole(address rolesAdmin_, address to_) public`
- L330: `function handoffToMultisig(string calldata chain_) public`
- L363: `function verifyBerachain(string calldata chain_) public`
- L455: `function verifyMainnet(string calldata chain_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/deploy/LegacyBurnerDeps.s.sol

구분: script / 정의: LegacyBurnerDepsDeploy

의존 import: `forge-std/Script.sol`, `src/test/mocks/MockLegacyInverseBondDepo.sol`

- L13: `function deploy() external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/Bridge.s.sol

구분: script / 정의: BridgeScript

의존 import: `src/scripts/WithEnvironment.s.sol`, `forge-std/console2.sol`, `src/scripts/WithLayerZeroConstants.sol`, `src/policies/CrossChainBridge.sol`, `src/external/OlympusERC20.sol`

- L12: `function bridge( string calldata fromChain_, string calldata toChain_, address to_, uint256 amount_ ) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/BridgeCCIP.s.sol

구분: script / 정의: BridgeCCIPScript

의존 import: `src/scripts/WithEnvironment.s.sol`, `forge-std/console2.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `@base58-solidity-1.0.3/Base58.sol`, `src/periphery/interfaces/ICCIPCrossChainBridge.sol`, `src/external/OlympusERC20.sol`

- L14: `function _getSVMAddress(string memory to_) internal pure returns (bytes32)`
- L24: `function bridgeToSVM(string calldata toChain_, string calldata to_, uint256 amount_) external`
- L70: `function bridgeToEVM(string calldata toChain_, address to_, uint256 amount_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/CalculateCoolerLtvUpdate.s.sol

구분: script / 정의: UpdateCoolerLtv

의존 import: `../WithEnvironment.s.sol`, `../../policies/interfaces/cooler/ICoolerLtvOracle.sol`, `forge-std/console2.sol`

- L37: `function updateOltv(uint96 targetOltv) public`
- L163: `function updateOltvFromEnv() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/ChangeKernelExecutor.s.sol

구분: script / 정의: ChangeKernelExecutorScript

의존 import: `src/scripts/WithEnvironment.s.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L12: `function run() external`
- L16: `function changeExecutorToDaoMs(string memory chain_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/ClaimTransfer.s.sol

구분: script / 정의: ClaimTransferScript

의존 import: `forge-std/Script.sol`, `forge-std/Test.sol`, `forge-std/console2.sol`, `forge-std/StdJson.sol`, `../../external/ClaimTransfer.sol`, `../../policies/pOLY.sol`, `../../external/OlympusERC20.sol`

- L20: `function _loadEnv() internal`
- L28: `function splitClaim(address user_, address recipient_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/ConvertibleDepositBid.s.sol

구분: script / 정의: ConvertibleDepositBid

의존 import: `src/scripts/WithEnvironment.s.sol`, `@forge-std-1.9.6/console2.sol`, `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`

- L54: `function _validateCaller() internal view`
- L62: `function _setUp(string memory chain_) internal`
- L88: `function bid(string memory chain_, uint8 depositPeriod_, uint256 bidAmount_) external`
- L117: `function convert(string memory chain_, uint8 depositPeriod_) external`
- L163: `function _previewBid(uint8 depositPeriod_, uint256 bidAmount_) internal view returns (uint256)`
- L168: `function _mintUSDS(uint256 amount_) internal`
- L182: `function _approveUSDS(uint256 amount_) internal`
- L192: `function _submitBid(uint8 depositPeriod_, uint256 bidAmount_, uint256 minOhmOut_) internal`
- L216: `function _verifyBidResults() internal view`
- L234: `function _getConvertiblePositions( address user_, uint8 depositPeriod_ ) internal view returns (uint256[] memory positionIds, uint256[] memory amounts)`
- L297: `function _previewConversion( address user_, uint256[] memory positionIds_, uint256[] memory amounts_ ) internal view returns (uint256 receiptTokenIn, uint256 convertedTokenOut)`
- L306: `function _approveReceiptTokens(uint256 receiptTokenId_, uint256 amount_) internal`
- L318: `function _performConversion(uint256[] memory positionIds_, uint256[] memory amounts_) internal`
- L336: `function _verifyConversionResults( uint256 expectedReceiptIn_, uint256 expectedOhmOut_ ) internal view`
- L363: `function startRedemption( string memory chain_, uint8 depositPeriod_, uint256 amount_ ) external returns (uint16 redemptionId)`
- L408: `function borrowAgainstRedemption( string memory chain_, uint16 redemptionId_ ) external returns (uint256 borrowedAmount)`
- L448: `function reclaim( string memory chain_, uint8 depositPeriod_, uint256 amount_ ) external returns (uint256 reclaimedAmount)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/Kernel.s.sol

구분: script / 정의: KernelScript

의존 import: `src/scripts/WithEnvironment.s.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L9: `function activatePolicy(string calldata chain_, address policy_) external`
- L19: `function deactivatePolicy(string calldata chain_, address policy_) external`
- L32: `function installModule(string calldata chain_, address module_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/LoanConsolidator.s.sol

구분: script / 정의: LoanConsolidatorScript

의존 import: `forge-std/Test.sol`, `forge-std/Script.sol`, `forge-std/StdJson.sol`, `forge-std/console2.sol`, `../../policies/LoanConsolidator.sol`, `../../external/cooler/Cooler.sol`, `solmate/tokens/ERC20.sol`

- L21: `function _loadEnv() internal`
- L30: `function consolidate( address owner_, address clearinghouseFrom_, address clearinghouseTo_, address coolerFrom_, address coolerTo_, uint256[] memory loanIds_ ) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/MaxMigratableOHM.s.sol

구분: script / 정의: MaxMigratableOHMScript

의존 import: `@forge-std-1.9.6/Test.sol`, `@forge-std-1.9.6/console2.sol`, `src/interfaces/IOlympusTokenMigrator.sol`, `src/interfaces/IERC20.sol`, `@solmate-6.2.0/tokens/ERC20.sol`

- L28: `function test_calculateMaxMigratableOHM() external`
- L126: `function _tryMigration(uint256 amount) internal returns (bool success)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/Minter.s.sol

구분: script / 정의: MinterScript

의존 import: `src/scripts/WithEnvironment.s.sol`, `forge-std/console2.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/policies/Minter.sol`

- L11: `function addCategory(string calldata category_) external`
- L26: `function removeCategory(string calldata category_) external`
- L41: `function mint(string calldata category_, address to_, uint256 amount_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/OlyBatch.sol

구분: script / 정의: OlyBatch

의존 import: `./lib/BatchScript.sol`, `forge-std/StdJson.sol`, `forge-std/console2.sol`, `@surl-1.0.0/Surl.sol`, `forge-std/Vm.sol`

- L85: `function envAddress(string memory version, string memory key) internal view returns (address)`
- L89: `function loadEnv() internal virtual`
- L91: `function executeBatch(bool send_) internal override`
- L109: `function _sendAnvilBatch() private`
- L137: `function _sendTenderlyBatch() private`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/ReplaceStaking.s.sol

구분: script / 정의: ReplaceStaking

의존 import: `forge-std/Script.sol`, `src/scripts/WithEnvironment.s.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/Kernel.sol`, `modules/CHREG/CHREG.v1.sol`, `modules/DLGTE/OlympusGovDelegation.sol`, `src/external/cooler/DelegateEscrowFactory.sol`, `policies/cooler/CoolerLtvOracle.sol`, `policies/cooler/MonoCooler.sol`, `policies/Clearinghouse.sol`, `policies/Distributor/ZeroDistributor.sol`, `policies/EmissionManager.sol`, `policies/Minter.sol`, `src/external/OlympusERC20.sol`, `solmate/tokens/ERC20.sol`, `interfaces/IStaking.sol`, `interfaces/IgOHM.sol`, `src/periphery/interfaces/IEnabler.sol`

- L91: `function run() external`
- L134: `function _loadAddresses() internal`
- L169: `function _queryChainParameters() internal`
- L179: `function _verifyLegacyContractsPreDeployment() internal view`
- L187: `function _deactivateOldPolicies() internal`
- L197: `function _deactivatePolicyIfActive(address policy_, string memory name_) internal`
- L208: `function _upgradeDLGTE() internal`
- L225: `function _deployNewPolicies() internal`
- L244: `function _deployLtvOracle() internal`
- L262: `function _deployMonoCooler() internal`
- L278: `function _deployClearinghouse() internal`
- L293: `function _deployZeroDistributor() internal`
- L303: `function _deployEmissionManager() internal`
- L322: `function _activateNewPolicies() internal`
- L340: `function _enableCoolerTreasuryBorrower() internal`
- L353: `function _testStaking() internal`
- L399: `function _updateEnvJson() internal`
- L414: `function _verifyDeployment() internal view`
- L425: `function _verifyLegacyContracts() internal view`
- L435: `function _verifyKernelStatus() internal view`
- L449: `function _verifyLtvValues() internal view`
- L458: `function _reportEnabledStatus() internal view`
- L478: `function _writeToEnv(string memory key_, address value_) internal`
- L488: `function _printSummary() internal view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/Roles.s.sol

구분: script / 정의: RolesScript

의존 import: `src/scripts/WithEnvironment.s.sol`, `forge-std/console2.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/policies/RolesAdmin.sol`, `src/modules/ROLES/ROLES.v1.sol`

- L12: `function hasRole(string calldata role_, address to_) external returns (bool)`
- L28: `function grantRole(string calldata role_, address to_) external`
- L44: `function revokeRole(string calldata role_, address to_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/SetCoolerTreasuryBorrower.s.sol

구분: script / 정의: SetCoolerTreasuryBorrower

의존 import: `src/scripts/WithEnvironment.s.sol`, `forge-std/console2.sol`, `src/policies/interfaces/cooler/IMonoCooler.sol`

- L10: `function run(string calldata chain) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/StakeOhm.s.sol

구분: script / 정의: IStaking, StakeOhmScript

의존 import: `../WithEnvironment.s.sol`, `solmate/tokens/ERC20.sol`, `forge-std/console2.sol`

- L9: `function stake( address _to, uint256 _amount, bool _rebasing, bool _claim ) external returns (uint256)`
- L19: `function stakeOhm(string calldata chain_, address to_, uint256 amount_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/VerifyLegacyStaking.s.sol

구분: script / 정의: VerifyLegacyStaking

의존 import: `forge-std/Script.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/interfaces/IsOHM.sol`, `src/interfaces/IgOHM.sol`, `src/interfaces/IStaking.sol`

- L31: `function run() external`
- L40: `function _loadEnv() internal`
- L61: `function _envAddress(string memory key_) internal view returns (address)`
- L66: `function _printHeader() internal view`
- L70: `function _verifyContracts() internal view`
- L133: `function _printSummary() internal view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/CCIPBridge.sol

구분: script / 정의: CCIPBridgeBatch

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/scripts/ops/lib/ArrayUtils.sol`, `@forge-std-1.9.6/console2.sol`, `src/periphery/interfaces/ICCIPCrossChainBridge.sol`, `src/periphery/interfaces/IEnabler.sol`, `solmate/auth/Owned.sol`

- L23: `function enable(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L38: `function disable(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L56: `function _setTrustedRemoteEVM(string memory remoteChain_, bool shouldReset_) internal`
- L145: `function setTrustedRemoteEVM( bool useDaoMS_, string calldata remoteChain_ ) external setUpWithChainId(useDaoMS_)`
- L158: `function _setTrustedRemoteSVM(string memory remoteChain_, bool shouldReset_) internal`
- L229: `function setTrustedRemoteSVM( bool useDaoMS_, string calldata remoteChain_ ) external setUpWithChainId(useDaoMS_)`
- L242: `function _setAllTrustedRemotes(string memory chain) internal`
- L274: `function setAllTrustedRemotes(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L282: `function _setGasLimitEVM(string memory remoteChain_, uint32 gasLimit_) internal`
- L328: `function setGasLimitEVM( bool useDaoMS_, string calldata remoteChain_, uint32 gasLimit_ ) external setUpWithChainId(useDaoMS_)`
- L342: `function transferOwnership(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/CCIPTokenPool.sol

구분: script / 정의: CCIPTokenPoolBatch, in

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `@forge-std-1.9.6/console2.sol`, `@base58-solidity-1.0.3/Base58.sol`, `src/Kernel.sol`, `@chainlink-ccip-1.6.0/ccip/interfaces/ITokenAdminRegistry.sol`, `@chainlink-ccip-1.6.0/ccip/pools/TokenPool.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/RateLimiter.sol`, `@chainlink-ccip-1.6.0/ccip/pools/LockReleaseTokenPool.sol`, `@chainlink-ccip-1.6.0/shared/access/Ownable2Step.sol`, `@chainlink-ccip-1.6.0/ccip/tokenAdminRegistry/TokenAdminRegistry.sol`, `src/interfaces/IERC20.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/scripts/ops/lib/ArrayUtils.sol`

- L27: `function _isChainCanonical(string memory chain_) internal pure returns (bool)`
- L33: `function _getTokenPoolAddressNotZero(string memory chain_) internal view returns (address)`
- L41: `function _getTokenPoolAddress(string memory chain_) internal view returns (address)`
- L49: `function _getTokenAdminRegistryConfig() internal view returns (TokenAdminRegistry.TokenConfig memory)`
- L62: `function _getRateLimiterConfigDefault() internal pure returns (RateLimiter.Config memory)`
- L68: `function _getRateLimiterConfigEmergencyShutdown() internal pure returns (RateLimiter.Config memory)`
- L85: `function install(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L141: `function acceptAdminRole(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L166: `function setPool(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L192: `function transferTokenPoolAdminRoleToDaoMS() external setUpWithChainId(false)`
- L219: `function transferTokenPoolOwnershipToDaoMS() external setUpWithChainId(false)`
- L245: `function acceptTokenPoolOwnership() external setUpWithChainId(false)`
- L264: `function _configureRemoteChainEVM(string memory remoteChain_, bool shouldReset_) internal`
- L365: `function configureRemoteChainEVM( bool useDaoMS_, string calldata remoteChain_ ) external setUpWithChainId(useDaoMS_)`
- L378: `function _configureRemoteChainSVM(string memory remoteChain_, bool shouldReset_) internal`
- L482: `function configureRemoteChainSVM( bool useDaoMS_, string calldata remoteChain_ ) external setUpWithChainId(useDaoMS_)`
- L495: `function _configureRemoteChains(string memory chain_) internal`
- L527: `function configureAllRemoteChains(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L537: `function _emergencyShutdown(uint64 remoteChainSelector_) internal`
- L560: `function emergencyShutdown( bool useDaoMS_, string calldata remoteChain_ ) external setUpWithChainId(useDaoMS_)`
- L578: `function emergencyShutdownAll(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L593: `function _withdrawLiquidity(uint256 liquidity_) internal`
- L619: `function withdrawAllLiquidity(bool useDaoMS_) external setUpWithChainId(useDaoMS_)`
- L633: `function withdrawLiquidity( bool useDaoMS_, uint256 amount_ ) external setUpWithChainId(useDaoMS_)`

기존 테스트 참조 후보: src/test/libraries/TimestampLinkedList.t.sol, src/test/periphery/CoolerV2Migrator.t.sol, src/test/policies/BondCallback.t.sol, src/test/policies/ConvertibleDepositFacility/handleBorrow.t.sol, src/test/policies/ConvertibleDepositFacility/handleLoanDefault.t.sol, src/test/policies/ConvertibleDepositFacility/handleLoanRepay.t.sol, src/test/policies/DepositManager/addAssetPeriod.t.sol, src/test/policies/DepositManager/borrowingRepay.t.sol, src/test/policies/DepositManager/borrowingWithdraw.t.sol, src/test/policies/DepositRedemptionVault/authorizeFacility.t.sol, src/test/policies/DepositRedemptionVault/deauthorizeFacility.t.sol, src/test/policies/EmissionManager.t.sol, src/test/policies/ReceiptTokenManager/mint.t.sol, src/test/proposals/MigrationProposal.t.sol

## src/scripts/ops/batches/ContractRegistryInstall.sol

구분: script / 정의: ContractRegistryInstall

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`

- L18: `function loadEnv() internal override`
- L27: `function script1_install(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/ConvertibleDepositInstall.sol

구분: script / 정의: ConvertibleDepositInstall

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `src/Kernel.sol`, `src/policies/interfaces/IEmissionManager.sol`, `src/policies/EmissionManager.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/RolesAdmin.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/interfaces/IERC20.sol`, `src/proposals/ConvertibleDepositActivator.sol`, `src/libraries/SafeCast.sol`, `@forge-std-1.9.6/console2.sol`

- L33: `function install( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L154: `function replaceEmissionManager( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L196: `function deactivateOldPolicies( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L244: `function grantHeartRole( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L271: `function configureDepositManager( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L293: `function configureConvertibleDepositFacility( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L334: `function configureUSDS( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L371: `function configureUSDSDepositPeriod( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L427: `function grantConvertibleDepositRoles( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L474: `function configureConvertibleDepositAuctioneer( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L519: `function configureEmissionManagerRoles( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L556: `function configureEmissionManager( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L611: `function disableConvertibleDepositAuctioneer( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L638: `function enableDepositRedemptionVault( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L689: `function configureDepositRedemptionVaultAsset( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L743: `function enableReserveWrapper( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L764: `function runActivator( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L805: `function configureDepositParameters( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L882: `function _configureBorrowingParameters( address depositRedemptionVault, address convertibleDepositFacility, address usds, uint256 annualInterestRateDesired, uint256 maxBorrowPercentageDesired ) internal`
- L933: `function _configureReclaimRates( address convertibleDepositFacility, address usds, uint256[] memory reclaimRatePeriods, uint256[] memory reclaimRates ) internal`
- L972: `function _configureEmissionsParameters( address emissionManager, uint256 minPriceScalarDesired, uint256 baseEmissionsRateDesired ) internal`
- L1023: `function _configureDepositPeriods( address convertibleDepositAuctioneer, address convertibleDepositFacility, address usds, uint256[] memory enabledPeriods ) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/CoolerV2.sol

구분: script / 정의: CoolerV2

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`, `src/policies/interfaces/cooler/IMonoCooler.sol`

- L27: `function loadEnv() internal override`
- L44: `function run(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: src/test/proposals/CoolerV2Proposal.t.sol

## src/scripts/ops/batches/CoolerV2Periphery.sol

구분: script / 정의: CoolerV2Periphery

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/periphery/interfaces/IEnabler.sol`

- L20: `function loadEnv() internal override`
- L29: `function run(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/CoolerV2Tweaks.sol

구분: script / 정의: CoolerV2Tweaks

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`, `src/policies/Clearinghouse.sol`, `src/policies/LoanConsolidator.sol`, `src/periphery/CoolerV2Migrator.sol`

- L27: `function loadEnv() internal override`
- L37: `function run(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/EmissionManagerCallbackAuthStatus.sol

구분: script / 정의: EmissionManagerCallbackAuthStatus

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `@forge-std-1.9.6/console2.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `src/interfaces/IBondAuctioneer.sol`

- L17: `function setCallbackAuthStatus( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/HeartPeriodicTasksConfig.sol

구분: script / 정의: HeartPeriodicTasksConfig

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/policies/interfaces/IReserveMigrator.sol`, `src/policies/interfaces/IOperator.sol`, `src/policies/interfaces/IYieldRepo.sol`, `src/periphery/interfaces/IEnabler.sol`, `@forge-std-1.9.6/console2.sol`

- L22: `function configurePeriodicTasks( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/L2TreasuryEmergencyInstall.sol

구분: script / 정의: L2TreasuryEmergencyInstall

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`, `policies/RolesAdmin.sol`

- L22: `function loadEnv() internal override`
- L33: `function install(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/LoanConsolidatorInstall.sol

구분: script / 정의: LoanConsolidatorInstall

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`

- L17: `function loadEnv() internal override`
- L25: `function script1_install(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/MigrationProposalSetup.sol

구분: script / 정의: MigrationProposalSetup

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `@forge-std-1.9.6/console2.sol`, `src/external/OwnedERC20.sol`, `src/proposals/MigrationProposalHelper.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IOlympusTreasury.sol`, `src/Kernel.sol`

- L26: `function install( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath_, signature_)`
- L73: `function _validateInstallPostBatch() external view`
- L98: `function queueEnable( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath_, signature_)`
- L165: `function _validateQueueEnablePostBatch() external view`
- L196: `function toggleEnable( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath_, signature_)`
- L253: `function _validateToggleEnablePostBatch() external view`
- L279: `function disable( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath_, signature_)`
- L336: `function _validateDisablePostBatch() external view`
- L365: `function mintTempOHM( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath_, signature_)`
- L424: `function _validateMintTempOHMPostBatch() external view`
- L451: `function setOHMv1ToMigrate( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath_, signature_)`
- L493: `function _validateSetOHMv1ToMigratePostBatch() external view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/MockPriceFeedConfig.sol

구분: script / 정의: MockPriceFeedConfig

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `src/test/mocks/MockPriceFeedOwned.sol`, `solmate/auth/Owned.sol`, `@forge-std-1.9.6/console2.sol`

- L18: `function configurePriceFeed( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`
- L70: `function transferOwnership( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/OCGPermissions.sol

구분: script / 정의: OCGPermissions

의존 import: `forge-std/console2.sol`, `src/scripts/ops/OlyBatch.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `src/external/governance/Timelock.sol`

- L17: `function loadEnv() internal override`
- L25: `function script(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/PeripheryEnable.sol

구분: script / 정의: PeripheryEnable

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `@forge-std-1.9.6/console2.sol`, `src/periphery/interfaces/IEnabler.sol`

- L13: `function enable( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath, signature_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/PullRolesAdmin.sol

구분: script / 정의: PullRolesAdmin

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`, `src/policies/RolesAdmin.sol`

- L19: `function loadEnv() internal override`
- L26: `function pullAdmin(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/TrustBerachainBridge.sol

구분: script / 정의: TrustBerachainBridge

의존 import: `forge-std/console2.sol`, `forge-std/StdJson.sol`, `src/scripts/ops/OlyBatch.sol`, `src/scripts/WithLayerZeroConstants.sol`, `src/Kernel.sol`, `src/policies/CrossChainBridge.sol`

- L22: `function _envAddressWithChain( string memory chain_, string memory key_ ) internal view returns (address)`
- L29: `function loadEnv() internal override`
- L38: `function setupBridge(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/USDSMigration.sol

구분: script / 정의: USDSMigration

의존 import: `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`, `src/policies/Operator.sol`, `src/policies/Clearinghouse.sol`, `src/policies/BondCallback.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/policies/YieldRepurchaseFacility.sol`, `src/policies/interfaces/IHeart_v1_6.sol`

- L73: `function loadEnv() internal override`
- L92: `function run(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/V1MigratorConfig.sol

구분: script / 정의: V1MigratorConfig

의존 import: `src/scripts/ops/lib/BatchScriptV2.sol`, `@forge-std-1.9.6/console2.sol`, `src/policies/interfaces/IV1Migrator.sol`

- L20: `function setMerkleRoot( bool useDaoMS_, bool signOnly_, string calldata argsFile_, string calldata ledgerDerivationPath_, bytes calldata signature_ ) external setUp(useDaoMS_, signOnly_, argsFile_, ledgerDerivationPath_, signature_)`
- L58: `function _validateSetMerkleRootPostBatch() external view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/batches/YieldRepoInstall.sol

구분: script / 정의: YieldRepoInstall

의존 import: `src/scripts/ops/OlyBatch.sol`, `src/Kernel.sol`, `src/policies/RolesAdmin.sol`, `src/policies/interfaces/IHeart_v1_6.sol`, `policies/YieldRepurchaseFacility.sol`

- L22: `function loadEnv() internal override`
- L32: `function script1_install(bool send_) external isDaoBatch(send_)`
- L96: `function script2_initialize(bool send_) external isDaoBatch(send_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/lib/ArrayUtils.sol

구분: script / 정의: ArrayUtils

의존 import: 없음

- L6: `function contains(string[] memory array, string memory value) internal pure returns (bool)`
- L17: `function contains(address[] memory array, address value) internal pure returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/lib/BatchScript.sol

구분: script / 정의: BatchScript

의존 import: `forge-std/Script.sol`, `@surl-1.0.0/Surl.sol`

- L106: `function addToBatch( address to_, uint256 value_, bytes memory data_ ) internal returns (bytes memory)`
- L126: `function addToBatch(address to_, bytes memory data_) internal returns (bytes memory)`
- L145: `function executeBatch(bool send_) internal virtual`
- L158: `function _initialize() private`
- L194: `function _createBatch(address safe_) private returns (Batch memory batch)`
- L217: `function _signBatch(address safe_, Batch memory batch_) private returns (Batch memory)`
- L246: `function _sendBatch(address safe_, Batch memory batch_) private`
- L280: `function _getTransactionHash( address safe_, Batch memory batch_ ) private view returns (bytes32)`
- L308: `function _getTypedData(address safe_, Batch memory batch_) private returns (string memory)`
- L388: `function _stripSlashQuotes(string memory str_) private returns (string memory)`
- L413: `function _getNonce(address safe_) internal returns (uint256)`
- L424: `function _getSafeAPIEndpoint(address safe_) private view returns (string memory)`
- L428: `function _getHeaders() private pure returns (string[] memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/lib/BatchScriptV2.sol

구분: script / 정의: BatchScriptV2

의존 import: `@forge-std-1.9.6/console2.sol`, `@forge-std-1.9.6/Vm.sol`, `@forge-std-1.9.6/StdJson.sol`, `@surl-1.0.0/Surl.sol`, `src/scripts/WithEnvironment.s.sol`, `src/scripts/ops/lib/ChainUtils.sol`, `@safe-utils-0.0.17/Safe.sol`, `safe-smart-account/common/Enum.sol`, `src/policies/Heart.sol`, `src/modules/PRICE/PRICE.v1.sol`, `src/Kernel.sol`

- L76: `function _setUp(string memory chain_, bool useDaoMS_, bool signOnly_, string memory argsFilePath_, string memory ledgerDerivationPath_, bytes memory signature_) internal`
- L121: `function _hasSignature() internal view returns (bool)`
- L127: `function _setPostBatchValidateSelector(bytes4 selector_) internal`
- L131: `function _setUpBatchScript(bool signOnly_, address owner_, string memory ledgerDerivationPath_, bytes memory signature_) internal`
- L178: `function addToBatch(address target_, bytes memory data_) public`
- L183: `function _runBatch() internal`
- L206: `function _getNonce() internal view returns (uint256 nonce)`
- L222: `function _logSafeTxDetails(address to, bytes memory data, uint256 nonce) internal view`
- L231: `function _proposeMultisigBatchTransactions() internal returns (bytes32 txHash)`
- L279: `function _sendMultisigBatch() internal`
- L340: `function _sendEOABatch() internal`
- L371: `function _sendAnvilBatch() private`
- L413: `function _sendTenderlyBatch() private`
- L488: `function proposeBatch() public`
- L513: `function _loadArgs(string memory argsFilePath_) internal`
- L521: `function _validateArgsFileEmpty(string memory argsFilePath_) internal pure`
- L530: `function _readBatchArgString( string memory functionName_, string memory key_ ) internal view returns (string memory)`
- L546: `function _readBatchArgBytes32( string memory functionName_, string memory key_ ) internal view returns (bytes32)`
- L562: `function _readBatchArgAddress( string memory functionName_, string memory key_ ) internal view returns (address)`
- L578: `function _readBatchArgUint256( string memory functionName_, string memory key_ ) internal view returns (uint256)`
- L590: `function _readBatchArgUint256Array( string memory functionName_, string memory key_ ) internal view returns (uint256[] memory)`
- L604: `function _validateHeartBeat() internal`
- L644: `function _getPriceModule(OlympusHeart heartContract_) internal view returns (PRICEv1)`
- L658: `function _executeHeartBeats(OlympusHeart heartContract_, uint48 lastBeat_, uint48 frequency_) internal returns (bool timeWarped_)`
- L685: `function _runPostBatchValidation() internal`
- L708: `function _validateWithSnapshot() internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/scripts/ops/lib/ChainUtils.sol

구분: script / 정의: ChainUtils

의존 import: `./ArrayUtils.sol`

- L34: `function _getTestnetChains() internal pure returns (string[] memory)`
- L46: `function _getProductionChains() internal pure returns (string[] memory)`
- L59: `function _getChains(string memory chain_) internal pure returns (string[] memory)`
- L71: `function _isCanonicalChain(string memory chain_) internal pure returns (bool)`
- L77: `function _isProductionChain(string memory chain_) internal pure returns (bool)`
- L82: `function _isTestnetChain(string memory chain_) internal pure returns (bool)`
- L87: `function _isSVMChain(string memory chain_) internal pure returns (bool)`
- L93: `function _getChainName(uint256 chainId_) internal pure returns (string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/Kernel.t.sol

구분: test / 정의: KernelTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `./mocks/KernelTestMocks.sol`, `src/Kernel.sol`

- L24: `function setUp() public`
- L41: `function _initModuleAndPolicy() internal`
- L50: `function testCorrectness_InitializeKernel() public`
- L65: `function testCorrectness_EnsureContract() public`
- L78: `function testCorrectness_EnsureValidKeycode() public`
- L90: `function testCorrectness_InitializeModule() public`
- L96: `function testCorrectness_InstallModule() public`
- L126: `function testCorrectness_ActivatePolicy() public`
- L152: `function testRevert_ActivatePolicyTwice() public`
- L164: `function testCorrectness_PolicyPermissions() public`
- L172: `function testCorrectness_CallPublicPolicyFunction() public`
- L181: `function testCorrectness_DeactivatePolicy() public`
- L206: `function testCorrectness_UpgradeModule_sameMajor() public`
- L243: `function testRevert_UpgradeModule_newMajor_withoutUpgradingDependentPolicies() public`
- L267: `function testCorrectness_UpgradeModule_newMajor() public`
- L297: `function testCorrectness_ChangeExecutor() public`
- L314: `function testCorrectness_MigrateKernel() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/MockCustomPeriodicTask.sol

구분: test / 정의: MockCustomPeriodicTask

의존 import: 없음

- L10: `function customExecute() external`
- L16: `function setRevert(bool revert_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/MockPeriodicTask.sol

구분: test / 정의: MockPeriodicTask

의존 import: `src/interfaces/IPeriodicTask.sol`

- L12: `function execute() external override`
- L18: `function supportsInterface(bytes4 interfaceId) external pure override returns (bool)`
- L22: `function setRevert(bool revert_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/MockPeriodicTaskManager.sol

구분: test / 정의: MockPeriodicTaskManager

의존 import: `src/bases/BasePeriodicTaskManager.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`

- L10: `constructor(Kernel kernel_) Policy(kernel_)`
- L12: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L19: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L26: `function executeAllTasks() external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/PeriodicTaskManagerTest.sol

구분: test / 정의: PeriodicTaskManagerTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/Kernel.sol`, `src/test/bases/PeriodicTaskManager/MockPeriodicTaskManager.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/RolesAdmin.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/test/bases/PeriodicTaskManager/MockPeriodicTask.sol`, `src/test/bases/PeriodicTaskManager/MockCustomPeriodicTask.sol`, `src/libraries/AddressStorageArray.sol`

- L31: `function setUp() public`
- L80: `function _expectRevertNotAdmin() internal`
- L87: `function _expectRevertZeroAddress() internal`
- L93: `function _expectRevertIndexOutOfBounds(uint256 index_, uint256 length_) internal`
- L103: `function _expectRevertTaskAlreadyExists(address task_) internal`
- L112: `function _expectRevertTaskNotFound(address task_) internal`
- L121: `function _expectRevertNotPeriodicTask(address task_) internal`
- L130: `function _assertPeriodicTasks( address[] memory tasks_, bytes4[] memory customSelectors_ ) internal view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/addPeriodicTask.t.sol

구분: test / 정의: PeriodicTaskManagerAddPeriodicTaskTest

의존 import: `src/test/bases/PeriodicTaskManager/PeriodicTaskManagerTest.sol`

- L11: `function test_givenCallerNotAdmin_reverts() public`
- L21: `function test_givenTaskAddressIsZero_reverts() public`
- L31: `function test_givenTaskIsAlreadyAdded_reverts() public givenPeriodicTaskIsAdded(address(periodicTaskA))`
- L44: `function test_givenNotContract_reverts() public`
- L54: `function test_givenNotPeriodicTask_reverts() public`
- L66: `function test_givenNoTasks() public`
- L82: `function test_givenTasks() public givenPeriodicTaskIsAdded(address(periodicTaskA))`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/addPeriodicTaskAtIndex.t.sol

구분: test / 정의: PeriodicTaskManagerAddPeriodicTaskAtIndexTest

의존 import: `src/test/bases/PeriodicTaskManager/PeriodicTaskManagerTest.sol`, `src/test/bases/PeriodicTaskManager/MockCustomPeriodicTask.sol`

- L12: `function test_givenCallerNotAdmin_reverts() public`
- L22: `function test_givenTaskAddressIsZero_reverts() public`
- L32: `function test_givenIndexIsGreaterThanArrayLength_reverts( uint256 tasksCount_, uint256 index_ ) public`
- L55: `function test_customSelectorNotZero_givenTaskAlreadyAdded_reverts() public givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L72: `function test_customSelectorNotZero_givenNoContractCode_reverts() public`
- L88: `function test_customSelectorNotZero_givenNoTasks() public`
- L109: `function test_customSelectorNotZero_indexZero() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L136: `function test_customSelectorNotZero_indexOne() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L163: `function test_customSelectorNotZero_indexTwo() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L190: `function test_customSelectorNotZero_indexThree() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L220: `function test_givenTaskDoesNotImplementInterface_reverts() public`
- L230: `function test_givenTaskIsAlreadyAdded_reverts() public givenPeriodicTaskIsAdded(address(periodicTaskA))`
- L245: `function test_givenNoTasks() public`
- L262: `function test_indexZero() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L285: `function test_indexOne() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L308: `function test_indexTwo() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L331: `function test_indexThree() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/execute.t.sol

구분: test / 정의: PeriodicTaskManagerExecuteTest

의존 import: `src/test/bases/PeriodicTaskManager/PeriodicTaskManagerTest.sol`, `src/test/bases/PeriodicTaskManager/MockPeriodicTask.sol`, `src/test/bases/PeriodicTaskManager/MockCustomPeriodicTask.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/interfaces/IPeriodicTask.sol`

- L15: `function test_givenNoTasks() public`
- L29: `function test_givenPeriodicTaskReverts_reverts() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L49: `function test_givenCustomPeriodicTaskReverts_reverts() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L78: `function test_givenCustomSelectorIsNotImplemented_reverts() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L108: `function test_success() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/removePeriodicTask.t.sol

구분: test / 정의: PeriodicTaskManagerRemovePeriodicTaskTest

의존 import: `src/test/bases/PeriodicTaskManager/PeriodicTaskManagerTest.sol`, `src/test/bases/PeriodicTaskManager/MockCustomPeriodicTask.sol`

- L12: `function test_givenCallerIsNotAdmin_reverts() public`
- L22: `function test_givenTaskIsNotAdded_reverts() public`
- L35: `function test_givenCustomSelectorTask_indexZero() public givenCustomPeriodicTaskIsAdded(address(customPeriodicTask)) givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L58: `function test_givenCustomSelectorTask_indexOne() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L81: `function test_givenCustomSelectorTask_indexTwo() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L104: `function test_givenCustomSelectorTask_indexThree() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L132: `function test_givenDifferentCustomSelectorTask_indexZero() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L155: `function test_givenDifferentCustomSelectorTask_indexOne() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L178: `function test_givenDifferentCustomSelectorTask_indexTwo() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/bases/PeriodicTaskManager/removePeriodicTaskAtIndex.t.sol

구분: test / 정의: PeriodicTaskManagerRemovePeriodicTaskAtIndexTest

의존 import: `src/test/bases/PeriodicTaskManager/PeriodicTaskManagerTest.sol`, `src/test/bases/PeriodicTaskManager/MockCustomPeriodicTask.sol`

- L12: `function test_givenCallerIsNotAdmin_reverts() public`
- L22: `function test_givenIndexIsOutOfBounds_reverts(uint256 index_) public`
- L41: `function test_givenCustomSelectorTask_indexZero() public givenCustomPeriodicTaskIsAdded(address(customPeriodicTask)) givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L64: `function test_givenCustomSelectorTask_indexOne() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L87: `function test_givenCustomSelectorTask_indexTwo() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask)) givenPeriodicTaskIsAdded(address(periodicTaskC))`
- L110: `function test_givenCustomSelectorTask_indexThree() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L138: `function test_givenDifferentCustomSelectorTask_indexZero() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L161: `function test_givenDifferentCustomSelectorTask_indexOne() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`
- L184: `function test_givenDifferentCustomSelectorTask_indexTwo() public givenPeriodicTaskIsAdded(address(periodicTaskA)) givenPeriodicTaskIsAdded(address(periodicTaskB)) givenPeriodicTaskIsAdded(address(periodicTaskC)) givenCustomPeriodicTaskIsAdded(address(customPeriodicTask))`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/external/ClaimTransfer.t.sol

구분: test / 정의: MockGohm, ClaimTransferTest

의존 import: `forge-std/Test.sol`, `forge-std/StdError.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/pOLY.sol`, `src/external/ClaimTransfer.sol`, `src/Kernel.sol`, `policies/interfaces/IPOLY.sol`, `interfaces/IgOHM.sol`

- L26: `constructor()`
- L28: `function balanceFrom(uint256 gohmAmount_) public view returns (uint256)`
- L32: `function balanceTo(uint256 ohmAmount_) public view returns (uint256)`
- L36: `function totalSupply() external view override returns (uint256)`
- L38: `function balanceOf(address account) external view override returns (uint256)`
- L40: `function transfer(address recipient, uint256 amount) external override returns (bool)`
- L42: `function allowance(address owner, address spender) external view override returns (uint256)`
- L44: `function approve(address spender, uint256 amount) external override returns (bool)`
- L46: `function transferFrom( address sender, address recipient, uint256 amount ) external override returns (bool)`
- L52: `function sOHM() external view returns (address)`
- L54: `function mint(address _to, uint256 _amount) external override`
- L56: `function burn(address _from, uint256 _amount) external override`
- L58: `function migrate(address _staking, address _sOHM) external override`
- L60: `function getPriorVotes( address account, uint256 blockNumber ) external view override returns (uint256)`
- L87: `function setUp() public`
- L176: `function testCorrectness_fractionalizeClaimRevertsIfUserHasNoClaim(address user_) public`
- L186: `function testCorrectness_cannotFractionalizeWithoutPushingWalletChange() public`
- L194: `function testCorrectness_fractionalizeClaimSetsTerms() public`
- L235: `function testCorrectness_claimRevertsIfUserHasNoClaim(address user_) public`
- L250: `function testCorrectness_claimRevertsIfClaimMoreThanVested() public`
- L265: `function testCorrectness_claimRevertsIfClaimMoreThanMax() public`
- L283: `function testCorrectness_claimIncreasesGClaimed() public`
- L315: `function testCorrectness_claimTransfersDaiFromUser() public`
- L331: `function testCorrectness_claimSendsOhmToUser() public`
- L352: `function testCorrectness_approveCanBeCalledByAnyone(address caller_) public`
- L357: `function testCorrectness_approveSetsAllowance( address owner_, address spender_, uint256 amount_ ) public`
- L367: `function testCorrectness_approveReturnsTrue() public`
- L380: `function testCorrectness_transferCannotTransferIfYouHaveNoClaim() public`
- L385: `function testCorrectness_transferCannotTransferMoreThanPercent() public`
- L396: `function testCorrectness_transferProperlyUpdatesMax() public`
- L434: `function testCorrectness_transferCannotTransferMoreThanUnclaimedPortionOfMax() public`
- L448: `function testCorrectness_transferDoesNotAllowIllegalVesting() public`
- L475: `function testCorrectness_transferUpdatesFractionalizedTerms() public`
- L496: `function testCorrectness_transferReturnsTrue() public`
- L513: `function testCorrectness_transferFromCannotBeCalledWithoutAllowance() public`
- L524: `function testCorrectness_transferFromCannotTransferMoreThanPercent() public`
- L535: `function testCorrectness_transferFromProperlyUpdatesMax() public`
- L573: `function testCorrectness_transferFromCannotTransferMoreThanUnclaimedPortionOfMax() public`
- L587: `function testCorrectness_transferFromDoesNotAllowIllegalVesting() public`
- L616: `function testCorrectness_transferFromUpdatesFractionalizedTerms() public`
- L636: `function testCorrectness_transferFromReturnsTrue() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/external/cooler/Cooler.t.sol

구분: test / 정의: CoolerTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/mocks/MockGohm.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockCallbackLender.sol`, `src/external/cooler/Cooler.sol`, `src/external/cooler/CoolerFactory.sol`

- L83: `function setUp() public`
- L107: `function _initCooler() internal returns (Cooler)`
- L112: `function _requestLoan(uint256 amount_) internal returns (uint256, uint256)`
- L123: `function _clearLoan( uint256 reqID_, uint256 reqAmount_, bool directRepay_, bool callbackRepay_ ) internal returns (uint256)`
- L139: `function _collateralFor(uint256 amount_) public pure returns (uint256)`
- L143: `function _interestFor( uint256 amount_, uint256 rate_, uint256 duration_ ) public pure returns (uint256)`
- L154: `function test_constructor() public`
- L164: `function testFuzz_requestLoan(uint256 amount_) public`
- L196: `function testFuzz_rescindLoan(uint256 amount_) public`
- L217: `function testFuzz_rescindLoan_multipleRequestAndRecindFirstOne(uint256 amount_) public`
- L281: `function testRevertFuzz_rescind_onlyOwner(uint256 amount_) public`
- L294: `function testRevertFuzz_rescind_onlyActive(uint256 amount_) public`
- L311: `function testFuzz_clearRequest(uint256 amount_, address recipient_) public`
- L347: `function testFuzz_clearRequest_callbackFalse(uint256 amount_, address recipient_) public`
- L366: `function testFuzz_clearRequest_callbackTrue_requesterIsNotLender( uint256 amount_, address recipient_ ) public`
- L388: `function testRevertFuzz_clearRequest_deactivated(uint256 amount_) public`
- L410: `function testFuzz_repayLoan_directTrue_callbackFalse( uint256 amount_, uint256 repayAmount_ ) public`
- L483: `function testFuzz_repayLoan_directFalse_callbackFalse( uint256 amount_, uint256 repayAmount_ ) public`
- L546: `function testRevertFuzz_repayLoan_defaulted(uint256 amount_, uint256 repayAmount_) public`
- L571: `function testFuzz_setRepaymentAddress(uint256 amount_) public`
- L596: `function testRevertFuzz_setRepaymentAddress_onlyLender(uint256 amount_) public`
- L614: `function testFuzz_claimDefaulted(uint256 amount_) public`
- L644: `function test_claimDefaulted_multipleLoansAndFirstOneDefaults(uint256 amount_) public`
- L706: `function testRevertFuzz_defaulted_notExpired(uint256 amount_) public`
- L727: `function testFuzz_delegateVoting(uint256 amount_) public`
- L739: `function testRevertFuzz_delegateVoting_onlyOwner(uint256 amount_) public`
- L753: `function testFuzz_approve(uint256 amount_) public`
- L769: `function testRevertFuzz_approve_onlyLender(uint256 amount_) public`
- L786: `function testFuzz_transfer(uint256 amount_) public`
- L810: `function testRevertFuzz_transfer_onlyApproved(uint256 amount_) public`
- L827: `function testFuzz_extendLoanTerms_severalTimes(uint256 amount_, uint8 times_) public`
- L872: `function testRevertFuzz_extendLoanTerms_onlyLender(uint256 amount_) public`
- L888: `function testRevertFuzz_extendLoanTerms_defaulted(uint256 amount_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/external/cooler/CoolerFactory.t.sol

구분: test / 정의: CoolerFactoryTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/mocks/OlympusMocks.sol`, `src/external/cooler/CoolerFactory.sol`

- L38: `function setUp() public`
- L58: `function test_generateCooler() public`
- L81: `function testRevert_generateCooler_wrongDecimals() public`
- L100: `function test_newEvent() public`
- L135: `function testRevert_newEvent_notFromFactory() public`
- L144: `function test_getCoolerFor() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/external/cooler/DelegateEscrowFactory.t.sol

구분: test / 정의: DelegateEscrowFactoryTestBase, DelegateEscrowFactoryTest, DelegateEscrowImplTest

의존 import: `forge-std/Test.sol`, `test/mocks/MockGohm.sol`, `src/external/cooler/DelegateEscrowFactory.sol`, `src/external/cooler/DelegateEscrow.sol`, `openzeppelin/governance/utils/IVotes.sol`

- L32: `function setUp() public virtual`
- L39: `function test_create_new() public`
- L54: `function test_create_existing() public`
- L66: `function test_access_logDelegate() public`
- L72: `function test_logDelegate_failFactory() public`
- L78: `function test_logDelegate_success() public`
- L94: `function delegate( address caller, uint256 amount, address onBehalfOf ) internal returns (uint256)`
- L108: `function rescind( address caller, address onBehalfOf, uint256 amount ) internal returns (uint256 remaining)`
- L122: `function setUp() public override`
- L127: `function test_constructor() public view`
- L133: `function test_delegate() public`
- L164: `function test_rescindDelegation() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/external/governance/GovernorBravoDelegate.t.sol

구분: test / 정의: ReentrancyExploit, GovernorBravoDelegateTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `@openzeppelin/contracts/utils/Address.sol`, `forge-std/console2.sol`, `src/test/mocks/OlympusMocks.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/TreasuryCustodian.sol`, `src/Kernel.sol`, `src/external/governance/abstracts/GovernorBravoStorage.sol`, `src/external/governance/GovernorBravoDelegator.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/external/governance/Timelock.sol`

- L31: `function createProposal( GovernorBravoDelegator _governorBravoDelegator, Kernel _kernel ) external`
- L68: `function attack() external`
- L75: `function configureDependencies() external returns (Keycode[] memory dependencies)`
- L115: `function setUp() public`
- L214: `function testCorrectness_proposeRevertsIfTotalSupplyIsTooLow() public`
- L239: `function testCorrectness_proposeRevertsBelowThreshold() public`
- L265: `function testCorrectness_proposeRevertsIfDataLengthsAreZero() public`
- L288: `function testCorrectness_proposeRevertsIfDataLengthMismatch() public`
- L348: `function testCorrectness_proposeRevertsIfActionsGreaterThanMax(uint256 operations_) public`
- L376: `function testCorrectness_proposeRevertsIfProposerAlreadyHasPendingOrActiveProposal() public`
- L434: `function testCorrectness_proposeCapturesCorrectQuorum() public`
- L685: `function testCorrectness_proposeDoesntChangeQuorumAfterActivation(uint256 mintAmount_) public`
- L728: `function testCorrectness_proposeCapturesCorrectProposalThreshold() public`
- L755: `function testCorrectness_proposeCreatesCorrectProposalObject() public`
- L759: `function testCorrectness_proposeSetsProposerLatestProposalId() public`
- L798: `function testCorrectness_emergencyProposeRevertsIfSupplyAboveThreshold(uint256 supply_) public`
- L828: `function testCorrectness_emergencyProposeRevertsIfNotCalledByVetoGuardian( uint256 supply_ ) public`
- L854: `function testCorrectness_emergencyProposeRevertsIfDataLengthsAreZero() public`
- L875: `function testCorrectness_emergencyProposeRevertsIfDataLengthMismatch() public`
- L938: `function testCorrectness_emergencyProposeRevertsIfActionsGreaterThanMax( uint256 operations_ ) public`
- L971: `function testCorrectness_emergencyProposeStoresProposalData() public`
- L1046: `function testCorrectness_activateRevertsIfAfterGracePeriod() public`
- L1084: `function _createTestProposal(uint256 actions_) internal returns (uint256)`
- L1108: `function testCorrectness_queueRevertsIfProposalIsCanceled() public`
- L1125: `function testCorrectness_queueRevertsIfProposalVotingHasNotConcluded() public`
- L1148: `function testCorrectness_queueRevertsIfProposalDefeated_quorumNotMet() public`
- L1166: `function testCorrectness_queueRevertsIfProposalDefeated_quorumMet_noMajority( address forVoter_, address againstVoter_, uint256 forVotes_, uint256 againstVotes_ ) public`
- L1224: `function testCorrectness_queueRevertsIfProposalAlreadyQueued() public`
- L1258: `function testCorrectness_queueRevertsIfProposalAlreadyExecuted() public`
- L1300: `function testCorrectness_queueRevertsIfProposalVetoed() public`
- L1317: `function testCorrectness_queueRevertsIfProposerBelowThreshold() public`
- L1350: `function testCorrectness_queueRevertsIfActionAlreadyExistsOnTimelock() public`
- L1385: `function testCorrectness_queue_supplyDrops_onlyVetoGuardian(address rando) public`
- L1427: `function testCorrectness_queue() public`
- L1474: `function testCorrectness_queueUpdatesProposalObjectEta() public`
- L1518: `function _createEmergencyProposal(uint256 supply_) internal returns (uint256)`
- L1555: `function testCorrectness_emergencyQueueRevertsIfNotCalledByVetoGuardian( uint256 supply_ ) public`
- L1570: `function testCorrectness_emergencyQueue(uint256 supply_) public`
- L1601: `function testCorrectness_emergencyQueue_supplyIncreases( uint256 supply_, address rando_ ) public`
- L1628: `function testCorrectness_emergencyQueue_revertsIfVetoed(uint256 supply_) public`
- L1648: `function testCorrectness_emergencyQueue_revertsIfExecuted(uint256 supply_) public`
- L1691: `function _queueProposal(uint256 actions_) internal returns (uint256)`
- L1718: `function testCorrectness_executeRevertsIfProposalNotQueued() public`
- L1756: `function testCorrectness_executeRevertsIfProposalAlreadyExecuted() public`
- L1775: `function testCorrectness_executeRevertsIfProposalHasBeenCanceled() public`
- L1792: `function testCorrectness_executeRevertsIfProposalHasBeenVetoed() public`
- L1809: `function testCorrectness_executeRevertsIfProposerBelowThreshold() public`
- L1824: `function testCorrectness_executeUpdatesProposalObjectExecutedState() public`
- L1842: `function testCorrectness_execute_case1() public`
- L1905: `function testCorrectness_execute_case2() public`
- L1970: `function testCorrectness_execute_case3() public`
- L2056: `function testCorrectness_execute_supplyDrops_onlyVetoGuardian(address rando_) public`
- L2093: `function testCorrectness_emergencyExecuteRevertsIfNotCalledByVetoGuardian( uint256 supply_ ) public`
- L2113: `function testCorrectness_emergencyExecute_revertsIfVetoed(uint256 supply_) public`
- L2140: `function testCorrectness_emergencyExecute_revertsIfAlreadyExecuted(uint256 supply_) public`
- L2169: `function testCorrectness_emergencyExecute(uint256 supply_) public`
- L2200: `function testCorrectness_cancelRevertsIfProposalExecuted() public`
- L2219: `function testCorrectness_cancelSucceedsIfProposerIsCaller() public`
- L2229: `function testCorrectness_cancelRevertsProposerAboveThreshold(address caller_) public`
- L2243: `function testCorrectness_cancelUpdatesProposalObjectCanceledState() public`
- L2259: `function testCorrectness_cancelCancelsTransactionsOnTimelock() public`
- L2297: `function testCorrectness_vetoRevertsIfNotCalledByVetoGuardian(address caller_) public`
- L2311: `function testCorrectness_vetoRevertsIfProposalExecuted() public`
- L2331: `function testCorrectness_vetoUpdatesProposalObjectVetoState() public`
- L2347: `function testCorrectness_vetoCancelsTransactionsQueuedOnTimelock() public`
- L2389: `function testCorrectness_castVoteRevertsIfProposalNotActive() public`
- L2411: `function testCorrectness_castVoteRevertsIfVoteInvalid(uint8 vote_) public`
- L2429: `function testCorrectness_castVoteRevertsIfVoterAlreadyVoted() public`
- L2452: `function testCorrectness_castVoteUpdatesProposalVotes( uint8 vote_, uint256 votes_, address voter_ ) public`
- L2505: `function testCorrectness_castVoteUpdatesProposalReceipt() public`
- L2544: `function testCorrectness_castVoteEmitsEventWithEmptyReasonString() public`
- L2570: `function testCorrectness_castVoteWithReasonRevertsIfProposalNotActive() public`
- L2602: `function testCorrectness_castVoteWithReasonRevertsIfVoteInvalid(uint8 vote_) public`
- L2625: `function testCorrectness_castVoteWithReasonRevertsIfVoterAlreadyvoted() public`
- L2658: `function testCorrectness_castVoteWithReasonUpdatesProposalVotes( uint8 vote_, uint256 votes_, address voter_ ) public`
- L2716: `function testCorrectness_castVoteWithReasonUpdatesProposalReceipt() public`
- L2760: `function testCorrectness_castVoteWithReasonEmitsEventWithReasonString() public`
- L2791: `function _getSigningHash(uint256 proposalId_, uint8 support_) internal returns (bytes32)`
- L2808: `function testCorrectness_castVoteBySigRevertsIfProposalNotActive() public`
- L2847: `function testCorrectness_castVoteBySigRevertsIfVoteInvalid(uint8 vote_) public`
- L2875: `function testCorrectness_castVoteBySigRevertsIfVoterAlreadyVoted() public`
- L2914: `function testCorrectness_castVoteBySigUpdatesProposalVotes(uint8 vote_, uint256 votes_) public`
- L2972: `function testCorrectness_castVoteBySigUpdatesProposalReceipt() public`
- L3020: `function testCorrectness_castVoteBySigEmitsEventWithEmptyReasonString() public`
- L3054: `function testCorrectness_setVotingDelayRevertsIfNotCalledByAdmin(address caller_) public`
- L3066: `function testCorrectness_setVotingDelayRevertsIfDelayIsOutsideBounds(uint256 delay_) public`
- L3080: `function testCorrectness_setVotingDelayUpdatesVotingDelay(uint256 delay_) public`
- L3102: `function testCorrectness_setVotingPeriodRevertsIfNotCalledByAdmin(address caller_) public`
- L3114: `function testCorrectness_setVotingPeriodRevertsIfPeriodIsOutsideBounds(uint256 period_) public`
- L3128: `function testCorrectness_setVotingPeriodUpdatesVotingPeriod(uint256 period_) public`
- L3150: `function testCorrectness_setProposalThresholdRevertsIfNotCalledByAdmin(address caller_) public`
- L3162: `function testCorrectness_setProposalThresholdRevertsIfThresholdIsOutsideBounds( uint256 threshold_ ) public`
- L3178: `function testCorrectness_setProposalThresholdUpdatesProposalThreshold( uint256 threshold_ ) public`
- L3201: `function testCorrectness_setVetoGuardianRevertsIfNotCalledByAdmin(address caller_) public`
- L3213: `function testCorrectness_setVetoGuardianUpdatesVetoGuardian(address guardian_) public`
- L3230: `function testCorrectness_setPendingAdminRevertsIfNotCalledByAdmin(address caller_) public`
- L3242: `function testCorrectness_setPendingAdminUpdatesPendingAdmin(address admin_) public`
- L3261: `function _setUpPendingAdmin(address newAdmin_) internal returns (address)`
- L3272: `function testCorrectness_acceptAdminRevertsIfNotCalledByPendingAdmin( address newAdmin_, address caller_ ) public`
- L3287: `function testCorrectness_acceptAdminRevertsIfCalledByZeroAddress(address newAdmin_) public`
- L3297: `function testCorrectness_acceptAdminUpdatesAdminToPendingAdmin(address newAdmin_) public`
- L3310: `function testCorrectness_acceptAdminUpdatesPendingAdminToZeroAddress(address newAdmin_) public`
- L3327: `function testCorrectness_getProposalThresholdVotes() public`
- L3372: `function testCorrectness_getQuorumVotes() public`
- L3399: `function testCorrectness_getActions() public`
- L3425: `function testCorrectness_getReceipt() public`
- L3468: `function testCorrectness_stateRevertsIfProposalIdInvalid(uint256 proposalId_) public`
- L3478: `function testCorrectness_stateReturnsCanceledIfProposalCanceled() public`
- L3494: `function testCorrectness_stateReturnsPendingIfProposalPreVotingPeriod() public`
- L3504: `function testCorrectness_stateReturnsActiveIfProposalInVotingPeriod() public`
- L3521: `function testCorrectness_stateReturnsDefeated_missedQuorum() public`
- L3540: `function testCorrectness_stateReturnsDefeated_lostVotes() public`
- L3572: `function testCorrectness_stateReturnsSucceeded() public`
- L3598: `function testCorrectness_stateReturnsQueued() public`
- L3608: `function testCorrectness_stateReturnsExpired() public`
- L3621: `function testCorrectness_stateReturnsExecuted() public`
- L3639: `function testCorrectness_stateReturnsVetoed() public`
- L3655: `function testCorrectness_state_emergencyVetoed_returnsVetoed(uint256 supply_) public`
- L3674: `function testCorrectness_state_emergencyExecuted_returnsExecuted(uint256 supply_) public`
- L3701: `function testCorrectness_state_emergency_returnsEmergency(uint256 supply_) public`
- L3714: `function testCorrectness_implementationUpgrade() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/ClearinghouseHigherLTC.sol

구분: test / 정의: ClearinghouseHigherLTC

의존 import: `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `interfaces/IStaking.sol`, `src/external/cooler/CoolerFactory.sol`, `src/external/cooler/CoolerCallback.sol`, `src/Kernel.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/CHREG/CHREG.v1.sol`, `modules/ROLES/OlympusRoles.sol`

- L79: `constructor( address ohm_, address gohm_, address staking_, address sReserve_, address coolerFactory_, address kernel_ ) Policy(Kernel(kernel_)) CoolerCallback(coolerFactory_)`
- L98: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L128: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L146: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L158: `function lendToCooler(Cooler cooler_, uint256 amount_) external returns (uint256)`
- L195: `function extendLoan(Cooler cooler_, uint256 loanID_, uint8 times_) external`
- L221: `function claimDefaulted(address[] calldata coolers_, uint256[] calldata loans_) external`
- L290: `function _onRepay(uint256, uint256 principalPaid_, uint256 interestPaid_) internal override`
- L308: `function _onDefault(uint256, uint256, uint256, uint256) internal override`
- L319: `function rebalance() public returns (bool)`
- L374: `function sweepIntoSavingsVault() public`
- L380: `function _sweepIntoSavingsVault(uint256 amount_) internal`
- L387: `function burn() public`
- L397: `function activate() external onlyRole("cooler_overseer")`
- L408: `function emergencyShutdown() external onlyRole("emergency_shutdown")`
- L428: `function defund(ERC20 token_, uint256 amount_) external onlyRole("cooler_overseer")`
- L436: `function _defund(ERC20 token_, uint256 amount_) internal`
- L460: `function getCollateralForLoan(uint256 principal_) external pure returns (uint256)`
- L467: `function getLoanForCollateral(uint256 collateral_) public pure returns (uint256, uint256)`
- L476: `function interestForLoan(uint256 principal_, uint256 duration_) public pure returns (uint256)`
- L483: `function getTotalReceivables() external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/ClearinghouseLowerLTC.sol

구분: test / 정의: ClearinghouseLowerLTC

의존 import: `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`, `interfaces/IStaking.sol`, `src/external/cooler/CoolerFactory.sol`, `src/external/cooler/CoolerCallback.sol`, `src/Kernel.sol`, `modules/TRSRY/TRSRY.v1.sol`, `modules/MINTR/MINTR.v1.sol`, `modules/CHREG/CHREG.v1.sol`, `modules/ROLES/OlympusRoles.sol`

- L79: `constructor( address ohm_, address gohm_, address staking_, address sReserve_, address coolerFactory_, address kernel_ ) Policy(Kernel(kernel_)) CoolerCallback(coolerFactory_)`
- L98: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L128: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L146: `function VERSION() external pure returns (uint8 major, uint8 minor)`
- L158: `function lendToCooler(Cooler cooler_, uint256 amount_) external returns (uint256)`
- L195: `function extendLoan(Cooler cooler_, uint256 loanID_, uint8 times_) external`
- L221: `function claimDefaulted(address[] calldata coolers_, uint256[] calldata loans_) external`
- L290: `function _onRepay(uint256, uint256 principalPaid_, uint256 interestPaid_) internal override`
- L308: `function _onDefault(uint256, uint256, uint256, uint256) internal override`
- L319: `function rebalance() public returns (bool)`
- L374: `function sweepIntoSavingsVault() public`
- L380: `function _sweepIntoSavingsVault(uint256 amount_) internal`
- L387: `function burn() public`
- L397: `function activate() external onlyRole("cooler_overseer")`
- L408: `function emergencyShutdown() external onlyRole("emergency_shutdown")`
- L428: `function defund(ERC20 token_, uint256 amount_) external onlyRole("cooler_overseer")`
- L436: `function _defund(ERC20 token_, uint256 amount_) internal`
- L460: `function getCollateralForLoan(uint256 principal_) external pure returns (uint256)`
- L467: `function getLoanForCollateral(uint256 collateral_) public pure returns (uint256, uint256)`
- L476: `function interestForLoan(uint256 principal_, uint256 duration_) public pure returns (uint256)`
- L483: `function getTotalReceivables() external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/DecimalString.t.sol

구분: test / 정의: DecimalStringTest

의존 import: `forge-std/Test.sol`, `src/libraries/DecimalString.sol`

- L20: `function test_whenValueDecimalsIs0() public pure`
- L31: `function test_whenValueDecimalsIs1() public pure`
- L42: `function test_whenValueDecimalsIs2() public pure`
- L53: `function test_whenValueDecimalsIs3() public pure`
- L64: `function test_whenValueDecimalValueIsLessThanOne() public pure`
- L75: `function test_whenValueDecimalValueIsGreaterThanOne() public pure`
- L86: `function test_whenValueDecimalValueIsLarge() public pure`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/ERC165.sol

구분: test / 정의: ERC165Helper

의존 import: 없음

- L11: `function validateSupportsInterface(address contract_) internal view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/ModuleTestFixtureGenerator.sol

구분: test / 정의: ModuleTestFixture, ModuleTestFixtureGenerator

의존 import: `./quabi/Quabi.sol`, `src/Kernel.sol`

- L12: `constructor(Kernel kernel_, Module module_, Permissions[] memory requests_) Policy(kernel_)`
- L21: `function configureDependencies() external view override returns (Keycode[] memory dependencies)`
- L31: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L43: `function generateFixture( Module module_, Permissions[] memory requests_ ) public returns (address)`
- L51: `function generateGodmodeFixture( Module module_, string memory contractName_ ) public returns (address)`
- L70: `function generateMultiFunctionFixture( Module module_, bytes4[] calldata funcSelectors_ ) public returns (address)`
- L86: `function generateFunctionFixture( Module module_, bytes4 funcSelector_ ) public returns (address)`
- L96: `function generateDummyFixture(Module module_) public returns (address)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/UserFactory.sol

구분: test / 정의: UserFactory

의존 import: `forge-std/Vm.sol`

- L15: `function next() public returns (address payable)`
- L23: `function create(uint256 userNum) public returns (address[] memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/BondAggregator.sol

구분: test / 정의: BondAggregator

의존 import: `solmate/tokens/ERC20.sol`, `solmate/auth/Auth.sol`, `./interfaces/IBondAggregator.sol`, `./interfaces/IBondTeller.sol`, `./interfaces/IBondAuctioneer.sol`, `libraries/FullMath.sol`

- L59: `constructor(address guardian_, Authority authority_) Auth(guardian_, authority_)`
- L62: `function registerAuctioneer(IBondAuctioneer auctioneer_) external requiresAuth`
- L75: `function registerMarket( ERC20 payoutToken_, ERC20 quoteToken_ ) external override returns (uint256 marketId)`
- L92: `function getAuctioneer(uint256 id_) external view returns (IBondAuctioneer)`
- L97: `function marketPrice(uint256 id_) public view override returns (uint256)`
- L103: `function marketScale(uint256 id_) external view override returns (uint256)`
- L109: `function payoutFor( uint256 amount_, uint256 id_, address referrer_ ) public view override returns (uint256)`
- L119: `function maxAmountAccepted(uint256 id_, address referrer_) external view returns (uint256)`
- L125: `function isInstantSwap(uint256 id_) external view returns (bool)`
- L131: `function isLive(uint256 id_) public view override returns (bool)`
- L137: `function liveMarketsBetween( uint256 firstIndex_, uint256 lastIndex_ ) external view override returns (uint256[] memory)`
- L158: `function liveMarketsFor( address token_, bool isPayout_ ) public view override returns (uint256[] memory)`
- L187: `function marketsFor(address payout_, address quote_) public view returns (uint256[] memory)`
- L216: `function findMarketFor( address payout_, address quote_, uint256 amountIn_, uint256 minAmountOut_, uint256 maxExpiry_ ) external view returns (uint256)`
- L258: `function liveMarketsBy( address owner_, uint256 firstIndex_, uint256 lastIndex_ ) external view returns (uint256[] memory)`
- L286: `function getTeller(uint256 id_) external view returns (IBondTeller)`
- L292: `function currentCapacity(uint256 id_) external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/BondFixedTermSDA.sol

구분: test / 정의: BondFixedTermSDA

의존 import: `./bases/BondBaseSDA.sol`, `./interfaces/IBondTeller.sol`

- L24: `constructor( IBondTeller teller_, IBondAggregator aggregator_, address guardian_, Authority authority_ ) BondBaseSDA(teller_, aggregator_, guardian_, authority_)`
- L33: `function createMarket(bytes calldata params_) external override returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/BondFixedTermTeller.sol

구분: test / 정의: BondFixedTermTeller

의존 import: `solmate/tokens/ERC20.sol`, `./bases/BondBaseTeller.sol`, `./interfaces/IBondFixedTermTeller.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`, `./lib/ERC1155.sol`

- L41: `constructor( address protocol_, IBondAggregator aggregator_, address guardian_, Authority authority_ ) BondBaseTeller(protocol_, aggregator_, guardian_, authority_)`
- L56: `function _handlePayout( address recipient_, uint256 payout_, ERC20 payoutToken_, uint48 vesting_ ) internal override returns (uint48 expiry)`
- L97: `function create( ERC20 underlying_, uint48 expiry_, uint256 amount_ ) external override nonReentrant returns (uint256, uint256)`
- L143: `function _redeem(uint256 tokenId_, uint256 amount_) internal`
- L159: `function redeem(uint256 tokenId_, uint256 amount_) public override nonReentrant`
- L164: `function batchRedeem( uint256[] calldata tokenIds_, uint256[] calldata amounts_ ) external override nonReentrant`
- L178: `function deploy( ERC20 underlying_, uint48 expiry_ ) external override nonReentrant returns (uint256)`
- L195: `function _deploy(uint256 tokenId_, ERC20 underlying_, uint48 expiry_) internal`
- L219: `function _mintToken(address to_, uint256 tokenId_, uint256 amount_) internal`
- L228: `function _burnToken(address from_, uint256 tokenId_, uint256 amount_) internal`
- L236: `function getTokenId(ERC20 underlying_, uint48 expiry_) public pure override returns (uint256)`
- L246: `function getTokenNameAndSymbol( uint256 tokenId_ ) external view override returns (string memory, string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/bases/BondBaseSDA.sol

구분: test / 정의: BondBaseSDA

의존 import: `solmate/tokens/ERC20.sol`, `solmate/utils/ReentrancyGuard.sol`, `solmate/auth/Auth.sol`, `../interfaces/IBondSDA.sol`, `../interfaces/IBondTeller.sol`, `../interfaces/IBondCallback.sol`, `../interfaces/IBondAggregator.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`

- L115: `constructor( IBondTeller teller_, IBondAggregator aggregator_, address guardian_, Authority authority_ ) Auth(guardian_, authority_)`
- L137: `function createMarket(bytes calldata params_) external virtual returns (uint256)`
- L140: `function _createMarket(MarketParams memory params_) internal returns (uint256)`
- L311: `function setIntervals(uint256 id_, uint32[3] calldata intervals_) external override`
- L347: `function pushOwnership(uint256 id_, address newOwner_) external override`
- L353: `function pullOwnership(uint256 id_) external override`
- L359: `function setDefaults(uint32[6] memory defaults_) external override requiresAuth`
- L394: `function setAllowNewMarkets(bool status_) external override requiresAuth`
- L400: `function setCallbackAuthStatus(address creator_, bool status_) external override requiresAuth`
- L406: `function closeMarket(uint256 id_) external override`
- L414: `function purchaseBond( uint256 id_, uint256 amount_, uint256 minAmountOut_ ) external override returns (uint256 payout)`
- L474: `function _close(uint256 id_) internal`
- L487: `function _decayAndGetPrice( uint256 id_, uint256 amount_, uint48 time_ ) internal returns (uint256 marketPrice_, uint256 payout_)`
- L575: `function _tune(uint256 id_, uint48 time_, uint256 price_) internal`
- L662: `function _currentMarketPrice(uint256 id_) internal view returns (uint256)`
- L672: `function _controlDecay( uint256 id_ ) internal view returns (uint256 decay, uint48 secondsSince, bool active)`
- L688: `function getMarketInfoForPurchase( uint256 id_ ) external view returns ( address owner, address callbackAddr, ERC20 payoutToken, ERC20 quoteToken, uint48 vesting, uint256 maxPayout )`
- L714: `function marketPrice(uint256 id_) public view override returns (uint256)`
- L721: `function marketScale(uint256 id_) external view override returns (uint256)`
- L726: `function payoutFor( uint256 amount_, uint256 id_, address referrer_ ) public view override returns (uint256)`
- L745: `function maxAmountAccepted(uint256 id_, address referrer_) external view returns (uint256)`
- L767: `function currentDebt(uint256 id_) public view override returns (uint256)`
- L801: `function currentControlVariable(uint256 id_) public view override returns (uint256)`
- L807: `function isInstantSwap(uint256 id_) public view returns (bool)`
- L813: `function isLive(uint256 id_) public view override returns (bool)`
- L818: `function ownerOf(uint256 id_) external view override returns (address)`
- L823: `function getTeller() external view override returns (IBondTeller)`
- L828: `function getAggregator() external view override returns (IBondAggregator)`
- L833: `function currentCapacity(uint256 id_) external view override returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/bases/BondBaseTeller.sol

구분: test / 정의: BondBaseTeller

의존 import: `solmate/tokens/ERC20.sol`, `solmate/utils/ReentrancyGuard.sol`, `solmate/auth/Auth.sol`, `../interfaces/IBondTeller.sol`, `../interfaces/IBondCallback.sol`, `../interfaces/IBondAggregator.sol`, `../interfaces/IBondAuctioneer.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`

- L75: `constructor( address protocol_, IBondAggregator aggregator_, address guardian_, Authority authority_ ) Auth(guardian_, authority_)`
- L90: `function setReferrerFee(uint48 fee_) external override nonReentrant`
- L96: `function setProtocolFee(uint48 fee_) external override requiresAuth`
- L102: `function setCreateFeeDiscount(uint48 discount_) external override requiresAuth`
- L108: `function claimFees(ERC20[] memory tokens_, address to_) external override nonReentrant`
- L122: `function getFee(address referrer_) external view returns (uint48)`
- L129: `function purchase( address recipient_, address referrer_, uint256 id_, uint256 amount_, uint256 minAmountOut_ ) external virtual nonReentrant returns (uint256, uint48)`
- L177: `function _handleTransfers( uint256 id_, uint256 amount_, uint256 payout_, uint256 feePaid_ ) internal`
- L235: `function _handlePayout( address recipient_, uint256 payout_, ERC20 underlying_, uint48 vesting_ ) internal virtual returns (uint48 expiry)`
- L247: `function _getNameAndSymbol( ERC20 underlying_, uint256 expiry_ ) internal view returns (string memory name, string memory symbol)`
- L294: `function _uint2str(uint256 _i) internal pure returns (string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/interfaces/IBondAggregator.sol

구분: test / 정의: IBondAggregator

의존 import: `solmate/tokens/ERC20.sol`, `../interfaces/IBondAuctioneer.sol`, `../interfaces/IBondTeller.sol`

- L13: `function registerAuctioneer(IBondAuctioneer auctioneer_) external`
- L20: `function registerMarket( ERC20 payoutToken_, ERC20 quoteToken_ ) external returns (uint256 marketId)`
- L27: `function getAuctioneer(uint256 id_) external view returns (IBondAuctioneer)`
- L36: `function marketPrice(uint256 id_) external view returns (uint256)`
- L41: `function marketScale(uint256 id_) external view returns (uint256)`
- L50: `function payoutFor( uint256 amount_, uint256 id_, address referrer_ ) external view returns (uint256)`
- L60: `function maxAmountAccepted(uint256 id_, address referrer_) external view returns (uint256)`
- L64: `function isInstantSwap(uint256 id_) external view returns (bool)`
- L68: `function isLive(uint256 id_) external view returns (bool)`
- L72: `function liveMarketsBetween( uint256 firstIndex_, uint256 lastIndex_ ) external view returns (uint256[] memory)`
- L80: `function liveMarketsFor( address token_, bool isPayout_ ) external view returns (uint256[] memory)`
- L89: `function liveMarketsBy( address owner_, uint256 firstIndex_, uint256 lastIndex_ ) external view returns (uint256[] memory)`
- L98: `function marketsFor(address payout_, address quote_) external view returns (uint256[] memory)`
- L107: `function findMarketFor( address payout_, address quote_, uint256 amountIn_, uint256 minAmountOut_, uint256 maxExpiry_ ) external view returns (uint256 id)`
- L116: `function getTeller(uint256 id_) external view returns (IBondTeller)`
- L119: `function currentCapacity(uint256 id_) external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/interfaces/IBondAuctioneer.sol

구분: test / 정의: IBondAuctioneer

의존 import: `solmate/tokens/ERC20.sol`, `../interfaces/IBondTeller.sol`, `../interfaces/IBondAggregator.sol`

- L13: `function createMarket(bytes memory params_) external returns (uint256)`
- L18: `function closeMarket(uint256 id_) external`
- L26: `function purchaseBond( uint256 id_, uint256 amount_, uint256 minAmountOut_ ) external returns (uint256 payout)`
- L41: `function setIntervals(uint256 id_, uint32[3] calldata intervals_) external`
- L48: `function pushOwnership(uint256 id_, address newOwner_) external`
- L54: `function pullOwnership(uint256 id_) external`
- L67: `function setDefaults(uint32[6] memory defaults_) external`
- L72: `function setAllowNewMarkets(bool status_) external`
- L79: `function setCallbackAuthStatus(address creator_, bool status_) external`
- L91: `function getMarketInfoForPurchase( uint256 id_ ) external view returns ( address owner, address callbackAddr, ERC20 payoutToken, ERC20 quoteToken, uint48 vesting, uint256 maxPayout )`
- L110: `function marketPrice(uint256 id_) external view returns (uint256)`
- L115: `function marketScale(uint256 id_) external view returns (uint256)`
- L124: `function payoutFor( uint256 amount_, uint256 id_, address referrer_ ) external view returns (uint256)`
- L134: `function maxAmountAccepted(uint256 id_, address referrer_) external view returns (uint256)`
- L138: `function isInstantSwap(uint256 id_) external view returns (bool)`
- L142: `function isLive(uint256 id_) external view returns (bool)`
- L146: `function ownerOf(uint256 id_) external view returns (address)`
- L149: `function getTeller() external view returns (IBondTeller)`
- L152: `function getAggregator() external view returns (IBondAggregator)`
- L155: `function currentCapacity(uint256 id_) external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/interfaces/IBondCallback.sol

구분: test / 정의: IBondCallback

의존 import: `solmate/tokens/ERC20.sol`

- L14: `function callback(uint256 id_, uint256 inputAmount_, uint256 outputAmount_) external`
- L20: `function amountsForMarket(uint256 id_) external view returns (uint256 in_, uint256 out_)`
- L26: `function whitelist(address teller_, uint256 id_) external`
- L32: `function blacklist(address teller_, uint256 id_) external`
- L39: `function withdraw(address to_, ERC20 token_, uint256 amount_) external`
- L45: `function deposit(ERC20 token_, uint256 amount_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/interfaces/IBondFixedTermTeller.sol

구분: test / 정의: IBondFixedTermTeller

의존 import: `solmate/tokens/ERC20.sol`

- L22: `function create( ERC20 underlying_, uint48 expiry_, uint256 amount_ ) external returns (uint256, uint256)`
- L34: `function deploy(ERC20 underlying_, uint48 expiry_) external returns (uint256)`
- L39: `function redeem(uint256 tokenId_, uint256 amount_) external`
- L44: `function batchRedeem(uint256[] memory tokenIds_, uint256[] memory amounts_) external`
- L50: `function getTokenId(ERC20 payoutToken_, uint48 expiry_) external pure returns (uint256)`
- L56: `function getTokenNameAndSymbol( uint256 tokenId_ ) external view returns (string memory, string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/interfaces/IBondSDA.sol

구분: test / 정의: IBondSDA

의존 import: `solmate/tokens/ERC20.sol`, `../interfaces/IBondAuctioneer.sol`

- L132: `function marketPrice(uint256 id_) external view override returns (uint256)`
- L138: `function currentDebt(uint256 id_) external view returns (uint256)`
- L144: `function currentControlVariable(uint256 id_) external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/interfaces/IBondTeller.sol

구분: test / 정의: IBondTeller

의존 import: `solmate/tokens/ERC20.sol`

- L16: `function purchase( address recipient_, address referrer_, uint256 id_, uint256 amount_, uint256 minAmountOut_ ) external returns (uint256, uint48)`
- L27: `function getFee(address referrer_) external view returns (uint48)`
- L32: `function setProtocolFee(uint48 fee_) external`
- L38: `function setCreateFeeDiscount(uint48 discount_) external`
- L43: `function setReferrerFee(uint48 fee_) external`
- L48: `function claimFees(ERC20[] memory tokens_, address to_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/bonds/lib/ERC1155.sol

구분: test / 정의: ERC1155, ERC1155TokenReceiver

의존 import: 없음

- L44: `function setApprovalForAll(address operator, bool approved) public virtual`
- L50: `function safeTransferFrom( address from, address to, uint256 id, uint256 amount, bytes memory data ) public virtual`
- L73: `function safeBatchTransferFrom( address from, address to, uint256[] memory ids, uint256[] memory amounts, bytes memory data ) public virtual`
- L120: `function balanceOfBatch( address[] memory owners, uint256[] memory ids ) public view virtual returns (uint256[] memory balances)`
- L143: `function supportsInterface(bytes4 interfaceId) public view virtual returns (bool)`
- L154: `function _mint(address to, uint256 id, uint256 amount, bytes memory data) internal`
- L173: `function _batchMint( address to, uint256[] memory ids, uint256[] memory amounts, bytes memory data ) internal`
- L209: `function _batchBurn(address from, uint256[] memory ids, uint256[] memory amounts) internal`
- L227: `function _burn(address from, uint256 id, uint256 amount) internal`
- L237: `function onERC1155Received( address operator, address from, uint256 id, uint256 amount, bytes calldata data ) external returns (bytes4)`
- L245: `function onERC1155BatchReceived( address operator, address from, uint256[] calldata ids, uint256[] calldata amounts, bytes calldata data ) external returns (bytes4)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/larping.sol

구분: test / 정의: larping

의존 import: `forge-std/Vm.sol`

- L14: `function larp(function () external returns(address) f, address returned1) internal`
- L22: `function larpp(function () external payable returns(address) f, address returned1) internal`
- L30: `function larpv(function () external view returns(address) f, address returned1) internal`
- L39: `function larp(function () external returns(bool) f, bool returned1) internal`
- L47: `function larpp(function () external payable returns(bool) f, bool returned1) internal`
- L55: `function larpv(function () external view returns(bool) f, bool returned1) internal`
- L64: `function larp(function () external returns(bytes32) f, bytes32 returned1) internal`
- L72: `function larpp(function () external payable returns(bytes32) f, bytes32 returned1) internal`
- L80: `function larpv(function () external view returns(bytes32) f, bytes32 returned1) internal`
- L89: `function larp(function () external returns(string memory) f, string memory returned1) internal`
- L97: `function larpp(function () external payable returns(string memory) f, string memory returned1) internal`
- L105: `function larpv(function () external view returns(string memory) f, string memory returned1) internal`
- L114: `function larp(function () external returns(uint256) f, uint256 returned1) internal`
- L122: `function larpp(function () external payable returns(uint256) f, uint256 returned1) internal`
- L130: `function larpv(function () external view returns(uint256) f, uint256 returned1) internal`
- L139: `function larp(function () external returns(uint8) f, uint8 returned1) internal`
- L147: `function larpp(function () external payable returns(uint8) f, uint8 returned1) internal`
- L155: `function larpv(function () external view returns(uint8) f, uint8 returned1) internal`
- L164: `function larp(function (address) external returns(bool) f, address addr1, bool returned1) internal`
- L172: `function larpp(function (address) external payable returns(bool) f, address addr1, bool returned1) internal`
- L180: `function larpv(function (address) external view returns(bool) f, address addr1, bool returned1) internal`
- L189: `function larp(function (address) external returns(uint256) f, address addr1, uint256 returned1) internal`
- L197: `function larpp(function (address) external payable returns(uint256) f, address addr1, uint256 returned1) internal`
- L205: `function larpv(function (address) external view returns(uint256) f, address addr1, uint256 returned1) internal`
- L214: `function larp(function (address,address) external returns(uint256) f, address addr1, address addr2, uint256 returned1) internal`
- L222: `function larpp(function (address,address) external payable returns(uint256) f, address addr1, address addr2, uint256 returned1) internal`
- L230: `function larpv(function (address,address) external view returns(uint256) f, address addr1, address addr2, uint256 returned1) internal`
- L239: `function larp(function (address,uint256) external returns(bool) f, address addr1, uint256 num1, bool returned1) internal`
- L247: `function larpp(function (address,uint256) external payable returns(bool) f, address addr1, uint256 num1, bool returned1) internal`
- L255: `function larpv(function (address,uint256) external view returns(bool) f, address addr1, uint256 num1, bool returned1) internal`
- L264: `function larp(function (bytes3,address) external returns(bool) f, bytes3 byt31, address num1, bool returned1) internal`
- L272: `function larpp(function (bytes3,address) external payable returns(bool) f, bytes3 byt31, address num1, bool returned1) internal`
- L280: `function larpv(function (bytes3,address) external view returns(bool) f, bytes3 byt31, address num1, bool returned1) internal`
- L289: `function larp(function (address,address,uint256) external returns(bool) f, address addr1, address addr2, uint256 num1, bool returned1) internal`
- L297: `function larpp(function (address,address,uint256) external payable returns(bool) f, address addr1, address addr2, uint256 num1, bool returned1) internal`
- L305: `function larpv(function (address,address,uint256) external view returns(bool) f, address addr1, address addr2, uint256 num1, bool returned1) internal`
- L314: `function larp(function (address,uint256,uint256) external returns(bool) f, address addr1, uint256 num1, uint256 num2, bool returned1) internal`
- L322: `function larpp(function (address,uint256,uint256) external payable returns(bool) f, address addr1, uint256 num1, uint256 num2, bool returned1) internal`
- L330: `function larpv(function (address,uint256,uint256) external view returns(bool) f, address addr1, uint256 num1, uint256 num2, bool returned1) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/pigeon/layerzero/LayerZeroHelper.sol

구분: test / 정의: ILayerZeroEndpoint, LayerZeroHelper

의존 import: `forge-std/Test.sol`, `forge-std/console.sol`, `./lib/LZPacket.sol`

- L10: `function receivePayload( uint16 _srcChainId, bytes calldata _srcAddress, address _dstAddress, uint64 _nonce, uint256 _gasLimit, bytes calldata _payload ) external`
- L19: `function estimateFees( uint16 _dstChainId, address _userApplication, bytes calldata _payload, bool _payInZRO, bytes calldata _adapterParam ) external returns (uint256 nativeFee, uint256 zroFee)`
- L30: `function help( address endpoint, uint256 gasToSend, uint256 forkId, Vm.Log[] calldata logs ) external`
- L47: `function help( address endpoint, address defaultLibrary, uint256 gasToSend, bytes32 eventSelector, uint256 forkId, Vm.Log[] calldata logs ) external`
- L59: `function helpWithEstimates( address endpoint, uint256 gasToSend, uint256 forkId, Vm.Log[] calldata logs ) external`
- L77: `function helpWithEstimates( address endpoint, address defaultLibrary, uint256 gasToSend, bytes32 eventSelector, uint256 forkId, Vm.Log[] calldata logs ) external`
- L89: `function _help( address endpoint, address defaultLibrary, uint256 gasToSend, bytes32 eventSelector, uint256 forkId, Vm.Log[] memory logs, bool enableEstimates ) internal`
- L119: `function _estimateGas( address endpoint, uint16 destination, address userApplication, bytes memory payload, bool payInZRO, bytes memory adapterParam ) internal returns (uint256 gasEstimate)`
- L137: `function _receivePayload( address endpoint, LayerZeroPacket.Packet memory packet, uint256 gasToSend, bool enableEstimates ) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/pigeon/layerzero/lib/Buffer.sol

구분: test / 정의: Buffer

의존 import: 없음

- L30: `function init(buffer memory buf, uint256 capacity) internal pure returns (buffer memory)`
- L54: `function writeRawBytes( buffer memory buf, uint256 off, bytes memory rawData, uint256 offData, uint256 len ) internal pure returns (buffer memory)`
- L110: `function write( buffer memory buf, uint256 off, bytes memory data, uint256 len ) internal pure returns (buffer memory)`
- L158: `function append(buffer memory buf, bytes memory data) internal pure returns (buffer memory)`
- L162: `function resize(buffer memory buf, uint256 capacity) private pure`
- L168: `function max(uint256 a, uint256 b) private pure returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/pigeon/layerzero/lib/LZPacket.sol

구분: test / 정의: LayerZeroPacket

의존 import: `./Buffer.sol`, `src/test/lib/solady/DynamicBufferLib.sol`

- L23: `function getPacket(bytes memory data) internal pure returns (Packet memory)`
- L61: `function getPacketV2( bytes memory data, uint256 sizeOfSrcAddress, bytes32 ulnAddress ) internal pure returns (LayerZeroPacket.Packet memory)`
- L117: `function getPacketV3( bytes memory data, uint256 sizeOfSrcAddress, bytes32 ulnAddress ) internal pure returns (LayerZeroPacket.Packet memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/quabi/Quabi.sol

구분: test / 정의: Quabi

의존 import: `forge-std/Vm.sol`

- L9: `function jq(string memory query, string memory path) internal returns (bytes[] memory response)`
- L22: `function getPath(string memory contractName) internal returns (string memory path)`
- L66: `function getSelectors(string memory query, string memory path) internal returns (bytes4[] memory)`
- L80: `function getFunctions(string memory contractName) public returns (bytes4[] memory)`
- L87: `function getFunctionsWithModifier(string memory contractName, string memory modifierName) public returns (bytes4[] memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/solady/DynamicBufferLib.sol

구분: test / 정의: DynamicBufferLib

의존 import: 없음

- L24: `function append(DynamicBuffer memory buffer, bytes memory data) internal pure`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/ZuniswapV2Factory.sol

구분: test / 정의: ZuniswapV2Factory

의존 import: `./ZuniswapV2Pair.sol`, `./interfaces/IZuniswapV2Pair.sol`

- L17: `function createPair(address tokenA, address tokenB) public returns (address pair)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/ZuniswapV2Library.sol

구분: test / 정의: ZuniswapV2Library

의존 import: `./interfaces/IZuniswapV2Factory.sol`, `./interfaces/IZuniswapV2Pair.sol`, `./ZuniswapV2Pair.sol`

- L13: `function getReserves( address factoryAddress, address tokenA, address tokenB ) public returns (uint256 reserveA, uint256 reserveB)`
- L25: `function quote( uint256 amountIn, uint256 reserveIn, uint256 reserveOut ) public pure returns (uint256 amountOut)`
- L36: `function sortTokens( address tokenA, address tokenB ) internal pure returns (address token0, address token1)`
- L43: `function pairFor( address factoryAddress, address tokenA, address tokenB ) internal pure returns (address pairAddress)`
- L65: `function getAmountOut( uint256 amountIn, uint256 reserveIn, uint256 reserveOut ) public pure returns (uint256)`
- L80: `function getAmountsOut( address factory, uint256 amountIn, address[] memory path ) public returns (uint256[] memory)`
- L97: `function getAmountIn( uint256 amountOut, uint256 reserveIn, uint256 reserveOut ) public pure returns (uint256)`
- L111: `function getAmountsIn( address factory, uint256 amountOut, address[] memory path ) public returns (uint256[] memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/ZuniswapV2Pair.sol

구분: test / 정의: IERC20, ZuniswapV2Pair

의존 import: `solmate/tokens/ERC20.sol`, `./libraries/Math.sol`, `./libraries/UQ112x112.sol`, `./interfaces/IZuniswapV2Callee.sol`

- L10: `function balanceOf(address) external returns (uint256)`
- L12: `function transfer(address to, uint256 amount) external`
- L56: `constructor() ERC20("ZuniswapV2 Pair", "ZUNIV2", 18)`
- L58: `function initialize(address token0_, address token1_) public`
- L65: `function mint(address to) public returns (uint256 liquidity)`
- L91: `function burn(address to) public returns (uint256 amount0, uint256 amount1)`
- L115: `function swap( uint256 amount0Out, uint256 amount1Out, address to, bytes calldata data ) public nonReentrant`
- L158: `function sync() public`
- L168: `function getReserves() public view returns (uint112, uint112, uint32)`
- L179: `function _update( uint256 balance0, uint256 balance1, uint112 reserve0_, uint112 reserve1_ ) private`
- L207: `function _safeTransfer(address token, address to, uint256 value) private`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/ZuniswapV2Router.sol

구분: test / 정의: ZuniswapV2Router

의존 import: `./interfaces/IZuniswapV2Factory.sol`, `./interfaces/IZuniswapV2Pair.sol`, `./ZuniswapV2Library.sol`

- L17: `constructor(address factoryAddress)`
- L21: `function addLiquidity( address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to ) public returns (uint256 amountA, uint256 amountB, uint256 liquidity)`
- L48: `function removeLiquidity( address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to ) public returns (uint256 amountA, uint256 amountB)`
- L63: `function swapExactTokensForTokens( uint256 amountIn, uint256 amountOutMin, address[] calldata path, address to ) public returns (uint256[] memory amounts)`
- L80: `function swapTokensForExactTokens( uint256 amountOut, uint256 amountInMax, address[] calldata path, address to ) public returns (uint256[] memory amounts)`
- L104: `function _swap(uint256[] memory amounts, address[] memory path, address to_) internal`
- L124: `function _calculateLiquidity( address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin ) internal returns (uint256 amountA, uint256 amountB)`
- L159: `function _safeTransferFrom(address token, address from, address to, uint256 value) private`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/interfaces/IZuniswapV2Callee.sol

구분: test / 정의: IZuniswapV2Callee

의존 import: 없음

- L5: `function zuniswapV2Call( address sender, uint256 amount0Out, uint256 amount1Out, bytes calldata data ) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/interfaces/IZuniswapV2Factory.sol

구분: test / 정의: IZuniswapV2Factory

의존 import: 없음

- L5: `function pairs(address, address) external pure returns (address)`
- L7: `function createPair(address, address) external returns (address)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/interfaces/IZuniswapV2Pair.sol

구분: test / 정의: IZuniswapV2Pair

의존 import: 없음

- L5: `function initialize(address, address) external`
- L7: `function getReserves() external returns (uint112, uint112, uint32)`
- L9: `function mint(address) external returns (uint256)`
- L11: `function burn(address) external returns (uint256, uint256)`
- L13: `function transferFrom(address, address, uint256) external returns (bool)`
- L15: `function swap(uint256, uint256, address, bytes calldata) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/libraries/Math.sol

구분: test / 정의: Math, MathLibrary

의존 import: 없음

- L5: `function min(uint256 a, uint256 b) internal pure returns (uint256)`
- L10: `function sqrt(uint256 y) internal pure returns (uint256 z)`
- L25: `function min(uint256 a, uint256 b) internal pure returns (uint256)`
- L30: `function sqrt(uint256 y) internal pure returns (uint256 z)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/lib/zuniswapv2/libraries/UQ112x112.sol

구분: test / 정의: UQ112x112

의존 import: 없음

- L7: `function encode(uint112 y) internal pure returns (uint224 z)`
- L11: `function uqdiv(uint224 x, uint112 y) internal pure returns (uint224 z)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/libraries/AddressStorageArray.t.sol

구분: test / 정의: AddressStorageArrayTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/libraries/AddressStorageArray.sol`

- L12: `function _expectRevertIndexOutOfBounds(uint256 index_, uint256 length_) internal`
- L29: `function test_insert_noElements_whenIndexGreaterThanLength_reverts(uint256 index_) public`
- L40: `function test_insert_noElements() public`
- L51: `function test_insert_whenIndexGreaterThanLength_reverts(uint256 index_) public`
- L66: `function test_insert_indexZero() public`
- L78: `function test_insert_indexOne() public`
- L90: `function test_insert_indexTwo() public`
- L107: `function test_remove_noElements_whenIndexGreaterThanLength_reverts(uint256 index_) public`
- L119: `function test_remove_whenIndexGreaterThanLength_reverts(uint256 index_) public`
- L135: `function test_remove_indexZero() public`
- L149: `function test_remove_indexOne() public`
- L163: `function test_remove_indexTwo() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/libraries/BytesLib.sol

구분: test / 정의: BytesLib

의존 import: 없음

- L5: `function bytes32ToString(bytes32 value_) internal pure returns (string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/libraries/CloneableReceiptToken.t.sol

구분: test / 정의: CloneableReceiptTokenTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/libraries/CloneableReceiptToken.sol`, `@clones-with-immutable-args-1.1.2/ClonesWithImmutableArgs.sol`, `src/interfaces/IDepositReceiptToken.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@forge-std-1.9.6/StdError.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC20BurnableMintable.sol`, `src/interfaces/IERC6909Wrappable.sol`, `src/test/lib/ERC165.sol`

- L38: `function setUp() public`
- L58: `function _createTokenClone( address owner_, address asset_, uint8 depositPeriod_, address operator_ ) internal returns (CloneableReceiptToken token_)`
- L82: `function assertBalance(address account, uint256 expectedBalance) internal view`
- L86: `function assertTotalSupply(uint256 expectedSupply) internal view`
- L90: `function assertAllowance( address owner_, address spender_, uint256 expectedAllowance_ ) internal view`
- L98: `function assertTokenMetadata( address expectedOwner, address expectedAsset, uint8 expectedDepositPeriod, address expectedOperator ) internal view`
- L137: `function test_mintFor_whenCallerIsOwner() public`
- L147: `function test_mintFor_whenCallerIsNotOwner_reverts(address caller_) public`
- L158: `function test_mintFor_whenMintingToZeroAddress() public`
- L168: `function test_mintFor_whenMintingZeroAmount() public`
- L183: `function test_burnFrom_whenCallerIsOwner_givenSufficientBalance() public givenTokensAreMinted`
- L193: `function test_burnFrom_whenCallerIsNotOwner_reverts( address caller_ ) public givenTokensAreMinted`
- L206: `function test_burnFrom_givenInsufficientBalance_reverts() public`
- L215: `function test_burnFrom_whenBurningZeroAmount() public givenTokensAreMinted`
- L228: `function test_transfer_whenSufficientBalance() public givenTokensAreMinted`
- L239: `function test_transfer_whenInsufficientBalance_reverts() public`
- L248: `function test_transfer_whenTransferringToZeroAddress() public givenTokensAreMinted`
- L260: `function test_transfer_whenTransferringToSelf() public givenTokensAreMinted`
- L272: `function test_approve() public`
- L282: `function test_increaseAllowance() public`
- L295: `function test_decreaseAllowance() public`
- L307: `function test_decreaseAllowance_whenInsufficientAllowance_reverts() public`
- L321: `function test_transferFrom_whenSufficientAllowance() public givenTokensAreMinted givenUserHasApprovedSpender(bob, TRANSFER_AMOUNT)`
- L337: `function test_transferFrom_whenCallerIsNotApprovedSpender_reverts( address caller_ ) public givenTokensAreMinted`
- L351: `function test_transferFrom_whenMaxAllowance() public givenTokensAreMinted givenUserHasMaxApprovedSpender(bob)`
- L367: `function test_transferFrom_whenUnapprovedSpender_reverts() public givenTokensAreMinted`
- L378: `function test_transferFrom_whenTransferringWithAllowance() public givenTokensAreMinted givenUserHasApprovedSpender(alice, TRANSFER_AMOUNT)`
- L394: `function test_transferFrom_whenTransferringWithoutAllowance_reverts() public givenTokensAreMinted`
- L407: `function test_maxAllowanceBehavior() public givenTokensAreMinted`
- L425: `function test_multipleOperationsInSequence() public givenTokensAreMinted`
- L449: `function test_fuzz_mintFor(uint256 amount_) public`
- L459: `function test_fuzz_transfer(uint256 amount_) public givenTokensAreMinted`
- L470: `function test_fuzz_approve(uint256 amount_) public`
- L478: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/libraries/CompoundedInterest.t.sol

구분: test / 정의: CompoundedInterestTest

의존 import: `forge-std/Test.sol`, `libraries/CompoundedInterest.sol`

- L34: `function test_compound_zeroPct_dayOne() public view`
- L42: `function test_compound_zeroPct_dayThirty() public view`
- L50: `function test_compound_zeroPct_yearOne() public view`
- L59: `function test_compound_onePct_dayOne() public view`
- L67: `function test_compound_onePct_dayThirty() public view`
- L75: `function test_compound_onePct_yearOne() public view`
- L84: `function test_compound_fivePct_dayOne() public view`
- L92: `function test_compound_fivePct_dayThirty() public view`
- L100: `function test_compound_fivePct_yearOne() public view`
- L109: `function test_compound_yenPct_dayOne() public view`
- L117: `function test_compound_yenPct_dayThirty() public view`
- L125: `function test_compound_yenPct_yearOne() public view`
- L133: `function test_compound_zeroPrincipal() public view`
- L141: `function test_compound_zeroDays() public view`
- L151: `function test_compute_maxPrincipal_expectOverflow() public`
- L157: `function test_compute_maxRate_expectInputTooBig() public`
- L163: `function test_compute_maxDays_expectInputTooBig() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/libraries/ERC6909Wrappable.t.sol

구분: test / 정의: ERC6909WrappableTest

의존 import: `@forge-std-1.9.6/Test.sol`, `../mocks/MockERC6909Wrappable.sol`, `src/libraries/CloneableReceiptToken.sol`, `@openzeppelin-5.3.0/token/ERC6909/draft-ERC6909.sol`, `src/interfaces/IERC6909Wrappable.sol`, `@forge-std-1.9.6/StdError.sol`, `src/interfaces/IERC20.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@openzeppelin-5.3.0/interfaces/draft-IERC6909.sol`, `src/interfaces/IERC4626.sol`

- L28: `function setUp() public`
- L47: `function assertERC20Balance(address account, uint256 expectedBalance) internal view`
- L56: `function assertERC6909Balance(address account, uint256 expectedBalance) internal view`
- L60: `function assertERC20TotalSupply(uint256 expectedSupply) internal view`
- L69: `function assertERC6909TotalSupply(uint256 expectedSupply) internal view`
- L73: `function assertWrappedTokenExists(bool shouldExist) internal view`
- L82: `function assertERC6909Allowance(address owner_, uint256 expectedAllowance_) internal view`
- L90: `function assertERC20Allowance(address owner_, uint256 expectedAllowance_) internal view`
- L99: `function assertTokens(uint256 expectedTokenId, address expectedWrappedToken) internal view`
- L148: `function _expectRevertInsufficientAllowance( address spender_, uint256 currentAllowance_, uint256 amount_, uint256 tokenId_ ) internal`
- L175: `function test_metadata() public givenERC20TokenExists`
- L201: `function test_mint_whenAmountIsZero_reverts() public`
- L214: `function test_mint_whenShouldWrapIsTrue_givenERC20TokenHasNotBeenCreated() public`
- L233: `function test_mint_whenShouldWrapIsTrue_givenERC20TokenExists() public givenERC20TokenExists`
- L253: `function test_mint_whenShouldWrapIsFalse() public`
- L270: `function test_burn_whenAmountIsZero_reverts() public`
- L280: `function test_burn_whenWrappedIsTrue_givenOwnerHasNotApproved_reverts() public givenERC20TokenExists givenRecipientHasERC20Tokens`
- L293: `function test_burn_whenWrappedIsTrue_givenCallerIsNotApprovedSpender_reverts() public givenERC20TokenExists givenRecipientHasERC20Tokens givenRecipientHasApprovedERC6909TokenSpending`
- L307: `function test_burn_whenWrappedIsTrue_givenRecipientHasInsufficientERC20Tokens_reverts() public givenERC20TokenExists givenRecipientHasApprovedERC6909TokenSpending`
- L321: `function test_burn_whenWrappedIsTrue_givenOwnerHasApproved( uint256 amount_ ) public givenERC20TokenExists givenRecipientHasERC20Tokens givenRecipientHasApprovedERC6909TokenSpending`
- L348: `function test_burn_whenWrappedIsTrue_whenCallerIsOwner() public givenERC20TokenExists givenRecipientHasERC20Tokens`
- L369: `function test_burn_whenWrappedIsFalse_givenRecipientHasNotApproved_reverts() public givenERC20TokenExists givenRecipientHasERC6909Tokens`
- L382: `function test_burn_whenWrappedIsFalse_givenRecipientHasInsufficientERC6909Tokens_reverts() public givenERC20TokenExists givenRecipientHasApprovedERC6909TokenSpending`
- L403: `function test_burn_whenWrappedIsFalse_givenRecipientHasApproved( uint256 amount_ ) public givenRecipientHasERC6909Tokens givenRecipientHasApprovedERC6909TokenSpending`
- L421: `function test_burn_whenWrappedIsFalse_whenCallerIsOwner() public givenRecipientHasERC6909Tokens`
- L437: `function test_wrap_whenAmountIsZero_reverts() public`
- L448: `function test_wrap_whenTokenIdIsInvalid_reverts() public givenERC20TokenExists givenRecipientHasERC6909Tokens givenRecipientHasApprovedERC6909TokenSpending`
- L464: `function test_wrap_givenOwnerHasInsufficientERC6909Tokens_reverts() public givenERC20TokenExists`
- L484: `function test_wrap_differentCaller_reverts( address caller_ ) public givenERC20TokenExists givenRecipientHasERC6909Tokens`
- L510: `function test_wrap_givenERC20TokenHasNotBeenCreated() public givenRecipientHasERC6909Tokens`
- L531: `function test_wrap_givenERC20TokenExists() public givenERC20TokenExists givenRecipientHasERC6909Tokens`
- L555: `function test_unwrap_whenAmountIsZero_reverts() public`
- L566: `function test_unwrap_whenTokenIdIsInvalid_reverts() public`
- L577: `function test_unwrap_givenOwnerHasInsufficientERC20Tokens_reverts() public givenERC20TokenExists`
- L589: `function test_unwrap_differentCaller_reverts( address caller_ ) public givenERC20TokenExists givenRecipientHasERC20Tokens givenRecipientHasApprovedERC6909TokenSpending`
- L609: `function test_unwrap() public givenERC20TokenExists givenRecipientHasERC20Tokens`
- L629: `function test_getWrappableTokens_noTokens() public`
- L637: `function test_getWrappableTokens_givenMultipleTokens() public`
- L666: `function test_transfer_whenTransferringToSelf_ERC6909() public givenRecipientHasERC6909Tokens`
- L680: `function test_transferFrom_whenTransferringToSelf_ERC6909() public givenRecipientHasERC6909Tokens givenRecipientHasApprovedERC6909TokenSpending`
- L701: `function test_transfer_whenTransferringToSelf_ERC20() public givenERC20TokenExists givenRecipientHasERC20Tokens`
- L724: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/libraries/SafeCast.t.sol

구분: test / 정의: SafeCastTest

의존 import: `forge-std/Test.sol`, `libraries/SafeCast.sol`

- L8: `function test_encodeUInt128_success() public pure`
- L14: `function test_encodeUInt128_failure() public`
- L20: `function test_encodeUInt112_success() public pure`
- L26: `function test_encodeUInt112_failure() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/libraries/TimestampLinkedList.t.sol

구분: test / 정의: TimestampLinkedListTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/libraries/TimestampLinkedList.sol`

- L13: `function setUp() public`
- L19: `function test_emptyList_isEmpty() public view`
- L23: `function test_emptyList_getHead() public view`
- L27: `function test_emptyList_length() public view`
- L31: `function test_emptyList_contains() public view`
- L36: `function test_emptyList_findLastBefore() public view`
- L41: `function test_emptyList_findFirstAfter() public view`
- L46: `function test_emptyList_toArray() public view`
- L51: `function test_emptyList_getPrevious() public view`
- L57: `function test_singleElement_add() public`
- L67: `function test_singleElement_findLastBefore() public`
- L75: `function test_singleElement_findFirstAfter() public`
- L83: `function test_singleElement_toArray() public`
- L93: `function test_multipleElements_addAscending() public`
- L107: `function test_multipleElements_addAscending_toArray() public`
- L121: `function test_multipleElements_addDescending() public`
- L137: `function test_multipleElements_addMixed() public`
- L158: `function test_duplicateAdd_noOp() public`
- L175: `function test_zeroTimestamp_contains() public`
- L184: `function test_maxUint48() public`
- L194: `function test_minZero_reverts() public`
- L208: `function test_findLastBefore_comprehensive() public`
- L232: `function test_findFirstAfter_comprehensive() public`
- L257: `function test_chainIntegrity_afterMixedInsertions() public`
- L290: `function testFuzz_addAndFind(uint48[] calldata timestamps) public`
- L332: `function testFuzz_findLastBefore(uint48 target, uint48[] calldata timestamps) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/AuraMocks.sol

구분: test / 정의: IRewards, MockAuraBooster, MockAuraRewardPool, MockAuraMiningLib, MockAuraStashToken, MockAuraVirtualRewardPool

의존 import: `policies/BoostedLiquidity/interfaces/IAura.sol`, `solmate/test/utils/mocks/MockERC20.sol`

- L9: `function deposits() external view returns (address)`
- L11: `function getReward(address) external`
- L13: `function stake(address, uint256) external`
- L15: `function rewardToken() external view returns (address)`
- L17: `function rewardRate() external view returns (uint256)`
- L23: `constructor(address pool_)`
- L27: `function deposit(uint256 pid_, uint256 amount_, bool) external returns (bool)`
- L39: `function addPool(address pool_) external`
- L60: `constructor(address depositToken_, address reward_, address aura_)`
- L66: `function deposit(uint256 assets_, address receiver_) external`
- L76: `function getReward(address account_, bool claimExtras_) public`
- L90: `function withdrawAndUnwrap(uint256 amount_, bool claim_) external returns (bool)`
- L99: `function earned(address account_) external view returns (uint256)`
- L104: `function addExtraReward(address reward_) external`
- L109: `function setRewardRate(uint256 rate_) external`
- L115: `constructor()`
- L117: `function convertCrvToCvx(uint256 amount_) external pure returns (uint256)`
- L126: `constructor( string memory name_, string memory symbol_, uint8 decimals_, address baseToken_ ) MockERC20(name_, symbol_, decimals_)`
- L140: `constructor(address depositToken_, address rewardToken_)`
- L145: `function deposits() external view override returns (address)`
- L149: `function getReward(address account_) external override`
- L155: `function stake(address, uint256) external override`
- L159: `function rewardToken() external view override returns (address)`
- L163: `function rewardRate() external pure override returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/BalancerMocks.sol

구분: test / 정의: MockVault, MockBalancerVault, MockBalancerPool

의존 import: `solmate/test/utils/mocks/MockERC20.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`

- L15: `constructor(address bpt_, address token0_, address token1_)`
- L21: `function joinPool( bytes32, address sender, address recipient, JoinPoolRequest calldata request ) external virtual`
- L32: `function exitPool( bytes32, address sender, address recipient, ExitPoolRequest calldata request ) external virtual`
- L50: `function getPoolTokens( bytes32 ) external view returns (address[] memory, uint256[] memory, uint256)`
- L64: `function setPoolAmounts(uint256 token0Amount_, uint256 token1Amount_) external`
- L74: `constructor( address bpt_, address token0_, address token1_, uint256 bptMultiplier_ ) MockVault(bpt_, token0_, token1_)`
- L85: `function _calculateBptOut( uint256 token0Amount_, uint256 token1Amount_ ) internal view returns (uint256)`
- L92: `function joinPool( bytes32, address sender, address recipient, JoinPoolRequest calldata request ) external override`
- L103: `function exitPool( bytes32, address sender, address recipient, ExitPoolRequest calldata request ) external override`
- L124: `constructor() MockERC20("Mock Balancer Pool", "BPT", 18)`
- L126: `function getPoolId() external pure returns (bytes32)`
- L130: `function setTotalSupply(uint256 totalSupply_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/Faucet.sol

구분: test / 정의: Faucet

의존 import: `libraries/TransferHelper.sol`, `solmate/tokens/ERC20.sol`, `solmate/utils/ReentrancyGuard.sol`

- L35: `constructor( address admin_, ERC20 ohm_, ERC20 reserve_, uint256 ethDrip_, uint256 ohmDrip_, uint256 reserveDrip_, uint256 dripInterval_ )`
- L56: `function drip(Asset asset_) public nonReentrant`
- L71: `function dripTestAmounts() external`
- L77: `receive() external payable`
- L81: `function withdrawAll(address to_, Asset asset_) external`
- L92: `function setDripInterval(uint256 interval_) external`
- L98: `function setDripAmount(Asset asset_, uint256 amount_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/KernelTestMocks.sol

구분: test / 정의: MockPolicy, MockModule, UpgradedMockModule, UpgradedMockModuleNewMajor, MockPolicyUpgradedModule, InvalidMockModule

의존 import: `src/Kernel.sol`

- L9: `constructor(Kernel kernel_) Policy(kernel_)`
- L11: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L25: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L30: `function callPublicFunction() external`
- L34: `function callPermissionedFunction() external`
- L40: `constructor(Kernel kernel_) Module(kernel_)`
- L45: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L49: `function KEYCODE() public pure override returns (Keycode)`
- L53: `function publicCall() public`
- L57: `function permissionedCall() public permissioned`
- L67: `constructor(Kernel kernel_, MockModule oldModule_) Module(kernel_)`
- L71: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L75: `function KEYCODE() public pure override returns (Keycode)`
- L79: `function INIT() public override onlyKernel`
- L83: `function publicCall() public`
- L87: `function permissionedCall() public permissioned`
- L97: `constructor(Kernel kernel_, MockModule oldModule_) Module(kernel_)`
- L101: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L105: `function KEYCODE() public pure override returns (Keycode)`
- L109: `function INIT() public override onlyKernel`
- L113: `function publicCall() public`
- L117: `function permissionedCall() public permissioned`
- L125: `constructor(Kernel kernel_) Policy(kernel_)`
- L127: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L141: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L146: `function callPublicFunction() external`
- L150: `function callPermissionedFunction() external`
- L156: `constructor(Kernel kernel_) Module(kernel_)`
- L161: `function KEYCODE() public pure override returns (Keycode)`
- L165: `function INIT() public override onlyKernel`
- L167: `function publicCall() public`
- L171: `function permissionedCall() public permissioned`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockAggregator.sol

구분: test / 정의: MockAggregator

의존 import: `interfaces/IBondAggregator.sol`, `interfaces/IBondAuctioneer.sol`, `interfaces/IBondTeller.sol`

- L12: `constructor(address auctioneer_, address teller_)`
- L19: `function getAuctioneer(uint256 id_) external view returns (IBondAuctioneer)`
- L23: `function getTeller(uint256 id_) external view returns (IBondTeller)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockCallbackLender.sol

구분: test / 정의: MockLender

의존 import: `src/external/cooler/CoolerCallback.sol`, `src/external/cooler/Cooler.sol`

- L8: `constructor(address coolerFactory_) CoolerCallback(coolerFactory_)`
- L11: `function _onRepay(uint256 loanID_, uint256 principle_, uint256 interest_) internal override`
- L16: `function _onDefault( uint256 loanID_, uint256 principle_, uint256 interestDue_, uint256 collateral_ ) internal override`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockClearinghouse.sol

구분: test / 정의: MockClearinghouse

의존 import: `solmate/tokens/ERC20.sol`, `solmate/mixins/ERC4626.sol`

- L14: `constructor(address _reserve, address _wrappedReserve)`
- L19: `function setPrincipalReceivables(uint256 _principalReceivables) external`
- L23: `function withdrawReserve(uint256 _amount) external`
- L27: `function withdrawWrappedReserve(uint256 _amount) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockContractRegistryPolicy.sol

구분: test / 정의: MockContractRegistryPolicy, MockImmutableContractRegistryPolicy

의존 import: `src/Kernel.sol`, `src/modules/RGSTY/RGSTY.v1.sol`

- L12: `constructor(Kernel kernel_) Policy(kernel_)`
- L14: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L28: `function requestPermissions() external pure override returns (Permissions[] memory requests)`
- L40: `constructor(Kernel kernel_) Policy(kernel_)`
- L42: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L56: `function requestPermissions() external pure override returns (Permissions[] memory requests)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockConvertibleDepositAuctioneer.sol

구분: test / 정의: MockConvertibleDepositAuctioneer

의존 import: `src/Kernel.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/utils/PolicyEnabler.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/interfaces/IERC20.sol`, `@openzeppelin-4.8.0/token/ERC721/ERC721.sol`

- L41: `constructor(Kernel kernel_, address depositManager_, address depositAsset_) Policy(kernel_)`
- L46: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L55: `function requestPermissions() external view override returns (Permissions[] memory permissions)`
- L62: `function bid( uint8 depositPeriod_, uint256 depositAmount_, uint256 minOhmOut_, bool, bool ) external override returns (uint256 ohmOut, uint256 positionId, uint256 receiptTokenId, uint256 actualAmount)`
- L114: `function previewBid( uint8, uint256 depositAmount_ ) external view override returns (uint256 ohmOut)`
- L123: `function getPreviousTick(uint8) external view override returns (Tick memory tick)`
- L127: `function getCurrentTick(uint8) external view override returns (Tick memory tick)`
- L131: `function getCurrentTickSize() external view override returns (uint256)`
- L135: `function getAuctionParameters() external view override returns (AuctionParameters memory auctionParameters)`
- L148: `function isAuctionActive() external view override returns (bool)`
- L152: `function getDayState() external view override returns (Day memory day)`
- L154: `function setAuctionParameters( uint256 newTarget, uint256 newSize, uint256 newMinPrice ) external override`
- L171: `function setAuctionResults(int256[] memory results) external`
- L175: `function setTickStep(uint24 newStep) external override`
- L177: `function getTickStep() external view override returns (uint24)`
- L179: `function getAuctionTrackingPeriod() external view override returns (uint8)`
- L181: `function getAuctionResults() external view override returns (int256[] memory)`
- L185: `function getAuctionResultsNextIndex() external view override returns (uint8)`
- L187: `function setAuctionTrackingPeriod(uint8 newPeriod) external override`
- L189: `function enableDepositPeriod(uint8 depositPeriod_) external override`
- L191: `function disableDepositPeriod(uint8 depositPeriod_) external override`
- L193: `function getDepositAsset() external view override returns (IERC20)`
- L197: `function getDepositPeriods() external view override returns (uint8[] memory)`
- L201: `function isDepositPeriodEnabled( uint8 depositPeriod_ ) external view override returns (bool, bool)`
- L208: `function getDepositPeriodsCount() external view override returns (uint256)`
- L212: `function getMinimumBid() external view override returns (uint256)`
- L216: `function setMinimumBid(uint256 newMinimumBid) external override`
- L220: `function getTickSizeBase() external view override returns (uint256)`
- L224: `function setTickSizeBase(uint256 newBase) external override`
- L231: `function setMockPrice(uint256 price_) external`
- L236: `function setDepositPeriodEnabled(uint8 period_, bool enabled_) external`
- L258: `function setReceiptToken(uint8 period_, address receiptToken_) external`
- L263: `function setPositionNFT(address positionNFT_) external`
- L267: `function setActualAmountDifference(uint256 difference_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockDaiUsds.sol

구분: test / 정의: MockDaiUsds

의존 import: `solmate/test/utils/mocks/MockERC20.sol`, `policies/ReserveMigrator.sol`

- L13: `constructor(MockERC20 dai_, MockERC20 usds_)`
- L18: `function daiToUsds(address usr, uint256 wad) external override`
- L26: `function usdsToDai(address usr, uint256 wad) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockDepositManager.sol

구분: test / 정의: MockDepositManager

의존 import: `src/Kernel.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`

- L15: `constructor(Kernel kernel_, address asset_)`
- L20: `function configureDependencies() external returns (Keycode[] memory dependencies)`
- L22: `function requestPermissions() external returns (Permissions[] memory permissions)`
- L26: `function deposit( DepositParams calldata params ) external override returns (uint256 receiptTokenId, uint256 actualAmount)`
- L33: `function withdraw( WithdrawParams calldata params ) external override returns (uint256 actualAmount)`
- L40: `function maxClaimYield(IERC20, address) external pure override returns (uint256)`
- L44: `function claimYield(IERC20, address, uint256) external pure override returns (uint256)`
- L48: `function getOperatorLiabilities(IERC20, address) external pure override returns (uint256)`
- L54: `function borrowingWithdraw( BorrowingWithdrawParams calldata ) external pure override returns (uint256)`
- L60: `function borrowingRepay( BorrowingRepayParams calldata ) external pure override returns (uint256)`
- L66: `function borrowingDefault(BorrowingDefaultParams calldata) external pure override`
- L68: `function getBorrowedAmount(IERC20, address) external pure override returns (uint256)`
- L72: `function getBorrowingCapacity(IERC20, address) external pure override returns (uint256)`
- L78: `function setOperatorName(address, string calldata) external pure override`
- L80: `function getOperatorName(address) external pure override returns (string memory)`
- L86: `function addAsset(IERC20, IERC4626, uint256, uint256) external pure override`
- L88: `function setAssetDepositCap(IERC20, uint256) external pure override`
- L90: `function setAssetMinimumDeposit(IERC20, uint256) external pure override`
- L92: `function addAssetPeriod(IERC20, uint8, address) external pure override returns (uint256)`
- L96: `function disableAssetPeriod(IERC20, uint8, address) external pure override`
- L98: `function enableAssetPeriod(IERC20, uint8, address) external pure override`
- L100: `function getAssetPeriod( IERC20, uint8, address ) external pure override returns (AssetPeriod memory)`
- L108: `function getAssetPeriod(uint256) external pure override returns (AssetPeriod memory)`
- L112: `function isAssetPeriod( IERC20, uint8, address ) external pure override returns (AssetPeriodStatus memory)`
- L120: `function getAssetPeriods() external pure override returns (AssetPeriod[] memory)`
- L126: `function getReceiptTokenId(IERC20, uint8, address) external pure override returns (uint256)`
- L130: `function getReceiptToken( IERC20, uint8, address ) external pure override returns (uint256, address)`
- L138: `function getReceiptTokenManager() external pure override returns (IReceiptTokenManager)`
- L142: `function getReceiptTokenIds() external pure override returns (uint256[] memory)`
- L148: `function getOperatorAssets(IERC20, address) external pure override returns (uint256, uint256)`
- L152: `function getAssetConfiguration( IERC20 ) external pure override returns (AssetConfiguration memory)`
- L158: `function getConfiguredAssets() external pure override returns (IERC20[] memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockERC20FeeOnTransfer.sol

구분: test / 정의: MockERC20FeeOnTransfer

의존 import: `solmate/test/utils/mocks/MockERC20.sol`

- L12: `constructor( string memory name, string memory symbol, address feeRecipient_ ) MockERC20(name, symbol, 18)`
- L20: `function transfer(address to, uint256 value) public override returns (bool)`
- L33: `function transferFrom(address from, address to, uint256 value) public override returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockERC6909Wrappable.sol

구분: test / 정의: MockERC6909Wrappable

의존 import: `src/libraries/ERC6909Wrappable.sol`

- L7: `constructor(address erc20Implementation_) ERC6909Wrappable(erc20Implementation_)`
- L9: `function setTokenMetadata( uint256 tokenId_, string memory name_, string memory symbol_, uint8 decimals_, bytes memory additionalMetadata_ ) external`
- L19: `function createWrappedToken(uint256 tokenId_) external returns (address)`
- L23: `function mint(address to_, uint256 tokenId_, uint256 amount_, bool shouldWrap_) external`
- L27: `function burn(address from_, uint256 tokenId_, uint256 amount_, bool wrapped_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockEasyAuction.sol

구분: test / 정의: MockEasyAuction

의존 import: `solmate/tokens/ERC20.sol`

- L23: `constructor()`
- L25: `function initiateAuction( ERC20 tokenToSell, ERC20 biddingToken, uint256 lastCancellation, uint256 auctionEnd, uint96 auctionAmount, uint96 minimumTotalPurchased, uint256 minimumPurchaseAmount, uint256 minFundingThreshold, bool isAtomicClosureAllowed, address accessManager, bytes calldata accessManagerData ) external returns (uint256)`
- L55: `function settleAuction(uint256 auctionId) external returns (bytes32)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockEmissionManager.sol

구분: test / 정의: MockEmissionManager

의존 import: `src/policies/interfaces/IEmissionManager.sol`, `src/interfaces/IPeriodicTask.sol`

- L13: `constructor()`
- L15: `function execute() external override`
- L21: `function supportsInterface(bytes4 interfaceId) external pure override returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockFixedExpirySDA.sol

구분: test / 정의: MockFixedExpirySDA

의존 import: `solmate/test/utils/mocks/MockERC20.sol`

- L47: `constructor()`
- L51: `function createMarket(bytes calldata params_) external returns (uint256)`
- L75: `function closeMarket(uint256 id_) external`
- L81: `function getMarketInfoForPurchase( uint256 id_ ) external view returns ( address owner, address callbackAddr, MockERC20 payoutToken, MockERC20 quoteToken, uint48 vesting, uint256 maxPayout )`
- L106: `function isLive(uint256 id_) public view returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockFixedExpiryTeller.sol

구분: test / 정의: MockFixedExpiryTeller

의존 import: `solmate/test/utils/mocks/MockERC20.sol`

- L9: `constructor()`
- L15: `function create( MockERC20 underlying_, uint48 expiry_, uint256 amount_ ) external returns (MockERC20, uint256)`
- L27: `function deploy(MockERC20 underlying_, uint48 expiry_) external returns (MockERC20)`
- L33: `function getBondTokenForMarket(uint256 id_) external view returns (MockERC20)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockFlashloanLender.sol

구분: test / 정의: MockFlashloanLender

의존 import: `src/interfaces/maker-dao/IERC3156FlashLender.sol`, `src/interfaces/maker-dao/IERC3156FlashBorrower.sol`, `solmate/tokens/ERC20.sol`, `forge-std/console2.sol`

- L17: `constructor(uint16 feePercent_, address token_)`
- L22: `function setFeePercent(uint16 feePercent_) external`
- L26: `function maxFlashLoan(address token_) external view override returns (uint256)`
- L32: `function _flashFee(uint256 amount) internal view returns (uint256)`
- L36: `function flashFee(address token_, uint256 amount) external view override returns (uint256)`
- L42: `function flashLoan( IERC3156FlashBorrower receiver_, address token_, uint256 amount_, bytes calldata data_ ) external override returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockGenesisClaim.sol

구분: test / 정의: MockGenesisClaim

의존 import: `policies/interfaces/IPOLY.sol`

- L9: `constructor()`
- L11: `function setTerms( address account_, uint256 percent_, uint256 claimed_, uint256 gClaimed_, uint256 max_ ) external`
- L21: `function terms(address account_) external view returns (IPOLY.GenesisTerm memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockGohm.sol

구분: test / 정의: IDelegate, MockGohm

의존 import: `solmate/test/utils/mocks/MockERC20.sol`

- L7: `function delegate(address) external`
- L9: `function delegates(address) external view returns (address)`
- L25: `constructor( string memory name_, string memory symbol_, uint8 decimals_ ) MockERC20(name_, symbol_, decimals_)`
- L31: `function delegate(address delegatee_) public`
- L37: `function setIndex(uint256 index_) external`
- L44: `function balanceFrom(uint256 amount_) public view returns (uint256)`
- L51: `function balanceTo(uint256 amount_) public view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockInvalidModule.sol

구분: test / 정의: MockInvalidModule

의존 import: `src/Kernel.sol`

- L7: `constructor(Kernel kernel_) Module(kernel_)`
- L9: `function KEYCODE() public pure override returns (Keycode)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockLegacyAuthority.sol

구분: test / 정의: MockLegacyAuthority, MockLegacyAuthorityV2

의존 import: `src/external/OlympusERC20.sol`

- L9: `constructor(address kernel_)`
- L13: `function governor() external view returns (address)`
- L17: `function guardian() external view returns (address)`
- L21: `function policy() external view returns (address)`
- L25: `function vault() external view returns (address)`
- L36: `constructor(address governor_, address guardian_, address policy_, address vault_)`
- L43: `function governor() external view returns (address)`
- L47: `function guardian() external view returns (address)`
- L51: `function policy() external view returns (address)`
- L55: `function vault() external view returns (address)`
- L59: `function setVault(address newVault_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockLegacyInverseBondDepo.sol

구분: test / 정의: IAuthority, MockLegacyInverseBondDepo

의존 import: `solmate/test/utils/mocks/MockERC20.sol`

- L7: `function governor() external view returns (address)`
- L9: `function policy() external view returns (address)`
- L18: `constructor(address authority_, address ohm_)`
- L23: `function burn() external`
- L30: `function setAuthority(address authority_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockModuleWriter.sol

구분: test / 정의: MockModuleWriter

의존 import: `src/Kernel.sol`

- L13: `constructor(Kernel kernel_, Module module_, Permissions[] memory requests_) Policy(kernel_)`
- L22: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L24: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L39: `fallback(bytes calldata input) external returns (bytes memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockOhm.sol

구분: test / 정의: MockOhm

의존 import: `solmate/tokens/ERC20.sol`

- L7: `constructor( string memory _name, string memory _symbol, uint8 _decimals ) ERC20(_name, _symbol, _decimals)`
- L13: `function mint(address to, uint256 value) public virtual`
- L17: `function burn(uint256 value) public virtual`
- L21: `function burnFrom(address from, uint256 value) public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockOperator.sol

구분: test / 정의: MockOperator

의존 import: `src/Kernel.sol`

- L14: `constructor(Kernel kernel_, address ohm_) Policy(kernel_)`
- L20: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L22: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L25: `function operate() external view`
- L29: `function setResult(bool result_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockPrice.sol

구분: test / 정의: MockPrice

의존 import: `solmate/test/utils/mocks/MockERC20.sol`, `src/Kernel.sol`

- L22: `constructor( Kernel kernel_, uint48 observationFrequency_, uint256 minimumTargetPrice_ ) Module(kernel_)`
- L33: `function KEYCODE() public pure override returns (Keycode)`
- L37: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L42: `function updateMovingAverage() external view`
- L46: `function setResult(bool result_) external`
- L51: `function initialize( uint256[] memory startObservations_, uint48 lastObservationTime_ ) external`
- L56: `function changeMovingAverageDuration(uint48 movingAverageDuration_) external`
- L58: `function changeObservationFrequency(uint48 observationFrequency_) external`
- L63: `function getMovingAverage() external view returns (uint256)`
- L67: `function getTargetPrice() external view returns (uint256)`
- L71: `function getLastPrice() external view returns (uint256)`
- L75: `function getCurrentPrice() external view returns (uint256)`
- L80: `function setMovingAverage(uint256 movingAverage_) external`
- L84: `function setLastPrice(uint256 lastPrice_) external`
- L88: `function setCurrentPrice(uint256 currentPrice_) external`
- L92: `function setDecimals(uint8 decimals_) external`
- L96: `function setLastTime(uint48 lastObservationTime_) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockPriceFeed.sol

구분: test / 정의: MockPriceFeed

의존 import: `interfaces/AggregatorV2V3Interface.sol`

- L13: `function setLatestAnswer(int256 answer) public`
- L17: `function latestAnswer() public view override returns (int256)`
- L21: `function setDecimals(uint8 decimals_) public`
- L25: `function decimals() external view override returns (uint8)`
- L29: `function setTimestamp(uint256 timestamp_) public`
- L33: `function latestTimestamp() external view override returns (uint256)`
- L37: `function setRoundId(uint80 roundId_) public`
- L41: `function latestRound() external view override returns (uint256)`
- L45: `function setAnsweredInRound(uint80 answeredInRound_) public`
- L49: `function latestAnsweredInRound() external view returns (uint256)`
- L53: `function latestRoundData() external view override returns ( uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound )`
- L70: `function getAnswer(uint256 roundId) external view override returns (int256)`
- L72: `function getTimestamp(uint256 roundId) external view override returns (uint256)`
- L74: `function description() external view override returns (string memory)`
- L76: `function version() external view override returns (uint256)`
- L81: `function getRoundData( uint80 _roundId ) external view override returns ( uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockPriceFeedOwned.sol

구분: test / 정의: MockPriceFeedOwned

의존 import: `interfaces/AggregatorV2V3Interface.sol`, `@solmate-6.2.0/auth/Owned.sol`

- L15: `constructor() Owned(msg.sender)`
- L17: `function setLatestAnswer(int256 answer) public onlyOwner`
- L21: `function latestAnswer() public view override returns (int256)`
- L25: `function setDecimals(uint8 decimals_) public onlyOwner`
- L29: `function decimals() external view override returns (uint8)`
- L33: `function setTimestamp(uint256 timestamp_) public onlyOwner`
- L37: `function latestTimestamp() external view override returns (uint256)`
- L41: `function setRoundId(uint80 roundId_) public onlyOwner`
- L45: `function latestRound() external view override returns (uint256)`
- L49: `function setAnsweredInRound(uint80 answeredInRound_) public onlyOwner`
- L53: `function latestAnsweredInRound() external view returns (uint256)`
- L57: `function latestRoundData() external view override returns ( uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound )`
- L72: `function description() external view override returns (string memory)`
- L76: `function setDescription(string memory description_) public onlyOwner`
- L82: `function getAnswer(uint256 roundId) external view override returns (int256)`
- L84: `function getTimestamp(uint256 roundId) external view override returns (uint256)`
- L86: `function version() external view override returns (uint256)`
- L91: `function getRoundData( uint80 roundId_ ) external view override returns ( uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockReserveMigrator.sol

구분: test / 정의: MockReserveMigrator

의존 import: `../../policies/interfaces/IReserveMigrator.sol`

- L7: `constructor()`
- L9: `function migrate() external override`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockStaking.sol

구분: test / 정의: MockStaking

의존 import: 없음

- L5: `function unstake(address, uint256 amount, bool, bool) external pure returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockStakingForZD.sol

구분: test / 정의: MockStakingZD

의존 import: `interfaces/IStaking.sol`, `policies/Distributor/ZeroDistributor.sol`

- L11: `constructor(uint256 _epochLength, uint256 _firstEpochNumber, uint256 _firstEpochTime)`
- L20: `function rebase() public returns (uint256)`
- L34: `function unstake(address, uint256, bool trigger_, bool) external returns (uint256 bounty)`
- L38: `function stake(address, uint256, bool, bool) external pure returns (uint256)`
- L42: `function setDistributor(address _distributor) external`
- L46: `function secondsToNextEpoch() external view returns (uint256)`
- L50: `function OHM() external view returns (address)`
- L52: `function sOHM() external view returns (address)`
- L54: `function gOHM() external view returns (address)`
- L56: `function index() external view returns (uint256)`
- L58: `function supplyInWarmup() external view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockStakingReal.sol

구분: test / 정의: MockStakingReal

의존 import: `src/interfaces/IgOHM.sol`, `@openzeppelin/contracts/interfaces/IERC20.sol`, `@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol`

- L14: `constructor(address ohm_, address gohm_)`
- L27: `function unstake( address _to, uint256 _amount, bool _trigger, bool _rebasing ) external returns (uint256 amount_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockUniV2Pair.sol

구분: test / 정의: MockUniV2Pair

의존 import: `solmate/test/utils/mocks/MockERC20.sol`

- L14: `constructor(address token0_, address token1_)`
- L20: `function getReserves() external view returns (uint112 reserve0_, uint112 reserve1_, uint32 blockTimestampLast_)`
- L30: `function sync() external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockValidModule.sol

구분: test / 정의: MockValidModule

의존 import: `src/Kernel.sol`

- L9: `constructor(Kernel kernel_) Module(kernel_)`
- L11: `function KEYCODE() public pure override returns (Keycode)`
- L15: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L19: `function permissionedCall() external permissioned`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockValidUpgradedModule.sol

구분: test / 정의: MockValidUpgradedModule

의존 import: `src/Kernel.sol`

- L9: `constructor(Kernel kernel_) Module(kernel_)`
- L11: `function KEYCODE() public pure override returns (Keycode)`
- L15: `function VERSION() external pure override returns (uint8 major, uint8 minor)`
- L19: `function permissionedCall() external permissioned`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/MockYieldRepo.sol

구분: test / 정의: MockYieldRepo

의존 import: `../../policies/interfaces/IYieldRepo.sol`

- L10: `function endEpoch() external override`
- L14: `function shutdown() external`
- L18: `function getReserveBalance() external pure override returns (uint256)`
- L22: `function getNextYield() external pure override returns (uint256)`
- L26: `function getOhmBalanceAndBacking() external pure override returns (uint256, uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/mocks/OlympusMocks.sol

구분: test / 정의: IDistributor, MockGohm, MockStaking

의존 import: `solmate/test/utils/mocks/MockERC20.sol`

- L7: `function distribute() external`
- L9: `function retrieveBounty() external returns (uint256)`
- L17: `constructor(uint256 index_) MockERC20("gOHM", "gOHM", 18)`
- L21: `function balanceFrom(uint256 amount_) public view returns (uint256)`
- L25: `function balanceTo(uint256 amount_) public view returns (uint256)`
- L29: `function getPriorVotes(address account, uint256 blockNumber) public view returns (uint256)`
- L34: `function checkpointVotes(address account) public`
- L57: `constructor( address ohm_, address sohm_, address gohm_, uint256 epochLength, uint256 firstEpochNumber_, uint256 firstEpochTime_ )`
- L78: `function setDistributor(address distributor_) external`
- L83: `function stake( address to_, uint256 amount_, bool rebasing_, bool claim_ ) external returns (uint256)`
- L95: `function unstake( address to_, uint256 amount_, bool trigger_, bool rebasing_ ) external returns (uint256 amount)`
- L115: `function rebase() public returns (uint256)`
- L126: `function _send(address to_, uint256 amount_, bool rebasing_) internal returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/BLREG.t.sol

구분: test / 정의: BLREGTest

의존 import: `forge-std/Test.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `src/Kernel.sol`

- L18: `function setUp() public`
- L41: `function test_KEYCODE() public`
- L45: `function test_VERSION() public`
- L55: `function testCorrectness_unapprovedAddressCannotAddVault(address user_) public`
- L67: `function testCorrectness_approvedAddressCanAddVault() public`
- L83: `function _removeVaultSetup() internal`
- L88: `function testCorrectness_unapprovedAddressCannotRemoveVault(address user_) public`
- L100: `function testCorrectness_approvedAddressCanRemoveVault() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/CHREG.t.sol

구분: test / 정의: CHREGTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `modules/CHREG/OlympusClearinghouseRegistry.sol`, `src/Kernel.sol`

- L47: `function setUp() public`
- L62: `function _deactivateClearinghouseSetup() internal`
- L72: `function test_constructor() public`
- L88: `function testRevert_constructor_duplicateAddress_inactive() public`
- L100: `function testRevert_constructor_bothActiveAndInactive() public`
- L112: `function test_KEYCODE() public`
- L116: `function test_VERSION() public`
- L122: `function test_approvedAddressCanActivateClearinghouse() public`
- L141: `function test_activateMultiple() public`
- L160: `function test_activateMultiple_givenFirstDeactivated() public`
- L182: `function test_activateMultiple_givenSecondDeactivated() public`
- L204: `function test_activateMultiple_givenThirdDeactivated() public`
- L226: `function test_addressIsNotRegisteredTwice() public`
- L267: `function testRevert_unapprovedAddressCannotActivateClearinghouse(address user_) public`
- L279: `function testRevert_cannotActivateTwice() public`
- L300: `function testRevert_unapprovedAddressCannotDeactivateClearinghouse(address user_) public`
- L312: `function test_approvedAddressCanDeactivateClearinghouse() public`
- L343: `function testRevert_deactivateInactiveClearinghouse() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/DEPOSTest.sol

구분: test / 정의: DEPOSTest

의존 import: `@forge-std-1.9.6/Test.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@openzeppelin-5.3.0/mocks/token/ERC721ReceiverMock.sol`, `@openzeppelin-5.3.0/interfaces/IERC721Receiver.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/Kernel.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/modules/DEPOS/OlympusDepositPositionManager.sol`, `src/modules/DEPOS/PositionTokenRenderer.sol`

- L39: `function setUp() public`
- L74: `function onERC721Received( address, address, uint256 tokenId, bytes calldata ) external override returns (bytes4)`
- L87: `function _assertPosition( uint256 positionId_, address owner_, uint256 remainingDeposit_, uint256 conversionPrice_, uint48 conversionExpiry_, bool wrap_ ) internal view`
- L106: `function _assertUserPosition( address owner_, uint256 positionId_, uint256 total_ ) internal view`
- L125: `function _assertERC721Owner(uint256 positionId_, address owner_, bool minted_) internal`
- L134: `function _assertERC721Balance(address owner_, uint256 balance_) internal view`
- L138: `function _assertERC721PositionReceived( uint256 positionId_, uint256 total_, bool received_ ) internal view`
- L170: `function _createPosition( address owner_, uint256 remainingDeposit_, uint256 conversionPrice_, uint48 conversionExpiry_, bool wrap_ ) internal`
- L204: `function _updatePosition(uint256 positionId_, uint256 remainingDeposit_) internal`
- L209: `function _splitPosition( address owner_, uint256 positionId_, uint256 amount_, address to_, bool wrap_ ) internal`
- L220: `function _wrapPosition(address owner_, uint256 positionId_) internal`
- L230: `function _unwrapPosition(address owner_, uint256 positionId_) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/PositionTokenRenderer/supportsInterface.t.sol

구분: test / 정의: PositionTokenRendererSupportsInterfaceTest

의존 import: `forge-std/Test.sol`, `src/interfaces/IERC20.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/modules/DEPOS/PositionTokenRenderer.sol`, `src/modules/DEPOS/IPositionTokenRenderer.sol`, `src/test/lib/ERC165.sol`

- L17: `function setUp() public`
- L22: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/mint.t.sol

구분: test / 정의: MintDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/Kernel.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L24: `function test_callerNotPermissioned_reverts() public`
- L47: `function test_ownerIsZeroAddress_reverts() public`
- L60: `function test_depositTokenIsZeroAddress_reverts() public`
- L85: `function test_remainingDepositIsZero_reverts() public`
- L98: `function test_conversionPriceIsZero_reverts() public`
- L114: `function test_conversionExpiryIsInPastOrNow_reverts(uint48 expiry_) public`
- L134: `function test_multiplePositions_singleOwner() public`
- L169: `function test_multiplePositions_multipleOwners() public`
- L220: `function test_conversionExpiryInFuture(uint48 expiry_) public`
- L247: `function test_singlePosition_whenWrapped_unsafeRecipient_reverts() public`
- L267: `function test_singlePosition_whenWrapped() public`
- L318: `function test_singlePosition() public`
- L365: `function test_additionalDataIsNotEmpty() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/positionTokenRenderer.t.sol

구분: test / 정의: PositionTokenRendererDEPOSTest

의존 import: `./DEPOSTest.sol`, `@base64-1.1.0/base64.sol`, `@openzeppelin-5.3.0/utils/Strings.sol`, `src/libraries/String.sol`, `@forge-std-1.9.6/console2.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L40: `function test_positionDoesNotExist() public`
- L48: `function test_success() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, SAMPLE_CONVERSION_EXPIRY_DATE, false )`
- L163: `function test_remainingDepositHasDecimals() public givenPositionCreated( address(this), 25123456e14, CONVERSION_PRICE, SAMPLE_CONVERSION_EXPIRY_DATE, false )`
- L197: `function test_remainingDepositIsZero() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, SAMPLE_CONVERSION_EXPIRY_DATE, false )`
- L234: `function test_conversionPriceHasDecimals() public givenPositionCreated( address(this), REMAINING_DEPOSIT, 20123456e14, SAMPLE_CONVERSION_EXPIRY_DATE, false )`
- L268: `function test_multiplePositions() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, SAMPLE_CONVERSION_EXPIRY_DATE, false ) givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, SAMPLE_CONVERSION_EXPIRY_DATE, false )`
- L308: `function test_positionIsNotConvertible() public givenPositionCreated( address(this), REMAINING_DEPOSIT, type(uint256).max, SAMPLE_CONVERSION_EXPIRY_DATE, false )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/previewConvert.t.sol

구분: test / 정의: PreviewConvertDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L31: `function test_invalidPositionId_reverts() public`
- L41: `function test_positionExpired( uint48 expiry_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L65: `function test_amountGreaterThanRemainingDeposit_reverts( uint256 amount_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L88: `function test_givenNotConvertible_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, type(uint256).max, type(uint48).max, false )`
- L107: `function test_success() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L127: `function test_convertibleDepositTokenDecimalsLower() public givenConvertibleDepositTokenDecimals(17) givenPositionCreated(address(this), 10e17, 2e17, CONVERSION_EXPIRY, false)`
- L142: `function test_convertibleDepositTokenDecimalsHigher() public givenConvertibleDepositTokenDecimals(19) givenPositionCreated(address(this), 10e19, 2e19, CONVERSION_EXPIRY, false)`
- L157: `function test_convertibleDepositTokenDecimalsSame() public givenConvertibleDepositTokenDecimals(9) givenPositionCreated(address(this), 10e9, 2e9, CONVERSION_EXPIRY, false)`
- L172: `function test_conversionPriceVerySmall() public givenPositionCreated(address(this), REMAINING_DEPOSIT, 1, CONVERSION_EXPIRY, false)`
- L187: `function test_conversionPriceVeryLarge() public givenPositionCreated(address(this), REMAINING_DEPOSIT, 1e36, CONVERSION_EXPIRY, false)`
- L202: `function test_amountVerySmall() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L223: `function test_amountVeryLarge() public givenPositionCreated(address(this), 1000e18, CONVERSION_PRICE, CONVERSION_EXPIRY, false)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/setAdditionalData.t.sol

구분: test / 정의: UpdateDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/Kernel.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L25: `function test_invalidPosition_reverts() public`
- L36: `function test_callerNotPermissioned_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L54: `function test_callerNotOperator_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L74: `function test_callerIsOwner_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L93: `function test_additionalDataIsEmpty() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L111: `function test_updatesAdditionalData( bytes memory additionalData_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/setRemainingDeposit.t.sol

구분: test / 정의: UpdateDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/Kernel.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L25: `function test_invalidPosition_reverts() public`
- L35: `function test_callerNotPermissioned_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L53: `function test_callerNotOperator_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L73: `function test_callerIsOwner_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L92: `function test_amountIsZero() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L109: `function test_updatesRemainingDeposit( uint256 remainingDeposit_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/setTokenRenderer.t.sol

구분: test / 정의: MockTokenRenderer, SetTokenRendererDEPOSTest

의존 import: `src/Kernel.sol`, `./DEPOSTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L10: `function supportsInterface(bytes4) public pure returns (bool)`
- L21: `function test_callerNotPermissioned_reverts(address caller_) public`
- L34: `function test_whenAddressIsZero() public`
- L50: `function test_givenRendererDoesNotSupportInterface_reverts() public`
- L69: `function test_success() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/split.t.sol

구분: test / 정의: SplitDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/Kernel.sol`

- L41: `function test_invalidPositionId_reverts() public`
- L51: `function test_callerIsNotPermissioned_reverts( address caller_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L73: `function test_differentOperator_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L92: `function test_amountIsZero_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L111: `function test_amountIsGreaterThanRemainingDeposit_reverts( uint256 amount_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L134: `function test_recipientIsZeroAddress_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L153: `function test_success( uint256 amount_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L198: `function test_sameRecipient( uint256 amount_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L250: `function test_oldPositionIsWrapped( uint256 amount_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L295: `function test_newPositionIsWrapped( uint256 amount_ ) public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/supportsInterface.t.sol

구분: test / 정의: DEPOSSupportsInterfaceTest

의존 import: `src/interfaces/IERC20.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@openzeppelin-5.3.0/interfaces/IERC721.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/test/lib/ERC165.sol`, `./DEPOSTest.sol`

- L13: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/tokenURI.t.sol

구분: test / 정의: TokenURIDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/libraries/String.sol`

- L14: `function test_rendererNotSet() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, SAMPLE_CONVERSION_EXPIRY_DATE, false )`
- L35: `function test_positionDoesNotExist() public`
- L45: `function test_success() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, SAMPLE_CONVERSION_EXPIRY_DATE, false )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/transferFrom.t.sol

구분: test / 정의: TransferFromDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L21: `function test_invalidPositionId_reverts() public`
- L31: `function test_callerIsNotOwner_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L49: `function test_callerIsPermissioned_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L67: `function test_notMinted_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L87: `function test_success() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L117: `function test_transferToSelf_success() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L160: `function test_whenSpenderIsApproved_differentAddress_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L185: `function test_whenSpenderIsApproved() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/unwrap.t.sol

구분: test / 정의: UnwrapDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L30: `function test_invalidPositionId_reverts() public`
- L40: `function test_callerIsNotOwner_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L57: `function test_callerIsPermissionedAddress_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L74: `function test_positionIsNotWrapped_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L93: `function test_success() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L128: `function test_multiplePositions_unwrapFirst() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true ) givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L176: `function test_multiplePositions_unwrapSecond() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true ) givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DEPOS/wrap.t.sol

구분: test / 정의: WrapDEPOSTest

의존 import: `./DEPOSTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L30: `function test_invalidPositionId_reverts() public`
- L40: `function test_callerIsNotOwner_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L57: `function test_callerIsPermissionedAddress_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L74: `function test_positionIsAlreadyWrapped_reverts() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true )`
- L93: `function test_success() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`
- L131: `function test_multiplePositions() public givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, true ) givenPositionCreated( address(this), REMAINING_DEPOSIT, CONVERSION_PRICE, CONVERSION_EXPIRY, false )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/DLGTE.t.sol

구분: test / 정의: DLGTETestBase, DLGTETestAdmin, DLGTETestAccess, DLGTETestDeposit, DLGTETestWithdraw, DLGTETestApplyDelegationsOne, DLGTETestDelegationsFromOneDelegate, DLGTETestDelegationsTransferDelegate, DLGTETestDelegationsMultipleDelegates, DLGTETestRescindDelegations, DLGTETestViews

의존 import: `forge-std/Test.sol`, `test/lib/ModuleTestFixtureGenerator.sol`, `test/mocks/MockGohm.sol`, `modules/DLGTE/OlympusGovDelegation.sol`, `modules/DLGTE/IDLGTE.v1.sol`, `src/Kernel.sol`, `libraries/SafeCast.sol`, `src/external/cooler/DelegateEscrowFactory.sol`, `src/external/cooler/DelegateEscrow.sol`

- L48: `function setUp() public`
- L67: `function setupUndelegated(address forPolicy, address account, uint256 amount) internal`
- L74: `function verifyAccountSummary( address forPolicy, address account, uint256 expectedTotalGOhm, uint256 expectedDelegatedGOhm, uint256 expectedNumDelegateAddresses, uint256 expectedMaxAllowedDelegateAddresses, uint256 expectedPolicyAcctBalance ) internal view`
- L109: `function verifyDelegationsZero(address account) internal view`
- L118: `function verifyDelegationsOne( address account, address expectedDelegate, uint256 expectedAmount, address expectedEscrow ) internal view`
- L135: `function verifyDelegationsTwo( address account, address expectedDelegate1, uint256 expectedAmount1, address expectedEscrow1, address expectedDelegate2, uint256 expectedAmount2, address expectedEscrow2 ) internal view`
- L158: `function delegationRequest( address to, uint256 amount ) internal pure returns (IDLGTEv1.DelegationRequest[] memory delegationRequests)`
- L166: `function unDelegationRequest( address from, uint256 amount ) internal pure returns (IDLGTEv1.DelegationRequest[] memory delegationRequests)`
- L177: `function transferDelegationRequest( address from, address to, uint256 amount ) internal pure returns (IDLGTEv1.DelegationRequest[] memory delegationRequests)`
- L190: `function verifyApplyDelegations( address onBehalfOf, IDLGTEv1.DelegationRequest[] memory delegationRequests, uint256 expectedTotalDelegated, uint256 expectedTotalUndelegated, uint256 expectedUndelegatedBalance ) internal`
- L208: `function seedDelegate() internal`
- L212: `function seedDelegate( address caller, address onBehalfOf, address delegate, uint256 amount ) internal`
- L225: `function applyManyDelegations(uint256 totalCollateral, uint32 numDelegates) internal`
- L261: `function test_constructor() public view`
- L271: `function test_maxDelegateAddresses_default() public view`
- L275: `function test_setMaxDelegateAddresses_zero() public`
- L283: `function test_setMaxDelegateAddresses_many() public`
- L293: `function test_setMaxDelegateAddresses_access() public`
- L299: `function test_depositUndelegatedGohm_access() public`
- L305: `function test_withdrawUndelegatedGohm_access() public`
- L311: `function test_applyDelegations_access() public`
- L317: `function test_rescindDelegations_access() public`
- L327: `function test_depositUndelegatedGohm_fail_invalidOnBehalfOf() public`
- L333: `function test_depositUndelegatedGohm_fail_invalidAmount() public`
- L339: `function test_depositUndelegatedGohm_fail_notEnough() public`
- L350: `function test_depositUndelegatedGohm_fail_tooBig() public`
- L359: `function test_depositUndelegatedGohm_success_onePolicy() public`
- L369: `function test_depositUndelegatedGohm_success_multiPolicy() public`
- L381: `function test_withdrawUndelegatedGohm_fail_invalidOnBehalfOf() public`
- L387: `function test_withdrawUndelegatedGohm_fail_invalidAmount() public`
- L393: `function test_withdrawUndelegatedGohm_fail_notEnoughForPolicy() public`
- L403: `function test_withdrawUndelegatedGohm_fail_notEnoughUndelegated_noAutoRescind() public`
- L417: `function test_withdrawUndelegatedGohm_success_withAutoRescind() public`
- L428: `function test_withdrawUndelegatedGohm_success_fullWithdrawal() public`
- L442: `function test_withdrawUndelegatedGohm_success_partialWithdrawal_noAutoRescind() public`
- L456: `function test_withdrawUndelegatedGohm_success_partialWithdrawal_withAutoRescind1() public`
- L470: `function test_withdrawUndelegatedGohm_success_partialWithdrawal_withAutoRescind2() public`
- L484: `function test_withdrawUndelegatedGohm_success_multiPolicy() public`
- L504: `function test_applyDelegations_fail_invalidOnBehalfOf() public`
- L510: `function test_applyDelegations_fail_invalidLength() public`
- L516: `function test_applyDelegations_success_oneDelegate() public`
- L533: `function test_applyDelegations_success_selfDelegate() public`
- L548: `function test_applyDelegations_success_maxDelegate() public`
- L569: `function test_applyDelegations_success_existingDelegate() public`
- L586: `function test_applyDelegations_fail_delegateTooMuch() public`
- L599: `function test_applyDelegations_fail_badAddresses() public`
- L609: `function test_applyDelegations_fail_badAmount() public`
- L625: `function test_applyDelegations_fail_invalidEscrow() public`
- L632: `function test_applyDelegations_fail_badAmount() public`
- L649: `function test_applyDelegations_success_partialWithdraw() public`
- L665: `function test_applyDelegations_success_fullyWithdraw() public`
- L681: `function test_applyDelegations_success_minUndelegate() public`
- L707: `function test_applyDelegations_success_fullyTransfer() public`
- L733: `function test_applyDelegations_success_partialTransfer() public`
- L771: `function test_fail_tooManyDelegates() public`
- L796: `function test_fail_tooManyDelegates_afterReduction() public`
- L819: `function test_multipleUsers_multiplePolicies() public`
- L856: `function checkRescindDelegations( address onBehalfOf, uint256 requestedUndelegatedBalance, uint256 maxNumDelegates, uint256 expectedTotalRescinded, uint256 expectedNewUndelegatedBalance ) private`
- L880: `function test_rescindDelegations_badAddress() public`
- L886: `function test_rescindDelegations_alreadyEnoughUndelegated() public`
- L896: `function test_rescindDelegations_noDelegations() public`
- L903: `function test_rescindDelegations_oneDelegateMoreThanEnough() public`
- L921: `function test_rescindDelegations_existingUndelegated_under() public`
- L938: `function test_rescindDelegations_existingUndelegated_over() public`
- L952: `function test_rescindDelegations_oneDelegateLessThanEnough() public`
- L963: `function test_rescindDelegations_oneDelegateExactlyEnough() public`
- L980: `function test_rescindDelegations_withOtherPolicyDelegation() public`
- L1042: `function test_rescindDelegations_multiDelegatesMoreThanEnough() public`
- L1074: `function test_rescindDelegations_orderChange_multiDelegatesMoreThanEnough() public`
- L1111: `function test_rescindDelegations_multiDelegatesLessThanEnough() public`
- L1129: `function test_rescindDelegations_multiDelegatesExactlyEnough() public`
- L1153: `function test_rescindDelegations_gas() public`
- L1182: `function test_accountDelegationsList_underOnePage() public`
- L1220: `function test_accountDelegationsList_exactlyOnePage() public`
- L1258: `function test_accountDelegationsList_partOnePage() public`
- L1298: `function test_accountDelegationsList_twoPages() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/INSTR.t.sol

구분: test / 정의: InstructionsTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `policies/Parthenon.sol`, `src/test/mocks/MockModuleWriter.sol`, `src/test/mocks/MockInvalidModule.sol`, `src/test/mocks/MockValidModule.sol`, `src/test/mocks/MockValidUpgradedModule.sol`, `modules/INSTR/OlympusInstructions.sol`, `src/Kernel.sol`

- L29: `function setUp() public`
- L48: `function testRevert_InstructionsCannotBeEmpty() public`
- L57: `function testRevert_InvalidAction() public`
- L75: `function testRevert_InvalidTargetNotAContract() public`
- L85: `function testRevert_InvalidModuleKeycode() public`
- L95: `function testCorrectness_InstallModule() public`
- L115: `function testCorrectness_UpgradeModule() public`
- L151: `function testCorrectness_ActivatePolicy() public`
- L180: `function testCorrectness_DeactivatePolicy() public`
- L209: `function testCorrectness_ChangeExecutor() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/MINTR.t.sol

구분: test / 정의: MINTRTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `src/test/lib/quabi/Quabi.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/external/OlympusERC20.sol`, `modules/MINTR/OlympusMinter.sol`, `src/Kernel.sol`

- L30: `function setUp() public`
- L51: `function test_KEYCODE() public`
- L55: `function test_ApprovedAddressMintsOhm(address to_, uint256 amount_) public`
- L69: `function testRevert_ApprovedAddressCannotMintToZeroAddress(uint256 amount_) public`
- L81: `function testRevert_UnapprovedAddressCannotMintOhm(address to_, uint256 amount_) public`
- L92: `function testCorrectness_ApprovedAddressBurnsOhm(address from_, uint256 amount_) public`
- L113: `function testRevert_ApprovedAddressCannotBurnFromAddressWithoutApproval( uint256 amount_ ) public`
- L136: `function testRevert_UnapprovedAddressCannotBurnOhm(uint256 amount_) public`
- L160: `function testCorrectness_ApprovedAddressCanOnlyMintUpToApprovalLimit(uint256 approval_) public`
- L182: `function testCorrectness_IncreaseMinterApprovalAllowsMoreMinting(uint256 amount_) public`
- L211: `function testCorrectness_DecreaseMinterApprovalAllowsLessMinting(uint256 amount_) public`
- L248: `function testRevert_CannotMintOrBurnZero() public`
- L269: `function testCorrectness_Shutdown(uint256 amount_) public`
- L325: `function testRevert_AddressWithPermCannotShutdownOrRestart() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/PRICE.t.sol

구분: test / 정의: PriceTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockPriceFeed.sol`, `modules/PRICE/OlympusPrice.sol`, `src/Kernel.sol`

- L33: `function setUp() public`
- L82: `function initializePrice(uint8 nonce) internal`
- L123: `function makeRandomObservations( uint8 nonce, uint256 observations ) internal returns (uint48 timeIncrease)`
- L160: `function testCorrectness_cannotUpdateMovingAverageBeforeInitialization() public`
- L168: `function testCorrectness_onlyPermittedPoliciesCanCallUpdateMovingAverage(uint8 nonce) public`
- L182: `function testCorrectness_updateMovingAverage(uint8 nonce) public`
- L209: `function testCorrectness_updateMovingAverageMultipleTimes(uint8 nonce) public`
- L244: `function testCorrectness_KEYCODE() public`
- L248: `function testCorrectness_getCurrentPrice(uint8 nonce) public`
- L322: `function testCorrectness_getLastPrice(uint8 nonce) public`
- L336: `function testCorrectness_getMovingAverage(uint8 nonce) public`
- L355: `function testCorrectness_getTargetPrice(uint8 nonce) public`
- L372: `function testCorrectness_viewsRevertBeforeInitialization() public`
- L402: `function testCorrectness_initialize(uint8 nonce) public`
- L421: `function testCorrectness_cannotReinitialize(uint8 nonce) public`
- L437: `function testCorrectness_noObservationsBeforeInitialized() public`
- L446: `function testCorrectness_cannotInitializeWithInvalidParams() public`
- L471: `function testCorrectness_changeMovingAverageDuration(uint8 nonce) public`
- L491: `function testCorrectness_cannotChangeMovingAverageDurationWithInvalidParams() public`
- L506: `function testCorrectness_changeObservationFrequency(uint8 nonce) public`
- L539: `function testCorrectness_cannotChangeObservationFrequencyWithInvalidParams() public`
- L554: `function testCorrectness_changeUpdateThresholds(uint8 nonce) public`
- L589: `function testCorrectness_changeMinimumTargetPrice(uint8 nonce, uint256 newValue) public`
- L601: `function testCorrectness_onlyPermittedPoliciesCanCallAdminFunctions() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/RANGE.t.sol

구분: test / 정의: RangeTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `libraries/FullMath.sol`, `modules/RANGE/OlympusRange.sol`, `src/Kernel.sol`

- L35: `function setUp() public`
- L116: `function testCorrectness_updateCapacity() public`
- L153: `function testCorrectness_updatePrices() public`
- L178: `function testCorrectness_updatePrices_differentSpreads() public`
- L204: `function testCorrectness_regenerate() public`
- L240: `function testCorrectness_updateMarket() public`
- L282: `function testCorrectness_cannotUpdateMarketWithInvalidParams() public`
- L294: `function testCorrectness_setSpreads() public`
- L337: `function testRevert_setSpreads_invalidParams() public`
- L364: `function testCorrectness_setThresholdFactor() public`
- L393: `function testCorrectness_cannotSetParametersWithInvalidParams() public`
- L430: `function testCorrectness_onlyPermittedPoliciesCanCallGatedFunctions() public`
- L474: `function testCorrectness_viewRange() public`
- L502: `function testCorrectness_viewCapacity() public`
- L511: `function testCorrectness_viewActive() public`
- L520: `function testCorrectness_viewPrice() public`
- L531: `function testCorrectness_viewSpread() public`
- L542: `function testCorrectness_viewMarket() public`
- L551: `function testCorrectness_viewLastActive() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/RGSTY.t.sol

구분: test / 정의: ContractRegistryTest, address, address, address, address, address, address, address, address, address

의존 import: `forge-std/Test.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/test/mocks/MockContractRegistryPolicy.sol`, `src/Kernel.sol`, `src/modules/RGSTY/RGSTY.v1.sol`, `src/modules/RGSTY/OlympusContractRegistry.sol`

- L35: `function setUp() public`
- L51: `function _registerImmutableContract(bytes5 name_, address contractAddress_) internal`
- L56: `function _registerContract(bytes5 name_, address contractAddress_) internal`
- L61: `function _deregisterContract(bytes5 name_) internal`
- L66: `function _updateContract(bytes5 name_, address contractAddress_) internal`
- L71: `function _activatePolicyOne() internal`
- L75: `function _activatePolicyImmutable() internal`
- L117: `function test_constructor_whenKernelAddressIsZero_reverts() public`
- L123: `function test_constructor_whenKernelAddressIsNotZero_reverts() public`
- L157: `function test_registerImmutableContract_callerNotPermissioned_reverts() public`
- L166: `function test_registerImmutableContract_whenNameIsEmpty_reverts() public`
- L172: `function test_registerImmutableContract_whenNameStartsWithNullCharacters_reverts() public`
- L178: `function test_registerImmutableContract_whenNameContainsNullCharacters_reverts() public`
- L184: `function test_registerImmutableContract_whenNameEndsWithNullCharacters_succeeds() public`
- L190: `function test_registerImmutableContract_whenNameIsZero_reverts() public`
- L196: `function test_registerImmutableContract_whenNameIsNotLowercase_reverts() public`
- L207: `function test_registerImmutableContract_whenNameContainsPunctuation_reverts() public`
- L218: `function test_registerImmutableContract_whenNameContainsNumeral() public`
- L224: `function test_registerImmutableContract_whenContractAddressIsZero_reverts() public`
- L230: `function test_registerImmutableContract_whenNameIsRegistered_reverts() public givenContractIsRegistered(bytes5("ohm"), addressOne)`
- L241: `function test_registerImmutableContract_whenImmutableNameIsRegistered_reverts() public givenImmutableContractIsRegistered(bytes5("ohm"), addressOne)`
- L252: `function test_registerImmutableContract_whenNameIsNotRegistered() public`
- L278: `function test_registerImmutableContract_whenOtherNamesAreRegistered() public givenImmutableContractIsRegistered(bytes5("ohm"), addressOne) givenImmutableContractIsRegistered(bytes5("ohm2"), addressTwo) givenImmutableContractIsRegistered(bytes5("ohm3"), address(0x4))`
- L323: `function test_registerImmutableContract_activatePolicy_whenContractIsRegistered() public`
- L335: `function test_registerImmutableContract_activatePolicies_whenContractNotRegistered_reverts() public`
- L373: `function test_registerContract_callerNotPermissioned_reverts() public`
- L382: `function test_registerContract_whenNameIsEmpty_reverts() public`
- L388: `function test_registerContract_whenNameStartsWithNullCharacters_reverts() public`
- L394: `function test_registerContract_whenNameContainsNullCharacters_reverts() public`
- L400: `function test_registerContract_whenNameEndsWithNullCharacters_succeeds() public`
- L406: `function test_registerContract_whenNameIsZero_reverts() public`
- L412: `function test_registerContract_whenNameIsNotLowercase_reverts() public`
- L423: `function test_registerContract_whenNameContainsPunctuation_reverts() public`
- L434: `function test_registerContract_whenNameContainsNumeral() public`
- L440: `function test_registerContract_whenContractAddressIsZero_reverts() public`
- L446: `function test_registerContract_whenImmutableNameIsRegistered_reverts() public givenImmutableContractIsRegistered(bytes5("ohm"), addressOne)`
- L457: `function test_registerContract_whenNameIsRegistered_reverts() public givenContractIsRegistered(bytes5("ohm"), addressOne)`
- L468: `function test_registerContract_whenNameIsNotRegistered() public`
- L494: `function test_registerContract_whenOtherNamesAreRegistered() public givenContractIsRegistered(bytes5("ohm"), addressOne) givenContractIsRegistered(bytes5("ohm2"), addressTwo) givenContractIsRegistered(bytes5("ohm3"), address(0x4))`
- L539: `function test_registerContract_activatePolicies_whenContractIsRegistered() public`
- L551: `function test_registerContract_activatePolicies_whenContractNotRegistered_reverts() public`
- L572: `function test_updateContract_callerNotPermissioned_reverts() public`
- L581: `function test_updateContract_whenNameIsNotRegistered_reverts() public`
- L587: `function test_updateContract_whenContractAddressIsZero_reverts() public givenContractIsRegistered(bytes5("ohm"), addressOne)`
- L596: `function test_updateContract_whenImmutableNameIsRegistered_reverts() public givenImmutableContractIsRegistered(bytes5("ohm"), addressOne)`
- L605: `function test_updateContract() public givenContractIsRegistered(bytes5("ohm"), addressOne)`
- L621: `function test_updateContract_whenDependentPolicyIsRegistered() public givenContractIsRegistered(bytes5("dai"), addressOne) givenPolicyOneIsActive`
- L649: `function test_deregisterContract_whenCallerIsNotPermissioned_reverts() public`
- L661: `function test_deregisterContract_whenNameIsNotRegistered_reverts() public`
- L667: `function test_deregisterContract_whenImmutableNameIsRegistered_reverts() public givenImmutableContractIsRegistered(bytes5("ohm"), addressOne)`
- L676: `function test_deregisterContract_whenNameIsRegistered() public`
- L692: `function test_deregisterContract_whenMultipleNamesAreRegistered(uint256 index_) public`
- L767: `function test_deregisterContract_whenDependentPolicyIsRegistered_reverts() public givenContractIsRegistered(bytes5("dai"), addressOne) givenPolicyOneIsActive`
- L779: `function test_deregisterContract_whenDependentPolicyIsRegistered() public givenContractIsRegistered(bytes5("ohm"), addressOne)`
- L795: `function test_getImmutableContract_whenNameIsNotRegistered_reverts() public`
- L801: `function test_getImmutableContract() public givenImmutableContractIsRegistered(bytes5("ohm"), addressOne)`
- L816: `function test_getContract_whenNameIsNotRegistered_reverts() public`
- L822: `function test_getContract() public givenContractIsRegistered(bytes5("ohm"), addressOne)`
- L830: `function test_getContract_whenNameIsUpdated() public givenContractIsRegistered(bytes5("ohm"), addressOne) givenContractIsUpdated(bytes5("ohm"), addressTwo)`
- L848: `function test_getImmutableContractNames_whenNoNamesAreRegistered() public`
- L852: `function test_getImmutableContractNames() public givenImmutableContractIsRegistered(bytes5("ohm"), addressOne)`
- L869: `function test_getContractNames_whenNoNamesAreRegistered() public`
- L873: `function test_getContractNames_whenNamesAreRegistered() public givenContractIsRegistered(bytes5("ohm"), addressOne) givenContractIsRegistered(bytes5("ohm2"), addressTwo) givenContractIsRegistered(bytes5("ohm3"), address(0x4))`
- L900: `function test_KEYCODE() public`
- L907: `function test_VERSION() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/ROLES.t.sol

구분: test / 정의: ROLESTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `forge-std/console2.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/Kernel.sol`

- L24: `function setUp() public`
- L39: `function testCorrectness_KEYCODE() public`
- L43: `function testCorrectness_SaveRole() public`
- L53: `function testCorrectness_RemoveRole() public`
- L65: `function testCorrectness_EnsureValidRole() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/TRSRY.t.sol

구분: test / 정의: TRSRYTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `forge-std/console2.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/external/OlympusERC20.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/Kernel.sol`

- L30: `function setUp() public`
- L50: `function testCorrectness_KEYCODE() public`
- L54: `function testCorrectness_IncreaseWithdrawApproval(uint256 amount_) public`
- L61: `function testCorrectness_DecreaseWithdrawApproval(uint256 amount_) public`
- L71: `function testCorrectness_GetReserveBalance() public`
- L75: `function testCorrectness_ApprovedCanWithdrawToken(uint256 amount_) public`
- L92: `function testRevert_UnauthorizedCannotWithdrawToken(uint256 amount_) public`
- L102: `function testCorrectness_IncurDebt(uint256 amount_) public`
- L120: `function testRevert_UnauthorizedCannotIncurDebt(uint256 amount_) public`
- L138: `function testCorrectness_RepayDebt(uint256 amount_) public`
- L159: `function testCorrectness_SetDebt() public`
- L174: `function testRevert_UnauthorizedPolicyCannotSetDebt() public`
- L191: `function testCorrectness_ClearDebt() public`
- L208: `function testCorrectness_Shutdown(uint256 amount_) public`
- L266: `function testRevert_AddressWithPermCannotShutdownOrRestart() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/modules/VOTES.t.sol

구분: test / 정의: VOTESTest

의존 import: `solmate/test/utils/mocks/MockERC20.sol`, `solmate/tokens/ERC20.sol`, `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/Kernel.sol`, `src/modules/VOTES/OlympusVotes.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`

- L30: `function setUp() public`
- L51: `function testCorrectness_deposit_simple(uint256 amt) public`
- L82: `function testCorrectness_deposit_complex() public`
- L128: `function testCorrectness_mint(uint256 amt) public`
- L167: `function testCorrectness_withdraw(uint256 amt) public`
- L192: `function testCorrectness_redeem(uint256 amt) public`
- L213: `function testRevert_transfer(address sender, address receiver, uint256 balance) public`
- L237: `function testCorrectness_transferFrom() public`
- L261: `function testRevert_transferFrom() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/periphery/CCIPCrossChainBridge.t.sol

구분: test / 정의: CCIPCrossChainBridgeTest

의존 import: `forge-std/Test.sol`, `forge-std/StdError.sol`, `src/periphery/interfaces/IEnabler.sol`, `@chainlink-ccip-1.6.0/ccip/interfaces/IAny2EVMMessageReceiver.sol`, `@chainlink-ccip-1.6.0/vendor/openzeppelin-solidity/v5.0.2/contracts/utils/introspection/IERC165.sol`, `@chainlink-ccip-1.6.0/vendor/openzeppelin-solidity/v5.0.2/contracts/token/ERC20/IERC20.sol`, `src/periphery/bridge/CCIPCrossChainBridge.sol`, `src/periphery/interfaces/ICCIPCrossChainBridge.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/Client.sol`, `@chainlink-ccip-1.6.0/ccip/applications/CCIPReceiver.sol`, `src/external/bridge/ICCIPClient.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/policies/bridge/mocks/MockCCIPRouter.sol`

- L84: `function setUp() public`
- L138: `function _setTrustedRemoteEVM(uint64 dstChainSelector_, address to_) public`
- L154: `function _setTrustedRemoteSVM(uint64 dstChainSelector_, bytes32 to_) public`
- L170: `function _expectRevertTrustedRemoteNotSet() public`
- L175: `function _assertEVMRemoteNotSet() public view`
- L183: `function _assertSVMRemoteNotSet() public view`
- L204: `function test_constructor_ohm_zeroAddress_reverts() public`
- L214: `function test_constructor_router_zeroAddress_reverts() public`
- L222: `function test_constructor_owner_zeroAddress_reverts() public`
- L232: `function test_constructor() public`
- L250: `function test_enable_alreadyEnabled_reverts() public givenContractIsEnabled`
- L259: `function test_enable_notOwner_reverts() public`
- L268: `function test_enable() public`
- L289: `function test_disable_notEnabled_reverts() public`
- L298: `function test_disable_notOwner_reverts() public givenContractIsEnabled`
- L307: `function test_disable() public givenContractIsEnabled`
- L350: `function test_sendToSVM_notEnabled_reverts() public`
- L359: `function test_sendToSVM_amountZero_reverts() public givenContractIsEnabled givenDestinationSVMChainHasTrustedRemote`
- L372: `function test_sendToSVM_notEnoughNativeToken_reverts( uint256 msgValue_ ) public givenContractIsEnabled givenDestinationSVMChainHasTrustedRemote`
- L392: `function test_sendToSVM_insufficientOHM_reverts( uint256 sendAmount_ ) public givenContractIsEnabled givenDestinationSVMChainHasTrustedRemote`
- L412: `function test_sendToSVM_spendingNotApproved_reverts() public givenContractIsEnabled givenDestinationSVMChainHasTrustedRemote givenSenderHasApprovedSpendingOHM(AMOUNT - 1)`
- L426: `function test_sendToSVM_destinationChainNotTrusted_reverts() public givenContractIsEnabled givenSenderHasApprovedSpendingOHM(AMOUNT)`
- L439: `function test_sendToSVM_trustedRemoteZeroAddress() public givenContractIsEnabled givenSenderHasApprovedSpendingOHM(AMOUNT)`
- L494: `function test_sendToSVM_gasLimitSet() public givenContractIsEnabled givenDestinationSVMChainHasTrustedRemote givenSenderHasApprovedSpendingOHM(AMOUNT)`
- L551: `function test_sendToSVM() public givenContractIsEnabled givenDestinationSVMChainHasTrustedRemote givenSenderHasApprovedSpendingOHM(AMOUNT)`
- L632: `function test_sendToEVM_notEnabled_reverts() public`
- L641: `function test_sendToEVM_amountZero_reverts() public givenContractIsEnabled givenDestinationEVMChainHasTrustedRemote`
- L654: `function test_sendToEVM_notEnoughNativeToken_reverts( uint256 msgValue_ ) public givenContractIsEnabled givenDestinationEVMChainHasTrustedRemote`
- L674: `function test_sendToEVM_insufficientOHM_reverts( uint256 sendAmount_ ) public givenContractIsEnabled givenDestinationEVMChainHasTrustedRemote`
- L694: `function test_sendToEVM_spendingNotApproved_reverts() public givenContractIsEnabled givenDestinationEVMChainHasTrustedRemote givenSenderHasApprovedSpendingOHM(AMOUNT - 1)`
- L708: `function test_sendToEVM_destinationChainNotTrusted_reverts() public givenContractIsEnabled givenSenderHasApprovedSpendingOHM(AMOUNT - 1)`
- L721: `function test_sendToEVM_trustedRemoteZeroAddress() public givenContractIsEnabled givenSenderHasApprovedSpendingOHM(AMOUNT)`
- L771: `function test_sendToEVM_gasLimitSet() public givenContractIsEnabled givenDestinationEVMChainHasTrustedRemote givenSenderHasApprovedSpendingOHM(AMOUNT)`
- L823: `function test_sendToEVM() public givenContractIsEnabled givenDestinationEVMChainHasTrustedRemote givenSenderHasApprovedSpendingOHM(AMOUNT)`
- L882: `function test_ccipReceive_callerNotRouter_reverts() public givenContractIsEnabled`
- L893: `function test_ccipReceive_notEnabled() public givenSourceEVMChainHasTrustedRemote givenBridgeHasOHMBalance(AMOUNT)`
- L935: `function test_ccipReceive_messageHandlerReverts() public givenContractIsEnabled`
- L974: `function test_ccipReceive() public givenContractIsEnabled givenSourceEVMChainHasTrustedRemote givenBridgeHasOHMBalance(AMOUNT)`
- L1020: `function _getAnyToEVMMessage() internal view returns (Client.Any2EVMMessage memory)`
- L1034: `function test_receiveMessage_callerNotSelf_reverts() public givenContractIsEnabled givenSourceEVMChainHasTrustedRemote`
- L1051: `function test_receiveMessage_notEnabled_reverts() public givenSourceEVMChainHasTrustedRemote`
- L1062: `function test_receiveMessage_senderNotTrusted_reverts() public givenContractIsEnabled`
- L1073: `function test_receiveMessage_senderZeroAddress_trustedRemoteNotSet_reverts() public givenContractIsEnabled`
- L1088: `function test_receiveMessage_senderZeroAddress() public givenContractIsEnabled givenBridgeHasOHMBalance(AMOUNT)`
- L1111: `function test_receiveMessage_multipleTokens_reverts() public givenContractIsEnabled givenSourceEVMChainHasTrustedRemote`
- L1133: `function test_receiveMessage_invalidToken_reverts() public givenContractIsEnabled givenSourceEVMChainHasTrustedRemote`
- L1150: `function test_receiveMessage_invalidData_reverts() public givenContractIsEnabled givenSourceEVMChainHasTrustedRemote`
- L1168: `function test_receiveMessage() public givenContractIsEnabled givenSourceEVMChainHasTrustedRemote givenBridgeHasOHMBalance(AMOUNT)`
- L1199: `function test_retryFailedMessage_messageIdNotFound_reverts() public givenContractIsEnabled`
- L1212: `function test_retryFailedMessage_notEnabled_reverts() public givenSourceEVMChainHasTrustedRemote`
- L1229: `function test_retryFailedMessage_messageExecutionReverts_reverts() public givenContractIsEnabled`
- L1248: `function test_retryFailedMessage() public givenContractIsEnabled givenBridgeHasOHMBalance(AMOUNT)`
- L1294: `function test_withdraw_callerNotOwner_reverts() public`
- L1303: `function test_withdraw_balanceZero_reverts() public givenContractIsEnabled`
- L1312: `function test_withdraw_recipientZeroAddress_reverts() public givenContractIsEnabled`
- L1326: `function test_withdraw_transferFailed_reverts() public givenContractIsEnabled givenBridgeHasEthBalance(1e18)`
- L1349: `function test_withdraw_notEnabled() public givenBridgeHasEthBalance(1e18)`
- L1363: `function test_withdraw() public givenContractIsEnabled givenBridgeHasEthBalance(1e18)`
- L1382: `function test_getFeeSVM_destinationChainNotTrusted_reverts() public`
- L1390: `function test_getFeeSVM() public givenDestinationSVMChainHasTrustedRemote`
- L1403: `function test_getFeeEVM_destinationChainNotTrusted_reverts() public`
- L1411: `function test_getFeeEVM() public givenDestinationEVMChainHasTrustedRemote`
- L1430: `function test_supportsInterface() public view`
- L1455: `function test_setTrustedRemoteEVM_callerNotOwner_reverts() public`
- L1464: `function test_setTrustedRemoteEVM_zeroAddress() public`
- L1482: `function test_setTrustedRemoteEVM(address trustedRemote_) public`
- L1511: `function test_unsetTrustedRemoteEVM_callerNotOwner_reverts() public givenDestinationEVMChainHasTrustedRemote`
- L1523: `function test_unsetTrustedRemoteEVM_destinationChainNotSet_reverts() public`
- L1532: `function test_unsetTrustedRemoteEVM_trustedRemoteZeroAddress() public`
- L1550: `function test_unsetTrustedRemoteEVM() public givenDestinationEVMChainHasTrustedRemote`
- L1574: `function test_getTrustedRemoteEVM_destinationChainNotSet() public view`
- L1579: `function test_getTrustedRemoteEVM_destinationChainUnset() public givenSourceEVMChainHasTrustedRemote givenSourceEVMChainHasTrustedRemoteUnset`
- L1588: `function test_getTrustedRemoteEVM_zeroAddress() public`
- L1600: `function test_getTrustedRemoteEVM() public givenDestinationEVMChainHasTrustedRemote`
- L1618: `function test_setTrustedRemoteSVM_callerNotOwner_reverts() public`
- L1627: `function test_setTrustedRemoteSVM_zeroAddress() public`
- L1645: `function test_setTrustedRemoteSVM(bytes32 trustedRemote_) public`
- L1674: `function test_unsetTrustedRemoteSVM_callerNotOwner_reverts() public givenDestinationSVMChainHasTrustedRemote`
- L1686: `function test_unsetTrustedRemoteSVM_destinationChainNotSet_reverts() public`
- L1695: `function test_unsetTrustedRemoteSVM_trustedRemoteZeroAddress() public`
- L1713: `function test_unsetTrustedRemoteSVM() public givenDestinationSVMChainHasTrustedRemote`
- L1737: `function test_getTrustedRemoteSVM_destinationChainNotSet() public view`
- L1744: `function test_getTrustedRemoteSVM_destinationChainUnset() public givenDestinationSVMChainHasTrustedRemote givenDestinationSVMChainHasTrustedRemoteUnset`
- L1755: `function test_getTrustedRemoteSVM_zeroAddress() public`
- L1767: `function test_getTrustedRemoteSVM() public givenDestinationSVMChainHasTrustedRemote`
- L1782: `function test_setGasLimit_callerNotOwner_reverts() public`
- L1791: `function test_setGasLimit(uint32 gasLimit_) public`
- L1809: `function test_getGasLimit_destinationChainNotSet_reverts() public view`
- L1813: `function test_getGasLimit() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/periphery/CCIPLockReleaseTokenPool.t.sol

구분: test / 정의: CCIPLockReleaseTokenPoolTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/test/mocks/MockOhm.sol`, `src/test/policies/bridge/mocks/MockCCIPRouter.sol`, `src/test/policies/bridge/mocks/MockRMNProxy.sol`, `@chainlink-ccip-1.6.0/vendor/openzeppelin-solidity/v4.8.3/contracts/token/ERC20/IERC20.sol`, `@chainlink-ccip-1.6.0/ccip/pools/LockReleaseTokenPool.sol`, `@chainlink-ccip-1.6.0/shared/access/Ownable2Step.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/RateLimiter.sol`, `@chainlink-ccip-1.6.0/ccip/pools/TokenPool.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/Pool.sol`

- L41: `function setUp() public`
- L153: `function _assertBridgedSupply(uint256 expected) internal view`
- L157: `function _expectRevertNotEnabled() internal`
- L168: `function _expectRevertNotOwner() internal`
- L172: `function _assertTokenPoolOhmBalance(uint256 expected_) internal view`
- L176: `function _assertReceiverOhmBalance(uint256 expected_) internal view`
- L198: `function _getLockOrBurnParams( uint256 amount_ ) internal view returns (Pool.LockOrBurnInV1 memory)`
- L211: `function test_lockOrBurn_givenDisabled_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L223: `function test_lockOrBurn_givenDifferentToken_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L248: `function test_lockOrBurn_givenUnsupportedRemoteChain_reverts() public givenTokenPoolHasOHM(AMOUNT)`
- L260: `function test_lockOrBurn_remoteChainCursed_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L277: `function test_lockOrBurn_callerNotOnRamp_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L293: `function test_lockOrBurn( uint256 sendAmount_ ) public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L336: `function _getReleaseOrMintParams( uint256 amount_ ) internal view returns (Pool.ReleaseOrMintInV1 memory)`
- L352: `function test_releaseOrMint_givenDisabled_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L364: `function test_releaseOrMint_givenDifferentToken_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L392: `function test_releaseOrMint_givenUnsupportedRemoteChain_reverts() public givenTokenPoolHasOHM(AMOUNT)`
- L404: `function test_releaseOrMint_sourceChainCursed_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L421: `function test_releaseOrMint_callerNotOffRamp_reverts() public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L437: `function test_releaseOrMint_originalSenderNotEVM( uint256 sendAmount_ ) public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`
- L473: `function test_releaseOrMint( uint256 sendAmount_ ) public givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenIsEnabled givenTokenPoolHasOHM(AMOUNT)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/periphery/CoolerComposites.t.sol

구분: test / 정의: CoolerCompositesTest, CoolerCompositesAddAndBorrowTest, CoolerCompositesRepayAndRemoveTest, CoolerCompositesEnableTest, should, CoolerCompositesDisableTest, should

의존 import: `src/modules/DLGTE/IDLGTE.v1.sol`, `src/policies/interfaces/cooler/IMonoCooler.sol`, `src/periphery/interfaces/IEnabler.sol`, `@openzeppelin/contracts/utils/cryptography/ECDSA.sol`, `src/periphery/CoolerComposites.sol`, `../policies/cooler/MonoCoolerBase.t.sol`

- L39: `function buildDomainSeparator() internal view returns (bytes32)`
- L43: `function setUp() public override`
- L57: `function signedAuth( address account, uint256 accountPk, address authorized, uint96 authorizationDeadline, uint256 signatureDeadline ) internal view returns (IMonoCooler.Authorization memory auth, IMonoCooler.Signature memory sig)`
- L151: `function _assertTokenBalances( uint256 accountOwnerCollateralTokenBalance_, uint256 accountOwnerDebtTokenBalance_ ) internal view`
- L170: `function _assertAuthorization(uint256 nonce_, uint96 deadline_) internal view`
- L217: `function test_givenDisabled_reverts() public givenDisabled`
- L226: `function test_givenNoAuthorization_givenNoSignature_reverts() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18)`
- L239: `function test_givenNoAuthorization_givenSignature() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorizationSignatureSet`
- L256: `function test_givenAuthorization_givenSignature() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenAuthorizationSignatureSet`
- L274: `function test_givenAuthorization_insufficientCollateral_reverts() public givenAccountHasCollateralToken(1e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization`
- L288: `function test_givenAuthorization_insufficientApproval_reverts() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(1e18) givenAuthorization`
- L302: `function test_givenAuthorization() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization`
- L319: `function test_givenAuthorization_givenDelegationRequests() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenDelegationRequest(2e18)`
- L360: `function test_givenDisabled_reverts() public givenDisabled`
- L375: `function test_givenNoAuthorization_givenNoSignature_reverts() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorizationSignatureSet givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(1e21) givenAuthorizationCleared givenAuthorizationSignatureCleared`
- L399: `function test_givenNoAuthorization_givenSignature() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorizationSignatureSet givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(1e21) givenAuthorizationSignatureSet`
- L425: `function test_givenAuthorization_givenSignature() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenAuthorizationSignatureSet givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(1e21) givenAuthorizationSignatureSet`
- L452: `function test_givenAuthorization_insufficientDebtTokenBalance_reverts() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(1e21)`
- L478: `function test_givenAuthorization_insufficientDebtTokenApproval_reverts() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(0.5e21)`
- L500: `function test_givenAuthorization_givenRepaymentExcess() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(1e21 + 1)`
- L529: `function test_givenAuthorization() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(1e21)`
- L554: `function test_givenAuthorization_givenDelegationRequests() public givenAccountHasCollateralToken(2e18) givenAccountHasApprovedCollateralToken(2e18) givenAuthorization givenDelegationRequest(2e18) givenAccountHasBorrowed(2e18, 1e21) givenAccountHasApprovedDebtToken(1e21) givenDelegationRequestCleared givenDelegationRequest(-2e18)`
- L587: `function test_givenEnabled_reverts() public`
- L596: `function test_givenNotOwner_reverts(address caller_) public givenDisabled`
- L607: `function test_givenOwner() public givenDisabled`
- L624: `function test_givenDisabled_reverts() public givenDisabled`
- L633: `function test_givenNotOwner_reverts(address caller_) public`
- L644: `function test_givenOwner() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/periphery/CoolerV2Migrator.t.sol

구분: test / 정의: CoolerV2MigratorTest

의존 import: `../policies/cooler/MonoCoolerBase.t.sol`, `src/Kernel.sol`, `src/periphery/CoolerV2Migrator.sol`, `src/policies/Clearinghouse.sol`, `src/external/cooler/Cooler.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockDaiUsds.sol`, `src/test/mocks/MockFlashloanLender.sol`, `src/modules/CHREG/OlympusClearinghouseRegistry.sol`, `src/external/cooler/CoolerFactory.sol`, `src/policies/interfaces/cooler/IMonoCooler.sol`, `src/modules/DLGTE/IDLGTE.v1.sol`, `src/periphery/interfaces/ICoolerV2Migrator.sol`, `@openzeppelin/contracts/utils/cryptography/ECDSA.sol`, `@openzeppelin/contracts/utils/Strings.sol`, `src/modules/MINTR/OlympusMinter.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/policies/RolesAdmin.sol`, `src/periphery/interfaces/IEnabler.sol`

- L60: `function buildDomainSeparator() internal view returns (bytes32)`
- L66: `function setUp() public virtual override`
- L203: `function _getClearinghouse(bool isUsds_) internal view returns (Clearinghouse clearinghouse)`
- L211: `function _createCooler( address wallet_, bool isUsds_ ) internal returns (address clearinghouse_, address cooler_)`
- L231: `function _getCoolerArrays( bool includeUsds_, bool includeDai_ ) internal view returns (address[] memory coolers)`
- L258: `function _takeLoan(address wallet_, bool isUsds_, uint256 collateralAmount_) internal`
- L311: `function _approveMigratorSpendingCollateral(address wallet_, uint256 amount_) internal`
- L327: `function _getCooler(bool isUsds_) internal view returns (Cooler cooler_)`
- L334: `function _getLoan( bool isUsds_, uint256 loanId_ ) internal view returns (Cooler.Loan memory loan)`
- L344: `function signedAuth( address account, uint256 accountPk, address authorized, uint96 authorizationDeadline, uint256 signatureDeadline ) internal view returns (IMonoCooler.Authorization memory auth, IMonoCooler.Signature memory sig)`
- L408: `function _fundTreasury(MockERC4626 vaultToken_, address trsry_) internal`
- L417: `function _createNewClearinghouse( MockERC4626 vaultToken_ ) internal returns (Clearinghouse newClearinghouse)`
- L475: `function _expectRevert_disabled() internal`
- L479: `function _assertTokenBalances( address wallet_, uint256 collateralTokenBalance_, uint256 usdsBalance_, uint256 daiBalance_ ) internal view`
- L502: `function _assertCoolerV2Loan( address wallet_, uint256 collateralBalance_, uint256 debtBalance_ ) internal view`
- L513: `function _assertAuthorization( address account_, uint256 nonce_, uint96 deadline_ ) internal view`
- L526: `function _assertCoolerV1Loans(bool isUsds_, uint256 numLoans_) internal view`
- L557: `function test_previewConsolidate_givenDisabled_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenDisabled`
- L573: `function test_previewConsolidate_givenCoolerDifferentFactory_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18)`
- L598: `function test_previewConsolidate_whenDuplicateCooler_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18)`
- L618: `function test_previewConsolidate_givenDebtTokenDifferent_reverts() public givenWalletHasCollateralToken(USER, 1e18)`
- L675: `function test_previewConsolidate_loanHasDifferentLender_reverts() public givenWalletHasCollateralToken(USER, 1e18)`
- L701: `function test_previewConsolidate_givenNoLoans() public`
- L716: `function test_previewConsolidate_givenRepaidLoan() public givenWalletHasCollateralToken(USER, 2e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasRepaidLoan(USER, true, 0)`
- L737: `function test_previewConsolidate() public givenWalletHasCollateralToken(USER, 3e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasLoan(USER, true, 2e18)`
- L824: `function test_consolidate_givenDisabled_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenDisabled`
- L842: `function test_consolidate_givenCoolerDifferentFactory_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18)`
- L868: `function test_consolidate_givenCoolerDifferentFactory() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorizationSignatureSet(USER, USER_PK)`
- L927: `function test_consolidate_givenDifferentOwner_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasCollateralToken(address(this), 1e18) givenWalletHasLoan(address(this), true, 1e18)`
- L945: `function test_consolidate_whenDuplicateCooler_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18)`
- L972: `function test_consolidate_givenDebtTokenDifferent_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorization`
- L1032: `function test_consolidate_givenSpendingCollateralNotApproved_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18)`
- L1048: `function test_consolidate_loanHasDifferentLender_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorization`
- L1077: `function test_consolidate_givenAuthorization() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorization`
- L1112: `function test_consolidate_givenNoAuthorization_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18)`
- L1129: `function test_consolidate_whenNewOwnerIsGiven_whenNewOwnerAccountDoesNotMatch_reverts() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorizationSignatureSet(USER2, USER2_PK)`
- L1153: `function test_consolidate_whenNewOwnerIsGiven() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorizationSignatureSet(USER2, USER2_PK)`
- L1190: `function test_consolidate_givenDaiClearinghouse() public givenWalletHasCollateralToken(USER, 2e18) givenDaiClearinghouseIsEnabled givenWalletHasLoan(USER, false, 1e18) givenWalletHasLoan(USER, false, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 2e18) givenAuthorizationSignatureSet(USER, USER_PK)`
- L1233: `function test_consolidate_givenMultipleClearinghouses() public givenWalletHasCollateralToken(USER, 2e18) givenDaiClearinghouseIsEnabled givenWalletHasLoan(USER, true, 1e18) givenWalletHasLoan(USER, false, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 2e18) givenAuthorizationSignatureSet(USER, USER_PK)`
- L1276: `function test_consolidate_whenDelegationRequestsAreGiven() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorizationSignatureSet(USER, USER_PK) givenDelegationRequest(1e18)`
- L1316: `function test_consolidate_whenAuthorizationSignatureIsGiven() public givenWalletHasCollateralToken(USER, 1e18) givenWalletHasLoan(USER, true, 1e18) givenWalletHasApprovedMigratorSpendingCollateral(USER, 1e18) givenAuthorizationSignatureSet(USER, USER_PK)`
- L1352: `function test_consolidate_fuzz( uint256 loanOneCollateral_, uint256 loanTwoCollateral_ ) public givenDaiClearinghouseIsEnabled givenAuthorizationSignatureSet(USER, USER_PK)`
- L1416: `function test_constructor_givenDuplicateCoolerFactory_reverts() public`
- L1441: `function test_constructor_givenZeroAddress_reverts() public`
- L1465: `function test_constructor_givenMultipleCoolerFactories() public`
- L1508: `function test_addCoolerFactory_givenNotOwner_reverts(address caller_) public`
- L1521: `function test_addCoolerFactory_duplicateCoolerFactory_reverts() public`
- L1532: `function test_addCoolerFactory_zeroAddress_reverts() public`
- L1543: `function test_addCoolerFactory() public`
- L1576: `function test_removeCoolerFactory_givenNotOwner_reverts(address caller_) public`
- L1587: `function test_removeCoolerFactory_coolerFactoryNotFound_reverts() public`
- L1600: `function test_removeCoolerFactory() public`
- L1613: `function test_removeCoolerFactory_multipleCoolerFactories() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BondCallback.t.sol

구분: test / 정의: MockOhm, BondCallbackTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/bonds/BondFixedTermSDA.sol`, `src/test/lib/bonds/BondAggregator.sol`, `src/test/lib/bonds/BondFixedTermTeller.sol`, `src/test/lib/bonds/interfaces/IBondSDA.sol`, `solmate/auth/authorities/RolesAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockPrice.sol`, `interfaces/IBondSDA.sol`, `interfaces/IBondAggregator.sol`, `libraries/FullMath.sol`, `modules/RANGE/OlympusRange.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `policies/Operator.sol`, `policies/BondCallback.sol`, `src/Kernel.sol`

- L35: `constructor( string memory _name, string memory _symbol, uint8 _decimals ) ERC20(_name, _symbol, _decimals)`
- L41: `function mint(address to, uint256 value) public virtual`
- L45: `function burnFrom(address from, uint256 value) public virtual`
- L90: `function setUp() public`
- L289: `function createMarket( ERC20 quoteToken, ERC20 payoutToken, int8 _quotePriceDecimals, int8 _payoutPriceDecimals, uint256 priceSignificand ) internal returns (uint256 id_)`
- L348: `function test_configureDependencies() public`
- L362: `function test_requestPermissions() public`
- L387: `function testCorrectness_callback() public`
- L492: `function testCorrectness_callbackMustReceiveTokens() public`
- L531: `function testCorrectness_OnlyWhitelistedMarketsCanCallback() public`
- L577: `function testCorrectness_whitelist() public`
- L717: `function testCorrectness_blacklist() public`
- L736: `function testCorrectness_setOperator() public`
- L751: `function testCorrectness_useWrappedVersion() public`
- L765: `function testCorrectness_batchToTreasury() public`
- L870: `function testCorrectness_amountsForMarket() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BondManager.t.sol

구분: test / 정의: BondManagerTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `forge-std/console2.sol`, `src/external/OlympusERC20.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `../modules/MINTR.t.sol`, `src/Kernel.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/BondCallback.sol`, `policies/BondManager.sol`, `policies/RolesAdmin.sol`, `solmate/auth/authorities/RolesAuthority.sol`, `src/test/mocks/MockAggregator.sol`, `src/test/mocks/MockFixedExpirySDA.sol`, `src/test/mocks/MockFixedExpiryTeller.sol`, `src/test/mocks/MockEasyAuction.sol`, `interfaces/IBondAggregator.sol`

- L75: `function setUp() public`
- L166: `function test_configureDependencies() public`
- L180: `function test_requestPermissions() public`
- L205: `function testCorrectness_setFixedExpiryParametersRequiresRole(address user_) public`
- L225: `function testCorrectness_correctlySetsFixedExpiryParameters() public`
- L274: `function testCorrectness_setBatchParametersRequiresRole(address user_) public`
- L293: `function testCorrectness_correctlySetsBatchParameters() public`
- L337: `function testCorrectness_setCallbackRequiresRole(address user_) public`
- L350: `function testCorrectness_correctlySetsCallbackAddress() public`
- L370: `function _createBondSetup() internal`
- L384: `function testCorrectness_createFixedExpiryRequiresRole(address user_) public`
- L397: `function testCorrectness_createFixedExpiryLaunchesMarket() public`
- L432: `function _closeMarketSetup() internal`
- L447: `function testCorrectness_closeFixedExpiryRequiresRole(address user_) public`
- L462: `function testCorrectness_closeFixedExpiryClosesMarket() public`
- L477: `function _createGnosisSetup() internal`
- L488: `function testCorrectness_createBatchAuctionRequiresRole(address user_) public`
- L503: `function testCorrectness_correctlyLaunchesBatchAuction() public`
- L531: `function _settleGnosisSetup() internal`
- L544: `function testCorrectness_settleBatchAuctionRequiresRole(address user_) public`
- L560: `function testCorrectness_settlesGnosisAuction() public`
- L578: `function testCorrectness_emergencyShutdownFixedExpiryMarketRequiresRole(address user_) public`
- L593: `function testCorrectness_closesMarketOnAuctioneer() public`
- L618: `function testCorrectness_blacklistsMarketOnCallback() public`
- L647: `function testCorrectness_emergencySetApprovalRequiresRole(address user_) public`
- L660: `function testCorrectness_setsCorrectOhmApproval(uint256 amount_) public`
- L676: `function testCorrectness_emergencyWithdrawRequiresRole(address user_) public`
- L689: `function testCorrectness_emergencyWithdrawSendsOhmToTreasury(uint256 amount_) public`
- L711: `function _userPathSetup() internal`
- L733: `function testCorrectness_createsMultipleMarkets1() public`
- L760: `function testCorrectness_createsMultipleMarkets2() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultLidoFork.t.sol

구분: test / 정의: ISteth, IWsteth, BLVaultLidoTestFork

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/external/OlympusERC20.sol`, `src/interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/BLVaultManagerLido.sol`, `policies/BoostedLiquidity/BLVaultLido.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L31: `function submit(address _referral) external payable returns (uint256)`
- L35: `function wrap(uint256 _amount) external returns (uint256)`
- L82: `function setUp() public`
- L323: `function testCorrectness_depositCanOnlyBeCalledWhenManagerIsActive() public`
- L335: `function testCorrectness_depositCanOnlyBeCalledByTheVaultOwner() public`
- L344: `function testCorrectness_depositCorrectlyIncreasesState() public`
- L366: `function testCorrectness_depositCorrectlyDeploysLiquidity() public`
- L393: `function _withdrawSetup() internal`
- L401: `function testCorrectness_withdrawCanOnlyBeCalledByTheVaultOwner() public`
- L412: `function testCorrectness_withdrawCorrectlyDecreasesState() public`
- L430: `function testCorrectness_withdrawCorrectlyWithdrawsLiquidity() public`
- L464: `function testCorrectness_claimRewardsCanOnlyBeCalledWhenManagerIsActive() public`
- L476: `function testCorrectness_claimRewardsCanOnlyBeCalledByTheVaultOwner() public`
- L513: `function testCorrectness_getLpBalance() public`
- L528: `function testCorrectness_getUserPairShare() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultLidoMocks.t.sol

구분: test / 정의: MockWsteth, BLVaultLidoTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockPriceFeed.sol`, `src/test/mocks/BalancerMocks.sol`, `src/test/mocks/AuraMocks.sol`, `src/external/OlympusERC20.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/BLVaultManagerLido.sol`, `policies/BoostedLiquidity/BLVaultLido.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L32: `constructor( string memory _name, string memory _symbol, uint8 _decimals ) ERC20(_name, _symbol, _decimals)`
- L38: `function mint(address to, uint256 value) public`
- L42: `function burnFrom(address from, uint256 value) public`
- L46: `function stEthPerToken() public pure returns (uint256)`
- L91: `function setUp() public`
- L269: `function testCorrectness_depositCanOnlyBeCalledWhenManagerIsActive() public`
- L281: `function testCorrectness_depositCanOnlyBeCalledByTheVaultOwner(address attacker_) public`
- L295: `function testCorrectness_depositCorrectlyIncreasesState(uint256 depositAmount_) public`
- L322: `function testCorrectness_depositCorrectlyDeploysLiquidity() public`
- L339: `function testCorrectness_depositCorrectlyDeploysLiquidityOracleValueLow() public`
- L359: `function testCorrectness_depositCorrectlyDeploysLiquidityOracleValueHigh() public`
- L389: `function _withdrawSetup() internal`
- L398: `function testCorrectness_withdrawFailsIfCooldownPeriodHasNotPassed() public`
- L411: `function testCorrectness_withdrawCanOnlyBeCalledByTheVaultOwner(address attacker_) public`
- L427: `function testCorrectness_withdrawFailsIfNotEnoughWstethWillBeSent() public`
- L441: `function testCorrectness_withdrawCorrectlyDecreasesState(uint256 withdrawAmount_) public`
- L461: `function testCorrectness_withdrawCorrectlyWithdrawsLiquidity() public`
- L482: `function testCorrectness_withdrawCorrectlyWithdrawsLiquidityPriceDiff() public`
- L517: `function testCorrectness_claimRewardsCanOnlyBeCalledWhenManagerIsActive() public`
- L529: `function testCorrectness_claimRewardsCanOnlyBeCalledByTheVaultOwner(address attacker_) public`
- L543: `function testCorrectness_claimRewardsCorrectlyClaims() public`
- L565: `function testCorrectness_getLpBalance(uint256 depositAmount_) public`
- L593: `function testCorrectness_getUserPairShare(uint256 depositAmount_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultLusdFork.t.sol

구분: test / 정의: BLVaultLusdTestFork

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/external/OlympusERC20.sol`, `src/interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManager.sol`, `policies/BoostedLiquidity/BLVaultManagerLusd.sol`, `policies/BoostedLiquidity/BLVaultLusd.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L74: `function setUp() public`
- L288: `function testCorrectness_depositCanOnlyBeCalledWhenManagerIsActive() public`
- L300: `function testCorrectness_depositCanOnlyBeCalledByTheVaultOwner() public`
- L358: `function _withdrawSetup() internal`
- L429: `function testCorrectness_claimRewardsCanOnlyBeCalledWhenManagerIsActive() public`
- L441: `function testCorrectness_claimRewardsCanOnlyBeCalledByTheVaultOwner() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultLusdMocks.t.sol

구분: test / 정의: BLVaultLusdTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockPriceFeed.sol`, `src/test/mocks/BalancerMocks.sol`, `src/test/mocks/AuraMocks.sol`, `src/external/OlympusERC20.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/BLVaultManagerLusd.sol`, `policies/BoostedLiquidity/BLVaultLusd.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L75: `function setUp() public`
- L253: `function _calculateBptOut( uint256 lusdAmount_, uint256 ohmAmount_ ) internal pure returns (uint256)`
- L272: `function testCorrectness_depositCanOnlyBeCalledWhenManagerIsActive() public`
- L284: `function testCorrectness_depositCanOnlyBeCalledByTheVaultOwner(address attacker_) public`
- L298: `function testCorrectness_depositCorrectlyIncreasesState(uint256 depositAmount_) public`
- L325: `function testCorrectness_depositCorrectlyDeploysLiquidity() public`
- L346: `function testCorrectness_depositCorrectlyDeploysLiquidityOracleValueLow() public`
- L370: `function testCorrectness_depositCorrectlyDeploysLiquidityOracleValueHigh() public`
- L400: `function _withdrawSetup() internal`
- L409: `function testCorrectness_withdrawFailsIfCooldownPeriodHasNotPassed() public`
- L422: `function testCorrectness_withdrawCanOnlyBeCalledByTheVaultOwner(address attacker_) public`
- L438: `function testCorrectness_withdrawFailsIfNotEnoughLusdWillBeSent() public`
- L452: `function testCorrectness_withdrawCorrectlyDecreasesState(uint256 withdrawAmount_) public`
- L472: `function testCorrectness_withdrawCorrectlyWithdrawsLiquidity() public`
- L493: `function testCorrectness_withdrawCorrectlyWithdrawsLiquidityPriceDiff() public`
- L534: `function testCorrectness_claimRewardsCanOnlyBeCalledWhenManagerIsActive() public`
- L546: `function testCorrectness_claimRewardsCanOnlyBeCalledByTheVaultOwner(address attacker_) public`
- L560: `function testCorrectness_claimRewardsCorrectlyClaims() public`
- L575: `function testCorrectness_claimRewardsFee() public`
- L611: `function testCorrectness_claimRewardsFee_extraRewards() public`
- L665: `function testCorrectness_getLpBalance(uint256 depositAmount_) public`
- L693: `function testCorrectness_getUserPairShare(uint256 depositAmount_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultManagerLidoFork.t.sol

구분: test / 정의: ISteth, IWsteth, BLVaultManagerLidoTestFork

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/external/OlympusERC20.sol`, `src/interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/BLVaultManagerLido.sol`, `policies/BoostedLiquidity/BLVaultLido.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L31: `function submit(address _referral) external payable returns (uint256)`
- L35: `function wrap(uint256 _amount) external returns (uint256)`
- L78: `function setUp() public`
- L310: `function testCorrectness_deployVaultFailsWhenBLInactive() public`
- L320: `function testCorrectness_deployVaultCanBeCalledByAnyone() public`
- L334: `function testCorrectness_deployVaultFailsIfUserAlreadyHasVault() public`
- L347: `function testCorrectness_deployVaultCorrectlyClonesVault() public`
- L368: `function testCorrectness_deployVaultCorrectlyTracksVaultState() public`
- L384: `function _createVault() internal returns (address)`
- L391: `function testCorrectness_mintOhmToVaultFailsWhenBLInactive() public`
- L401: `function testCorrectness_mintOhmToVaultCanOnlyBeCalledByApprovedVault( address attacker_ ) public`
- L418: `function testCorrectness_mintOhmToVaultCannotMintBeyondLimit(uint256 amount_) public`
- L435: `function testCorrectness_mintOhmToVaultIncreasesDeployedOhmValue(uint256 amount_) public`
- L451: `function testCorrectness_mintOhmToVaultMintsToCorrectAddress() public`
- L471: `function testCorrectness_burnOhmFromVaultFailsWhenBLInactive() public`
- L481: `function testCorrectness_burnOhmFromVaultCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L504: `function testCorrectness_burnOhmFromVaultCorrectlyUpdatesState(uint256 amount_) public`
- L539: `function testCorrectness_burnOhmFromVaultBurnsFromCorrectAddress() public`
- L562: `function testCorrectness_increaseTotalLpFailsWhenInactive() public`
- L572: `function testCorrectness_increaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L591: `function testCorrectness_increaseTotalLpCorrectlyIncreasesValue(uint256 amount_) public`
- L610: `function testCorrectness_decreaseTotalLpFailsWhenBLInactive() public`
- L620: `function testCorrectness_decreaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L641: `function testCorrectness_decreaseTotalLpCorrectlyDecreasesValue(uint256 amount_) public`
- L666: `function testCorrectness_getLpBalance() public`
- L685: `function testCorrectness_getUserPairShare() public`
- L704: `function testCorrectness_getMaxDeposit() public`
- L723: `function testCorrectness_getRewardTokens() public`
- L735: `function testCorrectness_getRewardRate() public`
- L746: `function testCorrectness_getPoolOhmShare() public`
- L766: `function testCorrectness_getOhmTknPrice() public`
- L775: `function testCorrectness_getTknOhmPrice() public`
- L790: `function testCorrectness_setLimitCanOnlyBeCalledByAdmin() public`
- L801: `function testCorrectness_setLimitCannotSetLimitBelowCurrentDeployedOhm() public`
- L815: `function testCorrectness_setLimitCorrectlySetsLimit(uint256 limit_) public`
- L828: `function testCorrectness_setFeeCanOnlyBeCalledByAdmin() public`
- L839: `function testCorrectness_setFeeCannotSetFeeAbove100(uint64 fee_) public`
- L848: `function testCorrectness_setFeeCorrectlySetsFee(uint64 fee_) public`
- L862: `function testCorrectness_changeUpdateThresholdsCanOnlyBeCalledByAdmin() public`
- L873: `function testCorrectness_changeUpdateThresholdsCorrectlySetsThresholds( uint48 ohmPriceThreshold_, uint48 ethPriceThreshold_, uint48 stethPriceThreshold_ ) public`
- L899: `function testCorrectness_activateCanOnlyBeCalledByAdmin() public`
- L910: `function testCorrectness_activateCorrectlySetsIsLidoBLVaultActive() public`
- L930: `function testCorrectness_deactivateCanOnlyBeCalledByAdmin() public`
- L941: `function testCorrectness_deactivateCorrectlySetsIsLidoBLVaultActive() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultManagerLidoMocks.t.sol

구분: test / 정의: MockWsteth, BLVaultManagerLidoTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockPriceFeed.sol`, `src/test/mocks/BalancerMocks.sol`, `src/test/mocks/AuraMocks.sol`, `src/external/OlympusERC20.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/BLVaultManagerLido.sol`, `policies/BoostedLiquidity/BLVaultLido.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultLido.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L34: `constructor( string memory _name, string memory _symbol, uint8 _decimals ) ERC20(_name, _symbol, _decimals)`
- L40: `function mint(address to, uint256 value) public`
- L44: `function burnFrom(address from, uint256 value) public`
- L48: `function stEthPerToken() public pure returns (uint256)`
- L89: `function setUp() public`
- L257: `function testCorrectness_deployVaultFailsWhenBLInactive() public`
- L267: `function testCorrectness_deployVaultCanBeCalledByAnyone(address user_) public`
- L272: `function testCorrectness_deployVaultFailsIfUserAlreadyHasVault() public`
- L285: `function testCorrectness_deployVaultCorrectlyClonesVault() public`
- L306: `function testCorrectness_deployVaultCorrectlyTracksVaultState(address user_) public`
- L322: `function _createVault() internal returns (address)`
- L329: `function testCorrectness_mintOhmToVaultFailsWhenBLInactive() public`
- L339: `function testCorrectness_mintOhmToVaultCanOnlyBeCalledByApprovedVault( address attacker_ ) public`
- L356: `function testCorrectness_mintOhmToVaultCannotMintBeyondLimit(uint256 amount_) public`
- L373: `function testCorrectness_mintOhmToVaultIncreasesDeployedOhmValue(uint256 amount_) public`
- L389: `function testCorrectness_mintOhmToVaultMintsToCorrectAddress() public`
- L409: `function testCorrectness_burnOhmFromVaultFailsWhenBLInactive() public`
- L419: `function testCorrectness_burnOhmFromVaultCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L442: `function testCorrectness_burnOhmFromVaultCorrectlyUpdatesState(uint256 amount_) public`
- L477: `function testCorrectness_burnOhmFromVaultBurnsFromCorrectAddress() public`
- L500: `function testCorrectness_increaseTotalLpFailsWhenInactive() public`
- L510: `function testCorrectness_increaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L529: `function testCorrectness_increaseTotalLpCorrectlyIncreasesValue(uint256 amount_) public`
- L548: `function testCorrectness_decreaseTotalLpFailsWhenBLInactive() public`
- L558: `function testCorrectness_decreaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L579: `function testCorrectness_decreaseTotalLpCorrectlyDecreasesValue(uint256 amount_) public`
- L604: `function testCorrectness_getLpBalance() public`
- L623: `function testCorrectness_getUserPairShare() public`
- L642: `function testCorrectness_getOutstandingRewards() public`
- L663: `function testCorrectness_getMaxDeposit() public`
- L680: `function testCorrectness_getRewardTokens() public view`
- L691: `function testCorrectness_getRewardRate() public view`
- L700: `function testCorrectness_getPoolOhmShare() public`
- L721: `function testCorrectness_getOhmSupplyChangeData() public`
- L760: `function testCorrectness_getOhmTknPrice() public`
- L780: `function testCorrectness_getTknOhmPrice() public`
- L807: `function testCorrectness_setLimitCanOnlyBeCalledByAdmin(address attacker_) public`
- L820: `function testCorrectness_setLimitCannotSetLimitBelowCurrentDeployedOhm() public`
- L834: `function testCorrectness_setLimitCorrectlySetsLimit(uint256 limit_) public`
- L842: `function testCorrectness_setLimitTakesBurnedOhmIntoConsideration() public`
- L871: `function testCorrectness_setFeeCanOnlyBeCalledByAdmin(address attacker_) public`
- L884: `function testCorrectness_setFeeCannotSetFeeAbove100(uint64 fee_) public`
- L893: `function testCorrectness_setFeeCorrectlySetsFee(uint64 fee_) public`
- L907: `function testCorrectness_changeUpdateThresholdsCanOnlyBeCalledByAdmin( address attacker_ ) public`
- L922: `function testCorrectness_changeUpdateThresholdsCorrectlySetsThresholds( uint48 ohmPriceThreshold_, uint48 ethPriceThreshold_, uint48 stethPriceThreshold_ ) public`
- L947: `function testCorrectness_activateCanOnlyBeCalledByAdmin(address attacker_) public`
- L960: `function testCorrectness_activateCorrectlySetsIsLidoBLVaultActive() public`
- L980: `function testCorrectness_deactivateCanOnlyBeCalledByAdmin(address attacker_) public`
- L993: `function testCorrectness_deactivateCorrectlySetsIsLidoBLVaultActive() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultManagerLusdFork.t.sol

구분: test / 정의: BLVaultManagerLusdTestFork

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/external/OlympusERC20.sol`, `src/interfaces/AggregatorV2V3Interface.sol`, `policies/BoostedLiquidity/interfaces/IBalancer.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/interfaces/IBLVaultManager.sol`, `policies/BoostedLiquidity/BLVaultManagerLusd.sol`, `policies/BoostedLiquidity/BLVaultLusd.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L71: `function setUp() public`
- L275: `function testCorrectness_deployVaultFailsWhenBLInactive() public`
- L285: `function testCorrectness_deployVaultCanBeCalledByAnyone() public`
- L299: `function testCorrectness_deployVaultFailsIfUserAlreadyHasVault() public`
- L312: `function testCorrectness_deployVaultCorrectlyClonesVault() public`
- L333: `function testCorrectness_deployVaultCorrectlyTracksVaultState() public`
- L349: `function _createVault() internal returns (address)`
- L356: `function testCorrectness_mintOhmToVaultFailsWhenBLInactive() public`
- L366: `function testCorrectness_mintOhmToVaultCanOnlyBeCalledByApprovedVault( address attacker_ ) public`
- L383: `function testCorrectness_mintOhmToVaultCannotMintBeyondLimit(uint256 amount_) public`
- L400: `function testCorrectness_mintOhmToVaultIncreasesDeployedOhmValue(uint256 amount_) public`
- L416: `function testCorrectness_mintOhmToVaultMintsToCorrectAddress() public`
- L436: `function testCorrectness_burnOhmFromVaultFailsWhenBLInactive() public`
- L446: `function testCorrectness_burnOhmFromVaultCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L469: `function testCorrectness_burnOhmFromVaultCorrectlyUpdatesState(uint256 amount_) public`
- L504: `function testCorrectness_burnOhmFromVaultBurnsFromCorrectAddress() public`
- L527: `function testCorrectness_increaseTotalLpFailsWhenInactive() public`
- L537: `function testCorrectness_increaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L556: `function testCorrectness_increaseTotalLpCorrectlyIncreasesValue(uint256 amount_) public`
- L575: `function testCorrectness_decreaseTotalLpFailsWhenBLInactive() public`
- L585: `function testCorrectness_decreaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L606: `function testCorrectness_decreaseTotalLpCorrectlyDecreasesValue(uint256 amount_) public`
- L669: `function testCorrectness_getMaxDeposit() public`
- L688: `function testCorrectness_getRewardTokens() public`
- L699: `function testCorrectness_getRewardRate() public`
- L730: `function testCorrectness_getOhmTknPrice() public`
- L739: `function testCorrectness_getTknOhmPrice() public`
- L754: `function testCorrectness_setLimitCanOnlyBeCalledByAdmin() public`
- L765: `function testCorrectness_setLimitCannotSetLimitBelowCurrentDeployedOhm() public`
- L779: `function testCorrectness_setLimitCorrectlySetsLimit(uint256 limit_) public`
- L792: `function testCorrectness_setFeeCanOnlyBeCalledByAdmin() public`
- L803: `function testCorrectness_setFeeCannotSetFeeAbove100(uint64 fee_) public`
- L812: `function testCorrectness_setFeeCorrectlySetsFee(uint64 fee_) public`
- L826: `function testCorrectness_changeUpdateThresholdsCanOnlyBeCalledByAdmin() public`
- L837: `function testCorrectness_changeUpdateThresholdsCorrectlySetsThresholds( uint48 ohmPriceThreshold_, uint48 ethPriceThreshold_, uint48 lusdPriceThreshold_ ) public`
- L863: `function testCorrectness_activateCanOnlyBeCalledByAdmin() public`
- L874: `function testCorrectness_activateCorrectlySetsIsLusdBLVaultActive() public`
- L894: `function testCorrectness_deactivateCanOnlyBeCalledByAdmin() public`
- L905: `function testCorrectness_deactivateCorrectlySetsIsLusdBLVaultActive() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/BoostedLiquidity/BLVaultManagerLusdMocks.t.sol

구분: test / 정의: BLVaultManagerLusdTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockPriceFeed.sol`, `src/test/mocks/BalancerMocks.sol`, `src/test/mocks/AuraMocks.sol`, `src/external/OlympusERC20.sol`, `policies/BoostedLiquidity/interfaces/IAura.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/BLREG/OlympusBoostedLiquidityRegistry.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BoostedLiquidity/BLVaultManagerLusd.sol`, `policies/BoostedLiquidity/BLVaultLusd.sol`, `policies/BoostedLiquidity/interfaces/IBLVault.sol`, `src/Kernel.sol`, `forge-std/console2.sol`

- L71: `function setUp() public`
- L246: `function testCorrectness_deployVaultFailsWhenBLInactive() public`
- L256: `function testCorrectness_deployVaultCanBeCalledByAnyone(address user_) public`
- L261: `function testCorrectness_deployVaultFailsIfUserAlreadyHasVault() public`
- L274: `function testCorrectness_deployVaultCorrectlyClonesVault() public`
- L295: `function testCorrectness_deployVaultCorrectlyTracksVaultState(address user_) public`
- L311: `function _createVault() internal returns (address)`
- L318: `function testCorrectness_mintOhmToVaultFailsWhenBLInactive() public`
- L328: `function testCorrectness_mintOhmToVaultCanOnlyBeCalledByApprovedVault( address attacker_ ) public`
- L345: `function testCorrectness_mintOhmToVaultCannotMintBeyondLimit(uint256 amount_) public`
- L362: `function testCorrectness_mintOhmToVaultIncreasesDeployedOhmValue(uint256 amount_) public`
- L378: `function testCorrectness_mintOhmToVaultMintsToCorrectAddress() public`
- L398: `function testCorrectness_burnOhmFromVaultFailsWhenBLInactive() public`
- L408: `function testCorrectness_burnOhmFromVaultCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L431: `function testCorrectness_burnOhmFromVaultCorrectlyUpdatesState(uint256 amount_) public`
- L466: `function testCorrectness_burnOhmFromVaultBurnsFromCorrectAddress() public`
- L489: `function testCorrectness_increaseTotalLpFailsWhenInactive() public`
- L499: `function testCorrectness_increaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L518: `function testCorrectness_increaseTotalLpCorrectlyIncreasesValue(uint256 amount_) public`
- L537: `function testCorrectness_decreaseTotalLpFailsWhenBLInactive() public`
- L547: `function testCorrectness_decreaseTotalLpCanOnlyBeCalledByAnApprovedVault( address attacker_ ) public`
- L568: `function testCorrectness_decreaseTotalLpCorrectlyDecreasesValue(uint256 amount_) public`
- L593: `function testCorrectness_getLpBalance() public`
- L616: `function testCorrectness_getUserPairShare() public`
- L639: `function testCorrectness_getOutstandingRewards() public`
- L660: `function testCorrectness_getMaxDeposit() public`
- L677: `function testCorrectness_getRewardTokens() public view`
- L685: `function testCorrectness_getRewardTokens_extraRewards() public`
- L708: `function testCorrectness_getRewardRate_bal() public view`
- L714: `function testCorrectness_getRewardRate_aura() public view`
- L721: `function testCorrectness_getRewardRate_extraRewards() public`
- L736: `function testCorrectness_getRewardRate_otherToken() public view`
- L746: `function testCorrectness_getPoolOhmShare() public`
- L768: `function testCorrectness_getPoolOhmShare_zeroTotalSupply() public`
- L796: `function testCorrectness_getOhmSupplyChangeData() public`
- L850: `function testCorrectness_getOhmTknPrice() public`
- L864: `function testCorrectness_getTknOhmPrice() public`
- L879: `function testCorrectness_getOhmTknPoolPrice() public`
- L891: `function testCorrectness_getOhmTknPoolPrice_empty() public`
- L908: `function testCorrectness_setLimitCanOnlyBeCalledByAdmin(address attacker_) public`
- L921: `function testCorrectness_setLimitCannotSetLimitBelowCurrentDeployedOhm() public`
- L935: `function testCorrectness_setLimitCorrectlySetsLimit(uint256 limit_) public`
- L943: `function testCorrectness_setLimitTakesBurnedOhmIntoConsideration() public`
- L972: `function testCorrectness_setFeeCanOnlyBeCalledByAdmin(address attacker_) public`
- L985: `function testCorrectness_setFeeCannotSetFeeAbove100(uint64 fee_) public`
- L994: `function testCorrectness_setFeeCorrectlySetsFee(uint64 fee_) public`
- L1008: `function testCorrectness_changeUpdateThresholdsCanOnlyBeCalledByAdmin( address attacker_ ) public`
- L1023: `function testCorrectness_changeUpdateThresholdsCorrectlySetsThresholds( uint48 ohmPriceThreshold_, uint48 ethPriceThreshold_, uint48 lusdPriceThreshold_ ) public`
- L1048: `function testCorrectness_activateCanOnlyBeCalledByAdmin(address attacker_) public`
- L1061: `function testCorrectness_activateCorrectlySetsIsLusdBLVaultActive() public`
- L1081: `function testCorrectness_deactivateCanOnlyBeCalledByAdmin(address attacker_) public`
- L1094: `function testCorrectness_deactivateCorrectlySetsIsLusdBLVaultActive() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Burner.t.sol

구분: test / 정의: BurnerTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/mocks/MockOhm.sol`, `policies/Burner.sol`, `policies/RolesAdmin.sol`, `src/Kernel.sol`, `src/periphery/interfaces/IEnabler.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/TRSRY/OlympusTreasury.sol`

- L46: `function setUp() public`
- L143: `function test_configureDependencies() public`
- L157: `function test_requestPermissions() public view`
- L213: `function testFuzz_burnFromTreasury(uint256 amount_) public`
- L230: `function testRevert_burnFromTreasury_zeroAmount() public`
- L238: `function testRevert_burnFromTreasury_exceedsBalance() public`
- L248: `function testRevert_burnFromTreasury_invalidCategory() public`
- L256: `function testRevert_burnFromTreasury_accessControl() public`
- L264: `function testFuzz_burnFrom(uint256 amount_) public`
- L281: `function testRevert_burnFrom_zeroAmount() public`
- L289: `function testRevert_burnFrom_exceedsBalance() public`
- L299: `function testRevert_burnFrom_exceedsAllowance() public`
- L313: `function testRevert_burnFrom_invalidCategory() public`
- L321: `function testRevert_burnFrom_accessControl() public`
- L329: `function testFuzz_burn(uint256 amount_) public`
- L344: `function testRevert_burn_zeroAmount() public`
- L352: `function testRevert_burn_exceedsBalance() public`
- L362: `function testRevert_burn_invalidCategory() public`
- L370: `function testRevert_burn_accessControl() public`
- L387: `function testFuzz_addCategory(bytes32 category_) public`
- L409: `function testRevert_addCategory_categoryApproved() public`
- L417: `function test_removeCategory() public`
- L433: `function testRevert_removeCategory_categoryNotApproved() public`
- L445: `function test_getCategories() public view`
- L469: `function test_burnFromTreasury_whenDisabled_reverts() public givenDisabled`
- L475: `function test_burnFrom_whenDisabled_reverts() public givenDisabled`
- L481: `function test_burn_whenDisabled_reverts() public givenDisabled`
- L487: `function test_addCategory_whenDisabled_reverts() public givenDisabled`
- L493: `function test_removeCategory_whenDisabled_reverts() public givenDisabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Clearinghouse.t.sol

구분: test / 정의: ClearinghouseTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/mocks/MockOhm.sol`, `src/test/mocks/MockStaking.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `policies/RolesAdmin.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/CHREG/OlympusClearinghouseRegistry.sol`, `policies/Clearinghouse.sol`

- L97: `function setUp() public`
- L173: `function _fundUser(uint256 gohmAmount_) internal`
- L181: `function _createLoanForUser( uint256 loanAmount_ ) internal returns (Cooler cooler, uint256 gohmNeeded, uint256 loanID)`
- L196: `function _skip(uint256 seconds_) internal`
- L205: `function test_configureDependencies() public`
- L221: `function test_requestPermissions() public`
- L244: `function testRevert_lendToCooler_NotFromFactory() public`
- L253: `function testRevert_lendToCooler_NotGohmDai() public`
- L271: `function testFuzz_lendToCooler(uint256 loanAmount_) public`
- L321: `function testFuzz_extendLoan(uint256 loanAmount_, uint256 elapsed_, uint8 times_) public`
- L379: `function testFuzz_extendLoan_withPriorRepayment( uint256 loanAmount_, uint256 repay_, uint256 elapsed_, uint8 times_ ) public`
- L451: `function testRevert_extendLoan_NotFromFactory() public`
- L466: `function test_rebalance_pullFunds() public`
- L519: `function test_rebalance_returnFunds() public`
- L572: `function test_rebalance_deactivated_returnFunds() public`
- L586: `function testRevert_rebalance_early() public`
- L597: `function test_rebalance_pastDue() public`
- L607: `function test_sweepIntoSavingsVault() public`
- L619: `function test_defund() public`
- L636: `function testRevert_defund_gohm() public`
- L642: `function testRevert_defund_onlyRole() public`
- L650: `function test_emergencyShutdown() public`
- L675: `function testRevert_emergencyShutdown_onlyRole() public`
- L681: `function test_reactivate() public`
- L701: `function testRevert_restartAfterShutdown_onlyRole() public`
- L709: `function testFuzz_onRepay(uint256 loanAmount_, uint256 repayAmount_) public`
- L742: `function testRevert_onRepay_notFromFactory() public`
- L753: `function testFuzz_claimDefaulted(uint256 loanAmount_, uint256 elapsedTime_) public`
- L851: `function testRevert_claimDefaulted_inputLengthDiscrepancy() public`
- L864: `function testRevert_claimDefaulted_NotFromFactory() public`
- L879: `function testRevert_claimDefaulted_NotFromClearinghouse() public`
- L914: `function testFuzz_equivalentAuxiliarFunctions_fromPrincipal(uint256 principal_) public`
- L923: `function testFuzz_equivalentAuxiliarFunctions_fromCollateral(uint256 collateral_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ContractRegistryAdmin.t.sol

구분: test / 정의: ContractRegistryAdminTest, address, address, address

의존 import: `forge-std/Test.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/RolesAdmin.sol`, `src/modules/RGSTY/RGSTY.v1.sol`, `src/modules/RGSTY/OlympusContractRegistry.sol`, `src/policies/ContractRegistryAdmin.sol`

- L27: `function setUp() public`
- L71: `function test_registerImmutableContract_policyNotActive_reverts() public`
- L77: `function test_registerImmutableContract_callerDoesNotHaveRole_reverts() public givenPolicyIsActivated`
- L87: `function test_registerImmutableContract() public givenPolicyIsActivated givenAdminHasRole`
- L101: `function test_registerContract_policyNotActive_reverts() public`
- L107: `function test_registerContract_callerDoesNotHaveRole_reverts() public givenPolicyIsActivated givenAdminHasRole`
- L118: `function test_registerContract() public givenPolicyIsActivated givenAdminHasRole givenContractIsRegistered`
- L134: `function test_updateContract_policyNotActive_reverts() public`
- L140: `function test_updateContract_callerDoesNotHaveRole_reverts() public givenPolicyIsActivated givenAdminHasRole`
- L151: `function test_updateContract() public givenPolicyIsActivated givenAdminHasRole givenContractIsRegistered`
- L172: `function test_deregisterContract_policyNotActive_reverts() public`
- L178: `function test_deregisterContract_callerDoesNotHaveRole_reverts() public givenPolicyIsActivated givenAdminHasRole givenContractIsRegistered`
- L190: `function test_deregisterContract() public givenPolicyIsActivated givenAdminHasRole givenContractIsRegistered`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/ConvertibleDepositAuctioneerTest.sol

구분: test / 정의: ConvertibleDepositAuctioneerTest

의존 import: `forge-std/Test.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`, `src/policies/deposits/ConvertibleDepositAuctioneer.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/modules/MINTR/OlympusMinter.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/DEPOS/OlympusDepositPositionManager.sol`, `src/policies/RolesAdmin.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/deposits/DepositManager.sol`, `src/policies/deposits/ReceiptTokenManager.sol`, `src/policies/utils/PolicyAdmin.sol`

- L90: `function setUp() public`
- L112: `function _createStack() internal`
- L183: `function _expectRoleRevert(bytes32 role_) internal`
- L187: `function _expectRevertNotAuthorised() internal`
- L191: `function _expectNotEnabledRevert() internal`
- L195: `function _expectNotDisabledRevert() internal`
- L199: `function _expectDepositAssetAndPeriodNotEnabledRevert( IERC20 depositAsset_, uint8 depositPeriod_ ) internal`
- L214: `function _expectDepositPeriodInvalidState( IERC20 depositAsset_, uint8 depositPeriod_, bool isEnabled_ ) internal`
- L231: `function _assertAuctionParameters( uint256 target_, uint256 tickSize_, uint256 minPrice_ ) internal view`
- L244: `function _assertPreviousTick( uint256 capacity_, uint256 price_, uint256 tickSize_, uint48 lastUpdate_ ) internal view`
- L259: `function _assertDayState(uint256 convertible_) internal view`
- L265: `function _assertAuctionResults( int256 resultOne_, int256 resultTwo_, int256 resultThree_, int256 resultFour_, int256 resultFive_, int256 resultSix_, int256 resultSeven_ ) internal view`
- L286: `function _assertAuctionResultsEmpty(uint8 length_) internal view`
- L295: `function _assertAuctionResults(int256[] memory auctionResults_) internal view`
- L308: `function _assertAuctionResultsNextIndex(uint8 nextIndex_) internal view`
- L312: `function _assertPeriodEnabled( uint8 depositPeriod_, uint256 otherDepositPeriodCount_ ) internal view`
- L386: `function _mintReserveToken(address to_, uint256 amount_) internal`
- L395: `function _approveReserveTokenSpending( address owner_, address spender_, uint256 amount_ ) internal`
- L419: `function _setAuctionParameters(uint256 target_, uint256 tickSize_, uint256 minPrice_) internal`
- L439: `function _bid(address owner_, uint256 deposit_) internal`
- L445: `function _mintAndApprove(address owner_, uint256 deposit_) internal`
- L453: `function _mintAndBid(address owner_, uint256 deposit_) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/LimitOrders.t.sol

구분: test / 정의: MockPositionNFT, CDAuctioneerLimitOrdersTest, is, is, is

의존 import: `@forge-std-1.9.6/Test.sol`, `src/test/mocks/MockConvertibleDepositAuctioneer.sol`, `src/test/mocks/MockDepositManager.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`, `@openzeppelin-5.3.0/interfaces/draft-IERC6093.sol`, `src/periphery/interfaces/IEnabler.sol`, `@openzeppelin-5.3.0/token/ERC20/ERC20.sol`, `@openzeppelin-5.3.0/token/ERC721/ERC721.sol`, `src/policies/deposits/LimitOrders.sol`, `src/policies/interfaces/deposits/ILimitOrders.sol`, `src/Kernel.sol`

- L35: `constructor() ERC721("Position", "POS")`
- L37: `function mint(address to) external returns (uint256 tokenId)`
- L84: `function setUp() public`
- L159: `function _disableContract() internal`
- L169: `function _accrueYield(uint256 amount_) internal`
- L180: `function _checkOrderInvariants( OrderParams memory orderParams_ ) internal view returns ( uint256 depositBudget, uint256 incentiveBudget, uint256 depositSpent, uint256 incentiveSpent )`
- L244: `function _getEffectivePrice( uint256 price_, uint256 fillAmount_ ) internal pure returns (uint256)`
- L259: `function checkOrdersInvariants( OrderParams memory orderOne_, OrderParams memory orderTwo_, address[] memory fillers_, uint256[] memory expectedFillerBalances_, uint256 expectedShares_ ) internal view`
- L366: `function checkOrderInvariants( uint256 orderOneId_, uint256 expectedOrderOneTotal_, uint256 expectedOrderOneSpent_, address filler_, uint256 expectedFillerBalance_, uint256 expectedShares_ ) internal view`
- L401: `function test_createOrder_success() public`
- L456: `function test_createOrder_fuzz( uint256 depositBudget, uint256 incentiveBudget, uint256 maxPrice, uint256 minFillSize ) public`
- L507: `function _getExpectedWithdrawable(uint256 amount_) internal view returns (uint256)`
- L517: `function test_createOrder_givenYield_zeroIncentiveBudget(uint256 depositBudget) public`
- L564: `function test_createOrder_givenYield(uint256 depositBudget) public`
- L630: `function test_createOrder_multipleOrders() public`
- L671: `function test_createOrder_multipleUsers() public`
- L722: `function test_createOrder_zeroIncentive() public`
- L744: `function test_createOrder_revert_recipientCannotReceiveERC721() public`
- L765: `function test_createOrder_revert_zeroDeposit() public`
- L781: `function test_createOrder_revert_zeroMaxPrice() public`
- L795: `function test_createOrder_revert_zeroMinFill() public`
- L809: `function test_createOrder_revert_minFillExceedsDeposit() public`
- L828: `function test_createOrder_revert_minFillBelowAuctioneerMin() public`
- L849: `function test_createOrder_revert_depositPeriodDisabled() public`
- L865: `function test_createOrder_revert_receiptTokenNotConfigured() public`
- L880: `function test_createOrder_givenDisabled_reverts() public givenDisabled`
- L895: `function test_createOrder_zeroWithdrawable_reverts(uint256 depositBudget) public`
- L925: `function test_fillOrder_success() public`
- L1018: `function test_fillOrder_givenYield_beforeCreate() public`
- L1093: `function test_fillOrder_givenYield_afterCreate() public`
- L1174: `function test_fillOrder_multipleFills() public`
- L1333: `function test_fillOrder_capToRemainingDeposit() public`
- L1416: `function test_fillOrder_capToRemainingDeposit_fuzz(uint256 fillAmount_) public`
- L1484: `function test_fillOrder_capToRemainingDeposit_givenYield_fuzz(uint256 fillAmount_) public`
- L1579: `function test_fillOrder_belowMinFillAllowedIfFinalFill() public`
- L1674: `function test_fillOrder_finalFillGetsAllRemainingIncentive() public`
- L1717: `function test_fillOrder_finalFillGetsAllRemainingIncentive_fuzz( uint256 incentiveBudget_ ) public`
- L1800: `function test_fillOrder_zeroIncentive() public`
- L1850: `function test_fillOrder_exactMinFillEqualsRemaining() public`
- L1907: `function test_fillOrder_fillBelowMinimumWhenDepositEqualsMinFillSize() public`
- L1946: `function test_fillOrder_differentFillers() public`
- L2008: `function test_fillOrder_revert_orderNotActive() public`
- L2035: `function test_fillOrder_revert_orderFullySpent() public`
- L2062: `function test_fillOrder_revert_fillBelowMinimum() public`
- L2086: `function test_fillOrder_revert_priceAboveMax() public`
- L2120: `function test_fillOrder_revert_zeroOhmOut() public`
- L2146: `function test_fillOrder_revert_fillAmountZero() public`
- L2181: `function test_fillOrder_givenDisabled_reverts() public`
- L2221: `function test_fillOrder_revert_depositPeriodDisabled() public`
- L2253: `function test_fillOrder_incentiveBudgetFuzz(uint256 incentiveBudget_) public`
- L2308: `function test_fillOrder_depositBudgetFuzz(uint256 depositBudget_) public`
- L2363: `function test_fillOrder_fillAmountFuzz(uint256 fillAmount_) public`
- L2418: `function test_fillOrder_givenYield_fillAmountFuzz(uint256 fillAmount_) public`
- L2476: `function test_fillOrder_priceFuzz(uint256 price_) public`
- L2540: `function test_fillOrder_givenDifferentActualAmount(uint256 actualAmountDifference_) public`
- L2644: `function test_cancelOrder_success() public`
- L2696: `function test_cancelOrder_givenYield_afterCreate(uint256 yieldAmount_) public`
- L2749: `function test_cancelOrder_givenYield_beforeCreate(uint256 yieldAmount_) public`
- L2806: `function test_cancelOrder_afterPartialFill() public`
- L2863: `function test_cancelOrder_afterPartialFill_givenYield(uint256 yieldAmount_) public`
- L2928: `function test_cancelOrder_fullyFilled() public`
- L2950: `function test_cancelOrder_revert_notOwner() public`
- L2967: `function test_cancelOrder_revert_alreadyCancelled() public`
- L2989: `function test_cancelOrder_givenDisabled() public`
- L3035: `function test_cancelOrder_givenDepositPeriodRemoved() public`
- L3081: `function _assertSolvent() internal view`
- L3093: `function test_sweepYield_beforeCreate() public`
- L3143: `function test_sweepYield_afterCreate() public`
- L3198: `function test_sweepYield_noYield() public`
- L3241: `function test_sweepYield_partialFill() public`
- L3296: `function test_sweepYield_partialFill_fuzz(uint256 yieldAmount_) public`
- L3358: `function test_sweepYield_allOrdersFilled() public`
- L3413: `function test_sweepYield_allOrdersFilled_fuzz(uint256 yieldAmount_) public`
- L3472: `function test_sweepYield_givenDisabled_reverts() public`
- L3501: `function test_setYieldRecipient_success() public`
- L3516: `function test_setYieldRecipient_revert_notOwner() public`
- L3526: `function test_setYieldRecipient_revert_zeroAddress() public`
- L3536: `function test_setYieldRecipient_givenDisabled_reverts() public givenDisabled`
- L3548: `function test_addDepositPeriod_success() public`
- L3567: `function test_addDepositPeriod_revert_notOwner() public`
- L3578: `function test_addDepositPeriod_givenDisabled_reverts() public givenDisabled`
- L3589: `function test_addDepositPeriod_revert_zeroDepositPeriod() public`
- L3599: `function test_addDepositPeriod_revert_zeroReceiptToken() public`
- L3609: `function test_addDepositPeriod_revert_alreadyConfigured() public`
- L3622: `function test_addDepositPeriod_revert_notEnabledInAuctioneer() public`
- L3634: `function test_removeDepositPeriod_success() public`
- L3650: `function test_removeDepositPeriod_revert_notOwner() public`
- L3658: `function test_removeDepositPeriod_givenDisabled_reverts() public givenDisabled`
- L3666: `function test_removeDepositPeriod_revert_notConfigured() public`
- L3675: `function test_removeDepositPeriod_withActiveOrders() public`
- L3716: `function test_removeAndReaddDepositPeriod() public`
- L3759: `function test_constructor_emitsDepositPeriodAdded() public`
- L3791: `function test_transferOwnership() public`
- L3804: `function test_getRemainingDeposit() public`
- L3830: `function test_getFillableOrders() public`
- L3864: `function test_getFillableOrders_givenDisabled_returnsEmptyArray() public`
- L3901: `function test_onERC721Received() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/LimitOrdersFork.t.sol

구분: test / 정의: LimitOrdersForkTest

의존 import: `forge-std/Test.sol`, `@openzeppelin-5.3.0/token/ERC20/ERC20.sol`, `@openzeppelin-5.3.0/token/ERC20/extensions/ERC4626.sol`, `@openzeppelin-5.3.0/token/ERC721/ERC721.sol`, `src/policies/deposits/LimitOrders.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/ILimitOrders.sol`, `src/interfaces/IERC20.sol`

- L48: `function setUp() public`
- L63: `function _deployLimitOrders() internal`
- L102: `function test_createAndFillOrder() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/bid.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerBidTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/libraries/FullMath.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `@forge-std-1.9.6/console2.sol`

- L25: `function _assertConvertibleDepositPosition( uint256 bidAmount_, uint256 expectedConvertedAmount_, uint256 expectedReserveTokenBalance_, uint256 previousConvertibleDepositBalance_, uint256 previousPositionCount_, uint256 returnedOhmOut_, uint256 returnedPositionId_, uint256 returnedReceiptTokenId_ ) internal view`
- L84: `function _expectBidEvent( uint256 bidAmount_, uint256 convertedAmount_, uint256 positionId_ ) internal`
- L103: `function test_tickSizeBaseOne_noReductionOnTarget() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 400e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 400e18)`
- L133: `function test_tickSizeBaseOnePointFive_reductionOnTarget() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 400e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 400e18)`
- L158: `function test_tickSizeBaseThree_reductionOnTarget() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 400e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 400e18)`
- L183: `function test_tickSizeMinimum_whenDivisionRoundsToZero() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(1_000, 1_000, 1) givenAddressHasReserveToken(recipient, 1e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1e18)`
- L209: `function test_tickSizeMinimum_whenMultiplierOverflowsRpow() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(1, 1, MIN_PRICE) givenAddressHasReserveToken(recipient, 1_000_000_000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1_000_000_000e18)`
- L242: `function test_tickSizeBaseThree_multipleTargets_cumulative() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(20e9, TICK_SIZE, MIN_PRICE) givenAddressHasReserveToken(recipient, 10_000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 10_000e18)`
- L275: `function _assertActualAmount( uint256 actualAmount_, uint256 previousReceiptBalance_ ) internal view`
- L295: `function test_givenDisabled_reverts() public`
- L306: `function test_givenDepositPeriodNotEnabled_reverts() public givenEnabled`
- L317: `function test_givenSpendingNotApproved_reverts() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1e18)`
- L334: `function test_givenAuctioneerRoleNotGranted_reverts() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1e18)`
- L355: `function test_whenLessThanMinimumOhmOut_reverts( uint256 bidAmount_, uint256 minOhmOut_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1e18)`
- L392: `function test_givenBidAmountConvertedIsZero_reverts( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1e18)`
- L423: `function test_reserveTokenHasSmallerDecimals() public givenReserveTokenHasDecimals(6) givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(TARGET, TICK_SIZE, 15e6) givenAddressHasReserveToken(recipient, 3e6) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 3e6)`
- L500: `function test_givenFirstBid() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 3e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 3e18)`
- L573: `function test_givenFirstBidOfDay() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(120e18) givenAddressHasReserveToken(recipient, 6e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 6e18)`
- L661: `function test_secondBidUpdatesDayState() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(3e18) givenAddressHasReserveToken(recipient, 6e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 6e18)`
- L757: `function test_convertedAmountLessThanTickCapacity( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 150e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 150e18)`
- L831: `function test_convertedAmountLessThanTickCapacity_greaterThanMinOhmOut( uint256 bidAmount_, uint256 minOhmOut_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L912: `function test_convertedAmountEqualToTickCapacity( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 151e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 151e18)`
- L992: `function test_convertedAmountEqualToTickCapacity_givenTickStepIsEqual( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenTickStep(100e2) givenAddressHasReserveToken(recipient, 151e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 151e18)`
- L1067: `function test_convertedAmountGreaterThanTickCapacity_convertedAmountIsZero( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 300e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 300e18)`
- L1139: `function test_convertedAmountGreaterThanTickCapacity_reachesDayTarget( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 40575e16) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 40575e16)`
- L1239: `function test_convertedAmountGreaterThanTickCapacity_reachesDayTarget_multipleDepositPeriods( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled`
- L1351: `function test_convertedAmountGreaterThanTickCapacity_reachesDayTarget_multipleDepositPeriods_sameBlock() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled givenAddressHasReserveToken(recipient, 1000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1000e18)`
- L1398: `function test_convertedAmountGreaterThanTickCapacity_multipleDayTargets( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 796064875e12) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 796064875e12)`
- L1493: `function test_convertedAmountGreaterThanTickCapacity_smallTickStep() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 796064875e20) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 796064875e20)`
- L1515: `function test_convertedAmountGreaterThanTickCapacity_smallTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(TARGET, 1e3, MIN_PRICE) givenAddressHasReserveToken(recipient, 100e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 100e18)`
- L1556: `function test_exponentialTickSizeReduction() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(10e9, TICK_SIZE, MIN_PRICE) givenAddressHasReserveToken(recipient, 1000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1000e18)`
- L1659: `function test_convertedAmountGreaterThanTickCapacity( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 300e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 300e18)`
- L1745: `function test_convertedAmountGreaterThanTickCapacity_givenTickStepIsEqual( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenTickStep(100e2) givenAddressHasReserveToken(recipient, 300e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 300e18)`
- L1818: `function test_givenBidAmountConvertedIsAboveZero( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1e18)`
- L1879: `function test_givenTargetZero( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(0, TICK_SIZE, MIN_PRICE) givenAddressHasReserveToken(recipient, LARGE_MINT_AMOUNT) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), LARGE_MINT_AMOUNT)`
- L1915: `function test_dayTargetAppliesImmediately_otherDepositPeriodHasNoBid() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabledWithParameters(1000e9, 1000e9, MIN_PRICE) givenAddressHasReserveToken(recipient, 30000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 30000e18)`
- L1969: `function test_dayTargetAppliesImmediately() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabledWithParameters(1000e9, 1000e9, MIN_PRICE) givenAddressHasReserveToken(recipient, 30000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 30000e18)`
- L2045: `function test_bidBelowMinimumBid_reverts( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1000e18)`
- L2080: `function test_bidAtMinimumBid( uint256 minimumBid_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1000e18)`
- L2106: `function test_bidAboveMinimumBid_succeeds( uint256 minimumBid_, uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1000e18)`
- L2134: `function test_minimumBidZero_allowsAnyBid( uint256 bidAmount_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenAddressHasReserveToken(recipient, 1000e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 1000e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/disable.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerDisableTest, should, should

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/utils/PolicyAdmin.sol`

- L11: `function test_callerDoesNotHaveEmergencyRole_reverts(address caller_) public givenEnabled`
- L26: `function test_contractDisabled_reverts() public`
- L41: `function test_contractEnabled() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L83: `function test_pendingChangesPreservedOnDisable() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L122: `function test_emptyPendingChangesOnDisable() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/disableDepositPeriod.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerDisableDepositPeriodTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`

- L13: `function test_givenContractNotEnabled_queuesDisable() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenDisabled`
- L36: `function test_callerDoesNotHaveAdminOrManagerRole_reverts(address caller_) public givenEnabled`
- L51: `function test_givenDepositPeriodNotEnabled_reverts() public givenEnabled`
- L67: `function test_givenNoOtherDepositPeriods() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L93: `function test_givenOtherDepositPeriods() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled`
- L125: `function test_disableAfterDisable_reverts() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L152: `function test_disableNotEnabledPeriod_reverts() public givenEnabled`
- L171: `function test_disableEnableDisableSequence() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L198: `function test_givenDepositPeriodZero_reverts() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/enable.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerEnableTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`

- L11: `function test_callerDoesNotHaveAdminRole_reverts(address caller_) public`
- L37: `function test_contractEnabled_reverts() public givenEnabled`
- L61: `function test_enableParamsLengthIncorrect_reverts() public`
- L86: `function test_tickSizeGreaterThanTarget_reverts(uint256 tickSize_) public`
- L116: `function test_tickSizeZero_reverts() public`
- L144: `function test_minPriceZero_reverts() public`
- L172: `function test_tickStepOutOfBounds_reverts(uint24 tickStep_) public`
- L202: `function test_auctionTrackingPeriodZero_reverts() public`
- L237: `function test_contractDisabled() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18) givenDisabled`
- L299: `function test_pendingChangesProcessedOnEnable() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/enableDepositPeriod.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerEnableDepositPeriodTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`

- L13: `function test_callerDoesNotHaveAdminOrManagerRole_reverts(address caller_) public givenEnabled`
- L28: `function test_givenContractNotEnabled_queuesEnable() public`
- L46: `function test_whenDepositPeriodIsZero_reverts() public givenEnabled`
- L63: `function test_givenDepositPeriodAlreadyEnabled_reverts() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L79: `function test_givenDepositPeriodPreviouslyEnabled() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodDisabled(PERIOD_MONTHS) givenEnabled`
- L113: `function test_givenOtherDepositPeriodEnabled() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L149: `function test_success() public givenEnabled`
- L170: `function test_enableAfterEnable_reverts() public givenEnabled`
- L193: `function test_enableDisableEnableSequence() public givenEnabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/getCurrentTick.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerCurrentTickTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `forge-std/console2.sol`

- L13: `function test_contractDisabled_doesNotRevert() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenDisabled`
- L26: `function test_givenDepositAssetAndPeriodNotEnabled_reverts() public givenEnabled`
- L39: `function test_fullCapacity_sameTime() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L59: `function test_fullCapacity_targetZero( uint48 secondsPassed_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(0, TICK_SIZE, MIN_PRICE)`
- L84: `function test_fullCapacity_newCapacityLessThanTickSize( uint48 secondsPassed_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L117: `function test_fullCapacity_newCapacityGreaterThanTickSize( uint48 secondsPassed_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L157: `function test_newCapacityEqualToTickSize_dayTargetMet_nextDay() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(378861111101700000000)`
- L200: `function test_newCapacityEqualToTickSize_dayTargetMet() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(360375e15)`
- L233: `function test_newCapacityEqualToTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(75e18)`
- L283: `function test_newCapacityLessThanTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(90e18)`
- L312: `function test_tickStepSame_newCapacityGreaterThanTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenTickStep(100e2) givenRecipientHasBid(45e18)`
- L346: `function test_tickPriceAboveMinimum_newPriceBelowMinimum_dayTargetMet_nextDay() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(330e18)`
- L398: `function test_tickPriceAboveMinimum_newPriceBelowMinimum() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(270e18)`
- L434: `function test_tickPriceAboveMinimum_capacitySingleIteration_newPriceBelowMinimum() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(270e18)`
- L465: `function test_tickPriceAboveMinimum_capacityTwoIterations_newPriceBelowMinimum() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(270e18)`
- L504: `function test_tickPriceAboveMinimum_newCapacityGreaterThanTickSize_dayTargetMet_nextDay() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(330e18)`
- L544: `function test_tickPriceAboveMinimum_newCapacityGreaterThanTickSize_dayTargetMet() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(330e18)`
- L583: `function test_tickPriceAboveMinimum_newCapacityGreaterThanTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(270e18)`
- L614: `function test_newCapacityGreaterThanTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(45e18)`
- L646: `function test_tickStepSame_newCapacityLessThanTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenTickStep(100e2) givenRecipientHasBid(75e18)`
- L672: `function test_tickStepSame_newCapacityEqualToTickSize() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenTickStep(100e2) givenRecipientHasBid(75e18)`
- L702: `function test_givenOtherDepositAssetAndPeriodEnabled_otherTickCapacityDepleted() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled givenRecipientHasBid(270e18)`
- L738: `function test_givenOtherDepositAssetAndPeriodEnabled_tickCapacityDepleted() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled givenRecipientHasBid(270e18)`
- L774: `function test_givenOtherDepositAssetAndPeriodEnabled_otherDepositAssetAndPeriodDayTargetMet() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled givenRecipientHasBid(360375e15)`
- L823: `function test_priceDecayUsesInitialTickSize_noDecay() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L896: `function test_priceDecayUsesInitialTickSize_oneDecayIteration() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L988: `function test_givenTickPriceAboveMinimum_targetZero( uint48 secondsPassed_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1000e18)`
- L1098: `function test_priceDecay_fewTicks() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(TARGET, 2e8, MIN_PRICE) givenRecipientHasBid(1000000000e18)`
- L1253: `function test_priceDecay_manyTicks() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(TARGET, 2e8, MIN_PRICE) givenRecipientHasBid(1000000000e18)`
- L1508: `function test_priceDecay_veryManyTicks() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabledWithParameters(TARGET, 2e8, MIN_PRICE) givenRecipientHasBid(1000000000e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/setAuctionParameters.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerAuctionParametersTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `@forge-std-1.9.6/console2.sol`

- L17: `function test_callerDoesNotHaveEmissionManagerRole_reverts(address caller_) public`
- L32: `function test_tickSizeZero_reverts() public givenEnabled`
- L49: `function test_minPriceZero_reverts() public givenEnabled`
- L66: `function test_tickSizeGreaterThanTarget_reverts(uint256 tickSize_) public givenEnabled`
- L86: `function test_targetZero() public givenEnabled`
- L105: `function test_targetZero_minPriceZero() public givenEnabled`
- L125: `function test_contractNotInitialized() public`
- L151: `function test_contractInactive() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18) givenDisabled`
- L218: `function test_updatesCurrentTick() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L279: `function test_newTickSizeLessThanCurrentTickCapacity( uint256 newTickSize_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L306: `function test_newTickSizeGreaterThanCurrentTickCapacity( uint256 newTickSize_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L332: `function test_newMinPriceGreaterThanCurrentTickPrice( uint256 newMinPrice_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L358: `function test_newMinPriceLessThanCurrentTickPrice( uint256 newMinPrice_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L397: `function test_calledOnDayTwo() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L434: `function test_calledOnDayEight() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L555: `function test_calledOnDayNine() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L656: `function test_singlePendingEnable() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L710: `function test_singlePendingDisable() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled givenRecipientHasBid(1e18)`
- L761: `function test_mixedEnableDisableDifferentPeriods() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L804: `function test_enableThenDisableSamePeriod() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`
- L840: `function test_disableThenEnableSamePeriod() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled givenRecipientHasBid(1e18)`
- L888: `function test_capacityAllocationWhenDisablingDepositPeriod() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenDepositPeriodEnabled(18) givenEnabled`
- L1035: `function test_capacityAllocationWhenEnablingDepositPeriod() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenDepositPeriodEnabled(PERIOD_MONTHS_TWO) givenEnabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/setAuctionTrackingPeriod.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerSetAuctionTrackingPeriodTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`

- L13: `function test_callerDoesNotHaveManagerOrAdminRole_reverts(address caller_) public givenEnabled`
- L28: `function test_auctionTrackingPeriodZero_reverts() public givenEnabled`
- L48: `function test_contractNotInitialized() public`
- L75: `function test_contractDisabled() public`
- L102: `function test_previousTrackingPeriodLess() public givenEnabled`
- L133: `function test_previousTrackingPeriodSame() public givenEnabled`
- L160: `function test_previousTrackingPeriodGreater() public givenEnabled`
- L183: `function test_previousAuctionResults() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/setMinimumBid.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerMinimumBidTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`

- L12: `function test_callerDoesNotHaveAdminOrManagerRole_reverts(address caller_) public`
- L27: `function test_contractNotEnabled() public`
- L42: `function test_setMinimumBidToZero() public givenEnabled`
- L63: `function test_setMinimumBidToNonZero(uint256 minimumBid_) public givenEnabled`
- L82: `function test_contractActive( uint256 minimumBid_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L103: `function test_managerCanSetMinimumBid(uint256 minimumBid_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/setTickSizeBase.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerTickSizeBaseTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`

- L10: `function test_callerDoesNotHaveAdminOrManagerRole_reverts(address caller_) public`
- L24: `function test_valueIsBelowLowerBound_reverts(uint256 base_) public`
- L38: `function test_valueIsAboveUpperBound_reverts(uint256 base_) public`
- L54: `function test_setsBase(uint256 newBase_) public`
- L68: `function test_doesNotRetroactivelyChangePriorTicks() public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(3e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositAuctioneer/setTickStep.t.sol

구분: test / 정의: ConvertibleDepositAuctioneerTickStepTest

의존 import: `./ConvertibleDepositAuctioneerTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`

- L11: `function test_callerDoesNotHaveAdminOrManagerRole_reverts(address caller_) public`
- L26: `function test_contractNotInitialized() public`
- L38: `function test_valueIsOutOfBounds_reverts(uint24 tickStep_) public`
- L57: `function test_contractInactive(uint24 tickStep_) public`
- L80: `function test_contractActive( uint24 tickStep_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled`
- L113: `function test_contractActive_givenBid( uint24 tickStep_ ) public givenDepositPeriodEnabled(PERIOD_MONTHS) givenEnabled givenRecipientHasBid(1000e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol

구분: test / 정의: ConvertibleDepositFacilityTest

의존 import: `forge-std/Test.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/modules/MINTR/OlympusMinter.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/DEPOS/OlympusDepositPositionManager.sol`, `src/policies/RolesAdmin.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/deposits/DepositManager.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `@openzeppelin-5.3.0/token/ERC6909/draft-ERC6909.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`, `src/policies/deposits/ReceiptTokenManager.sol`

- L76: `function setUp() public virtual`
- L108: `function _createStack() internal`
- L247: `function _mintReserveToken(address recipient_, uint256 amount_) internal`
- L251: `function _approveReserveTokenSpendingByDepositManager( address recipient_, uint256 amount_ ) internal`
- L259: `function _mintReceiptToken(address recipient_, uint256 amount_) internal returns (uint256)`
- L292: `function _createPosition( address account_, uint256 amount_, uint256 conversionPrice_, bool wrapPosition_ ) internal returns (uint256 positionId)`
- L310: `function _createPosition( address account_, uint256 amount_, uint256 conversionPrice_, bool wrapPosition_, bool wrapReceipt_ ) internal returns (uint256 positionId)`
- L329: `function _createPosition( IERC20 asset_, uint8 depositPeriod_, address account_, uint256 amount_, uint256 conversionPrice_, bool wrapPosition_, bool wrapReceipt_ ) internal returns (uint256 positionId)`
- L410: `function _createYieldDepositPosition( address account_, uint256 amount_ ) internal returns (uint256 positionId)`
- L454: `function _approveWrappedReceiptTokenSpending( address owner_, address spender_, uint256 amount_ ) internal`
- L472: `function _approveReceiptTokenSpendingByDepositManager( address owner_, uint256 amount_ ) internal`
- L517: `function _getWrappedReceiptToken( IERC20 asset_, uint8 depositPeriod_ ) internal view returns (IERC20)`
- L530: `function _accrueYield(IERC4626 vault_, uint256 amount_) internal`
- L555: `function _commitReceiptToken(address operator_, uint256 amount_) internal`
- L600: `function _assertMintApproval(uint256 expected_) internal view`
- L608: `function _assertReceiptTokenBalance( address recipient_, uint256 depositAmount_, bool isWrapped_ ) internal view`
- L644: `function _assertAssetBalance( uint256 expectedTreasuryBalance_, uint256 expectedRecipientBalance_ ) internal view`
- L665: `function _assertVaultBalance() internal view`
- L671: `function _assertAvailableDeposits(uint256 expected_) internal view`
- L681: `function _expectRoleRevert(bytes32 role_) internal`
- L685: `function _expectRevertNotEnabled() internal`
- L689: `function _expectRevertNotAuthorized() internal`
- L693: `function _expectRevertInvalidAddress(address operator_) internal`
- L702: `function _expectRevertInvalidConfiguration(IERC20 asset_, uint8 depositPeriod_) internal`
- L713: `function _expectRevertReceiptTokenInsufficientAllowance( address spender_, uint256 currentAllowance_, uint256 amount_ ) internal`
- L729: `function _expectRevertReserveTokenInsufficientAllowance() internal`
- L733: `function _expectRevertReceiptTokenInsufficientBalance( uint256 currentBalance_, uint256 amount_ ) internal`
- L748: `function _expectRevertUnsupported(uint256 positionId_) internal`
- L757: `function _expectRevertZeroAmount() internal`
- L763: `function _expectRevertUnauthorizedOperator(address operator_) internal`
- L772: `function _expectRevertInsufficientDeposits(uint256 requested_, uint256 available_) internal`
- L782: `function _expectRevertInsufficientCommitments( address operator_, uint256 requested_, uint256 available_ ) internal`
- L797: `function _expectRevertExceedsBorrowed(uint256 amount_, uint256 borrowed_) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/authorizeOperator.t.sol

구분: test / 정의: ConvertibleDepositFacilityAuthorizeOperatorTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L13: `function test_givenDisabled_reverts() public`
- L25: `function test_givenCallerNotAdmin_reverts(address caller_) public givenLocallyActive`
- L39: `function test_whenZeroAddress_reverts() public givenLocallyActive`
- L51: `function test_givenAuthorized_reverts() public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L67: `function test_success_fuzz(address operator_) public givenLocallyActive`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/claimAllYield.t.sol

구분: test / 정의: ConvertibleDepositFacilityClaimYieldTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`, `src/Kernel.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`

- L16: `function test_givenDisabled() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositToken( recipient, iReserveTokenTwo, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 1e18) givenVaultAccruesYield(iVaultTwo, 1e18) givenLocallyInactive`
- L50: `function test_givenNoSupportedAssets() public`
- L76: `function test_givenAssetHasNoYield() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositToken( recipient, iReserveTokenTwo, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT )`
- L107: `function test_success() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositToken( recipient, iReserveTokenTwo, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 1e18) givenVaultAccruesYield(iVaultTwo, 1e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/claimYield.t.sol

구분: test / 정의: ConvertibleDepositFacilityClaimYieldTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `src/interfaces/IERC20.sol`

- L15: `function test_givenDisabled() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 1e18) givenLocallyInactive`
- L44: `function test_whenAssetNotSupported() public givenLocallyActive`
- L57: `function test_givenYieldIsZero() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT )`
- L78: `function test_success() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 1e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/constructor.t.sol

구분: test / 정의: ConvertibleDepositFacilityConstructorTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`

- L11: `function test_success() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/convert.t.sol

구분: test / 정의: ConvertibleDepositFacilityConvertTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `src/modules/MINTR/MINTR.v1.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`, `src/Kernel.sol`, `src/interfaces/IERC20.sol`, `@forge-std-1.9.6/console2.sol`

- L31: `function test_contractInactive_reverts() public`
- L42: `function test_arrayLengthMismatch_reverts() public givenLocallyActive`
- L62: `function test_anyPositionIsNotValid_reverts( uint256 positionIndex_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT ) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2)`
- L107: `function test_anyPositionHasDifferentOwner_reverts( uint256 positionIndex_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, 10e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 10e18) givenAddressHasReserveToken(recipientTwo, 5e18) givenReserveTokenSpendingIsApproved(recipientTwo, address(depositManager), 5e18)`
- L144: `function test_allPositionsHaveDifferentOwner_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18)`
- L176: `function test_anyPositionHasReachedConversionExpiry_reverts( uint48 warpTime_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18)`
- L213: `function test_anyAmountIsGreaterThanRemainingDeposit_reverts( uint256 positionIndex_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18)`
- L259: `function test_anyPositionHasDifferentReceiptToken_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT ) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasDifferentTokenAndPosition(recipient, RESERVE_TOKEN_AMOUNT)`
- L297: `function test_spendingIsNotApproved_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT ) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenWrappedReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT - 1 )`
- L337: `function test_convertedAmountIsZero_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT ) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT) givenWrappedReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L370: `function test_anyPositionNotCreatedByConvertibleDepositFacility_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasYieldDepositPosition(recipient, RESERVE_TOKEN_AMOUNT / 2)`
- L399: `function test_reserveTokenHasSmallerDecimals() public givenReserveTokenHasDecimals(6) givenLocallyActive givenAddressHasReserveToken(recipient, 10e6) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 10e6)`
- L487: `function test_success() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenWrappedReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L572: `function test_success( uint256 amountOne_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPosition(recipient, 5e18) givenAddressHasPosition(recipient, 5e18) givenWrappedReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L651: `function test_whenWrapReceiptIsFalse() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L733: `function test_whenPositionFromDifferentCDF_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/createPosition.sol

구분: test / 정의: ConvertibleDepositFacilityCreatePositionTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`

- L21: `function test_contractInactive_reverts() public`
- L43: `function test_callerNotAuctioneer_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT)`
- L71: `function test_givenDepositIsNotConfigured_reverts() public givenLocallyActive`
- L93: `function test_spendingNotApproved_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT)`
- L109: `function test_reserveTokenHasSmallerDecimals() public givenReserveTokenHasDecimals(6) givenLocallyActive givenAddressHasReserveToken(recipient, 10e6) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 10e6)`
- L157: `function test_success() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L224: `function test_success_multiple() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L285: `function test_whenWrapReceiptIsFalse() public givenLocallyActive givenAddressHasReserveToken(recipient, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/deauthorizeOperator.t.sol

구분: test / 정의: ConvertibleDepositFacilityAuthorizeOperatorTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L13: `function test_givenDisabled_reverts() public`
- L25: `function test_givenCallerNotAdminNorEmergency_reverts( address caller_ ) public givenLocallyActive`
- L41: `function test_givenAddressNotAuthorized_reverts(address operator_) public givenLocallyActive`
- L53: `function test_success( bool isAdmin ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/deposit.t.sol

구분: test / 정의: ConvertibleDepositFacilityDepositTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `@forge-std-1.9.6/console2.sol`

- L12: `function test_givenContractIsDisabled_reverts() public`
- L24: `function test_givenDepositIsNotConfigured_reverts() public givenLocallyActive`
- L36: `function test_givenCallerHasNotApprovedDepositManagerToSpendAsset_reverts() public givenLocallyActive givenRecipientHasReserveToken`
- L52: `function test_givenCallerDoesNotHaveRequiredAssetBalance_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT + 1 )`
- L77: `function test_whenWrapReceiptIsTrue() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient`
- L125: `function test_success() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/disable.t.sol

구분: test / 정의: ConvertibleDepositFacilityDisableTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/utils/PolicyAdmin.sol`

- L14: `function test_callerDoesNotHaveRole_reverts() public`
- L25: `function test_contractInactive_reverts() public`
- L37: `function test_success() public givenLocallyActive`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/enable.t.sol

구분: test / 정의: ConvertibleDepositFacilityEnableTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/periphery/interfaces/IEnabler.sol`

- L13: `function test_callerDoesNotHaveRole_reverts() public`
- L23: `function test_contractActive_reverts() public givenLocallyActive`
- L35: `function test_success() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/execute.t.sol

구분: test / 정의: ConvertibleDepositFacilityExecuteTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`, `src/Kernel.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`

- L18: `function test_givenCallerDoesNotHaveHeartRole_reverts(address caller_) public`
- L32: `function test_givenDisabled() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositToken( recipient, iReserveTokenTwo, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 1e18) givenVaultAccruesYield(iVaultTwo, 1e18) givenLocallyInactive`
- L67: `function test_givenNoSupportedAssets() public`
- L94: `function test_givenAssetHasNoYield() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositToken( recipient, iReserveTokenTwo, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT )`
- L126: `function test_givenClaimAllYieldReverts() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 10_000e18)`
- L154: `function test_success() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositToken( recipient, iReserveTokenTwo, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 1e18) givenVaultAccruesYield(iVaultTwo, 1e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/handleBorrow.t.sol

구분: test / 정의: ConvertibleDepositFacilityHandleBorrowTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L14: `function test_givenDisabled_reverts() public`
- L26: `function test_givenCallerNotAuthorized_reverts( address caller_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L42: `function test_whenAmountGreaterThanAvailableDeposits_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, previousDepositActual)`
- L69: `function test_whenAmountGreaterThanCommittedFunds_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L99: `function test_success( uint256 amount_, uint256 yieldAmount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, previousDepositActual)`
- L179: `function test_multipleOperators_whenAmountGreaterThanCommittedFunds_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L228: `function test_multipleOperators( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L327: `function test_whenAmountLessThanOneShare_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, previousDepositActual) givenVaultAccruesYield(iVault, 10_000e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/handleCommit.t.sol

구분: test / 정의: ConvertibleDepositFacilityHandleCommitTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L16: `function test_givenDisabled_reverts() public`
- L28: `function test_givenCallerNotAuthorized_reverts( address caller_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L44: `function test_givenAssetNotSupported_reverts() public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L61: `function test_givenNoDeposits_whenAmountGreaterThanCapacity_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L77: `function test_amountGreaterThanCapacity_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT )`
- L106: `function test_givenCommittedFunds( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenOperatorAuthorized(OPERATOR_TWO) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L154: `function test_success( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenVaultAccruesYield(iVault, 3e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/handleCommitCancel.t.sol

구분: test / 정의: ConvertibleDepositFacilityHandleCommitCancelTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L16: `function test_givenDisabled_reverts() public`
- L28: `function test_givenCallerNotAuthorized_reverts( address caller_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L44: `function test_amountGreaterThanCommitted_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L73: `function test_success( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT) givenVaultAccruesYield(iVault, 3e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/handleCommitWithdraw.t.sol

구분: test / 정의: ConvertibleDepositFacilityHandleCommitWithdrawTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L16: `function test_givenDisabled_reverts() public`
- L28: `function test_givenCallerNotAuthorized_reverts( address caller_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L44: `function test_whenAmountZero_reverts() public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L63: `function test_givenOperatorNoCommitment_givenOtherOperatorCommitment_amountGreaterThanCommitted_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenOperatorAuthorized(OPERATOR_TWO) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L90: `function test_givenOperatorNoCommitment_amountGreaterThanCommitted_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT )`
- L116: `function test_amountGreaterThanCommitted_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L143: `function test_givenSpendingNotApproved_reverts() public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, COMMIT_AMOUNT)`
- L166: `function test_whenAmountLessThanOneShare( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenAddressHasConvertibleDepositTokenDefault(OPERATOR) givenCommitted(OPERATOR, COMMIT_AMOUNT) givenReceiptTokenSpendingIsApproved(OPERATOR, address(depositManager), COMMIT_AMOUNT) givenVaultAccruesYield(iVault, 10_000e18)`
- L232: `function test_success( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenAddressHasConvertibleDepositTokenDefault(OPERATOR) givenCommitted(OPERATOR, COMMIT_AMOUNT) givenReceiptTokenSpendingIsApproved(OPERATOR, address(depositManager), COMMIT_AMOUNT) givenVaultAccruesYield(iVault, 3e18)`
- L289: `function test_givenBorrowed_reverts( uint256 withdrawAmount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenAddressHasConvertibleDepositTokenDefault(OPERATOR) givenCommitted(OPERATOR, COMMIT_AMOUNT) givenReceiptTokenSpendingIsApproved(OPERATOR, address(depositManager), COMMIT_AMOUNT) givenBorrowed(OPERATOR, COMMIT_AMOUNT, recipient)`
- L322: `function test_multipleOperators_givenBorrowed_whenOperatorWithdrawsMoreThanRemaining_reverts( uint256 withdrawAmount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenAddressHasConvertibleDepositTokenDefault(OPERATOR) givenCommitted(OPERATOR, COMMIT_AMOUNT) givenReceiptTokenSpendingIsApproved(OPERATOR, address(depositManager), COMMIT_AMOUNT) givenBorrowed(OPERATOR, COMMIT_AMOUNT, recipient)`
- L360: `function test_multipleOperators_givenBorrowed( uint256 withdrawAmount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenAddressHasConvertibleDepositTokenDefault(OPERATOR) givenCommitted(OPERATOR, COMMIT_AMOUNT) givenReceiptTokenSpendingIsApproved(OPERATOR, address(depositManager), COMMIT_AMOUNT) givenBorrowed(OPERATOR, COMMIT_AMOUNT / 2, recipient)`
- L435: `function test_multipleOperators( uint256 withdrawAmount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenAddressHasConvertibleDepositTokenDefault(OPERATOR) givenCommitted(OPERATOR, COMMIT_AMOUNT) givenReceiptTokenSpendingIsApproved(OPERATOR, address(depositManager), COMMIT_AMOUNT)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/handleLoanDefault.t.sol

구분: test / 정의: ConvertibleDepositFacilityHandleLoanDefaultTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L16: `function _takeSnapshot() internal`
- L40: `function test_givenDisabled_reverts() public`
- L52: `function test_givenCallerNotAuthorized_reverts( address caller_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L68: `function test_whenAmountGreaterThanBorrowed_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient)`
- L96: `function test_givenPayerHasInsufficientAllowance_reverts() public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient)`
- L122: `function test_success( uint256 amount_, uint256 yieldAmount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient) givenReceiptTokenSpendingIsApprovedByRecipient(BORROW_AMOUNT)`
- L198: `function test_multipleOperators( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient) givenReceiptTokenSpendingIsApproved(recipient, address(depositManager), BORROW_AMOUNT)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/handleLoanRepay.t.sol

구분: test / 정의: ConvertibleDepositFacilityHandleLoanRepayTest

의존 import: `src/test/policies/ConvertibleDepositFacility/ConvertibleDepositFacilityTest.sol`

- L14: `function _takeSnapshot() internal`
- L30: `function test_givenDisabled_reverts() public`
- L42: `function test_givenCallerNotAuthorized_reverts( address caller_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR)`
- L58: `function test_whenAmountLessThanOneShare_reverts( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient) givenReserveTokenSpendingIsApprovedByRecipient givenVaultAccruesYield(iVault, 10_000e18)`
- L85: `function test_whenAmountGreaterThanBorrowed_givenSecondLoan( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenVaultHasDeposit(1000e18)`
- L187: `function test_whenAmountGreaterThanBorrowed( uint256 amount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient) givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient`
- L261: `function test_givenPayerHasInsufficientAllowance_reverts() public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient)`
- L293: `function test_success( uint256 amount_, uint256 yieldAmount_ ) public givenLocallyActive givenOperatorAuthorized(OPERATOR) givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositTokenDefault(recipient) givenCommitted(OPERATOR, previousDepositActual) givenBorrowed(OPERATOR, BORROW_AMOUNT, recipient) givenReserveTokenSpendingIsApprovedByRecipient`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/previewConvert.t.sol

구분: test / 정의: ConvertibleDepositFacilityPreviewConvertTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`

- L12: `function test_contractInactive_reverts() public`
- L23: `function test_arrayLengthMismatch_reverts() public givenLocallyActive`
- L42: `function test_anyPositionIsNotValid_reverts( uint256 positionIndex_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2)`
- L82: `function test_anyPositionHasReachedConversionExpiry_reverts( uint48 warpTime_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18)`
- L118: `function test_anyAmountIsGreaterThanRemainingDeposit_reverts( uint256 positionIndex_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18)`
- L163: `function test_amountIsZero_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasPosition(recipient, 3e18)`
- L188: `function test_convertedAmountIsZero_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasPosition(recipient, 3e18)`
- L216: `function test_anyPositionHasDifferentOwner_reverts( uint256 positionIndex_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasReserveToken(recipientTwo, 9e18) givenReserveTokenSpendingIsApproved(recipientTwo, address(depositManager), 9e18)`
- L252: `function test_allPositionsHaveDifferentOwner_reverts() public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18)`
- L283: `function test_anyPositionHasDifferentReceiptToken_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasDifferentTokenAndPosition(recipient, RESERVE_TOKEN_AMOUNT)`
- L316: `function test_anyPositionNotCreatedByConvertibleDepositFacility_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPosition(recipient, RESERVE_TOKEN_AMOUNT / 2) givenAddressHasYieldDepositPosition(recipient, RESERVE_TOKEN_AMOUNT / 2)`
- L344: `function test_reserveTokenHasSmallerDecimals( uint256 amountOne_, uint256 amountTwo_, uint256 amountThree_ ) public givenReserveTokenHasDecimals(6) givenLocallyActive givenAddressHasReserveToken(recipient, 9e6) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e6)`
- L403: `function test_success( uint256 amountOne_, uint256 amountTwo_, uint256 amountThree_ ) public givenLocallyActive givenAddressHasReserveToken(recipient, 9e18) givenReserveTokenSpendingIsApproved(recipient, address(depositManager), 9e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18) givenAddressHasPosition(recipient, 3e18)`
- L456: `function test_whenPositionFromSecondFacility_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/reclaim.t.sol

구분: test / 정의: ConvertibleDepositFacilityReclaimTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/interfaces/IERC20.sol`

- L19: `function _callReclaim(address user_, IERC20 asset_, uint8 period_, uint256 amount_) internal`
- L29: `function test_contractDisabled_reverts() public`
- L40: `function test_amountToReclaimIsZero_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L67: `function test_reclaimedAmountIsZero_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L97: `function test_insufficientAvailableDeposits_reverts( uint256 amount_ ) public givenLocallyActive givenAddressHasConvertibleDepositTokenDefault(recipient) givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasYieldDepositPosition(recipient, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT ) givenOperatorAuthorized(OPERATOR) givenCommitted(OPERATOR, RESERVE_TOKEN_AMOUNT)`
- L132: `function test_spendingIsNotApproved_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT )`
- L158: `function test_differentReceiptToken_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient mintYieldDepositToken(recipient, RESERVE_TOKEN_AMOUNT) givenAddressHasReserveToken(recipientTwo, RESERVE_TOKEN_AMOUNT) givenReserveTokenSpendingIsApproved( recipientTwo, address(depositManager), RESERVE_TOKEN_AMOUNT ) mintConvertibleDepositToken(recipientTwo, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L189: `function test_success() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenReceiptTokenSpendingIsApproved( recipient, address(depositManager), RESERVE_TOKEN_AMOUNT )`
- L243: `function test_success_fuzz( uint16 reclaimRate_, uint256 depositAmount_, uint256 yieldAmount_ ) public givenLocallyActive`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/setAssetPeriodReclaimRate.t.sol

구분: test / 정의: ConvertibleDepositFacilitySetAssetPeriodReclaimRateTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`

- L18: `function test_givenPolicyIsDisabled_reverts() public`
- L27: `function test_whenCallerIsNotManagerOrAdmin_reverts(address caller_) public givenLocallyActive`
- L38: `function test_givenAssetPeriodDoesNotExist_reverts() public givenLocallyActive`
- L57: `function test_whenReclaimRateIsGreaterThan100_reverts( uint16 reclaimRate_ ) public givenLocallyActive`
- L76: `function test_setsReclaimRate(uint16 reclaimRate_) public givenLocallyActive`
- L94: `function test_setsReclaimRate_manager(uint16 reclaimRate_) public givenLocallyActive`
- L112: `function test_setsReclaimRate_boundary_zero() public givenLocallyActive`
- L128: `function test_setsReclaimRate_boundary_hundred() public givenLocallyActive`
- L145: `function test_updatesExistingReclaimRate() public givenLocallyActive`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/split.t.sol

구분: test / 정의: ConvertibleDepositFacilitySplitTest

의존 import: `./ConvertibleDepositFacilityTest.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/bases/interfaces/IAssetManager.sol`

- L12: `function _split(uint256 amount_) internal returns (uint256)`
- L21: `function test_whenPositionFromSecondFacility_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient`
- L45: `function test_whenDisabled_reverts() public`
- L56: `function test_whenPositionDoesNotExist_reverts() public givenLocallyActive`
- L72: `function test_whenNotOwner_reverts( address caller_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, DEPOSIT_AMOUNT)`
- L99: `function test_givenMinimumDeposit_newPositionBelowMinimumDeposit( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, DEPOSIT_AMOUNT) givenMinimumDeposit(1e18)`
- L126: `function test_givenMinimumDeposit_oldPositionBelowMinimumDeposit( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, DEPOSIT_AMOUNT) givenMinimumDeposit(1e18)`
- L153: `function test_givenMinimumDeposit( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, DEPOSIT_AMOUNT) givenMinimumDeposit(1e18)`
- L193: `function test_success( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, DEPOSIT_AMOUNT)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ConvertibleDepositFacility/supportsInterface.t.sol

구분: test / 정의: ConvertibleDepositFacilitySupportsInterfaceTest

의존 import: `src/test/lib/ERC165.sol`, `./ConvertibleDepositFacilityTest.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/interfaces/IPeriodicTask.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`

- L16: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/CrossChainBridge.t.sol

구분: test / 정의: CrossChainBridgeTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `forge-std/console2.sol`, `solmate/utils/Bytes32AddressLib.sol`, `src/test/mocks/MockOhm.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/MINTR/MINTR.v1.sol`, `libraries/FullMath.sol`, `src/Kernel.sol`, `policies/CrossChainBridge.sol`, `policies/RolesAdmin.sol`, `layer-zero/mocks/LZEndpointMock.sol`

- L55: `function setUp() public`
- L137: `function test_configureDependencies() public`
- L149: `function test_requestPermissions() public`
- L175: `function testCorrectness_SendOhm(uint256 amount_) public`
- L190: `function testRevert_InsufficientAmountOnSend(uint256 amount_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/CrossChainBridgeFork.t.sol

구분: test / 정의: CrossChainBridgeForkTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `solmate/utils/Bytes32AddressLib.sol`, `src/test/lib/UserFactory.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockOhm.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/MINTR/MINTR.v1.sol`, `policies/CrossChainBridge.sol`, `policies/RolesAdmin.sol`, `src/test/lib/pigeon/layerzero/LayerZeroHelper.sol`, `src/Kernel.sol`

- L63: `function setUp() public`
- L143: `function testCorrectness_SendOhm(uint256 amount_) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/DepositManagerTest.sol

구분: test / 정의: DepositManagerTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/Kernel.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/policies/RolesAdmin.sol`, `src/policies/deposits/DepositManager.sol`, `src/policies/deposits/ReceiptTokenManager.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`, `@openzeppelin-5.3.0/token/ERC6909/draft-ERC6909.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/interfaces/IERC6909Wrappable.sol`, `@forge-std-1.9.6/StdError.sol`

- L63: `function setUp() public virtual`
- L164: `function _approveSpendingAsset(address owner_, uint256 amount_) internal`
- L185: `function _deposit(uint256 amount_, bool shouldWrap_) public`
- L237: `function _withdraw( address recipient_, uint256 amount_, bool wrapped_ ) internal returns (uint256 actualAmount)`
- L255: `function _withdraw(uint256 amount_, bool wrapped_) internal returns (uint256 actualAmount)`
- L259: `function _setAssetDepositCap(uint256 depositCap_) internal`
- L281: `function _accrueYield(uint256 yieldAmount_) internal`
- L287: `function _expectRevertNotEnabled() internal`
- L291: `function _expectRevertNotManagerOrAdmin() internal`
- L295: `function _expectRevertNotDepositOperator() internal`
- L302: `function _expectRevertNotConfiguredAsset() internal`
- L306: `function _expectRevertInvalidReceiptTokenId(IERC20 asset_, uint8 depositPeriod_) internal`
- L320: `function _expectRevertInvalidConfiguration(IERC20 asset_, uint8 depositPeriod_) internal`
- L331: `function _expectRevertConfigurationEnabled(IERC20 asset_, uint8 depositPeriod_) internal`
- L342: `function _expectRevertAssetPeriodDisabled(IERC20 asset_, uint8 depositPeriod_) internal`
- L353: `function _expectRevertZeroAddress() internal`
- L359: `function _expectRevertZeroAmount() internal`
- L363: `function _expectRevertERC20InsufficientAllowance() internal`
- L367: `function _expectRevertERC20InsufficientBalance() internal`
- L371: `function _expectRevertERC20CloneInsufficientAllowance() internal`
- L375: `function _expectRevertERC20CloneInsufficientBalance() internal`
- L379: `function _expectRevertReceiptTokenInsufficientAllowance( uint256 currentAllowance_, uint256 amount_ ) internal`
- L394: `function _expectRevertReceiptTokenInsufficientBalance( uint256 currentBalance_, uint256 amount_ ) internal`
- L409: `function _expectRevertInsolvent() internal`
- L414: `function _expectRevertDepositCapExceeded(uint256 balance_, uint256 depositCap_) internal`
- L425: `function _expectRevertBorrowingLimitExceeded(uint256 requested_, uint256 available_) internal`
- L437: `function _expectRevertBorrowedAmountExceeded(uint256 amount_, uint256 borrowed_) internal`
- L457: `function _assertAssetBalance( uint256 expectedSharesAmount_, uint256 expectedAssetAmount_, uint256 actualAssetAmount_, bool isDeposit_ ) internal view`
- L472: `function _assertAssetBalance( uint256 expectedSharesAmount_, uint256 expectedAssetAmount_, uint256 actualAssetAmount_, bool isDeposit_, uint256 delta_ ) internal view`
- L634: `function _assertReceiptTokenId( uint256 expectedReceiptTokenId_, uint256 actualReceiptTokenId_ ) internal pure`
- L641: `function _assertReceiptToken( uint256 unwrappedAmount_, uint256 wrappedAmount_, bool wrappedTokenExists_, bool isDeposit_ ) internal view`
- L695: `function _assertDepositAssetBalance( address account_, uint256 depositAssetBalance_ ) internal view`
- L702: `function _assertDepositAssetBalance( address account_, uint256 depositAssetBalance_, uint256 delta_ ) internal view`
- L716: `function _getExpectedActualAssets(uint256 depositAmount_) internal view returns (uint256)`
- L727: `function _getExpectedWithdrawnAssets(uint256 withdrawAmount_) internal view returns (uint256)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/addAsset.t.sol

구분: test / 정의: DepositManagerAddAssetTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`

- L22: `function _assertAssetConfiguration( IERC20 asset_, IERC4626 vault_, uint256 depositCap_, uint256 minimumDeposit_, bool isConfigured_ ) internal view`
- L68: `function test_givenCallerIsNotManagerOrAdmin_reverts(address caller_) public givenIsEnabled`
- L80: `function test_givenContractIsDisabled_reverts() public`
- L92: `function test_whenAssetIsZeroAddress_whenVaultIsZeroAddress_reverts() public givenIsEnabled`
- L99: `function test_whenAssetIsZeroAddress_reverts() public givenIsEnabled`
- L111: `function test_givenAssetIsAlreadyConfigured_whenVaultIsZeroAddress_reverts() public givenIsEnabled givenAssetIsAdded`
- L124: `function test_givenAssetIsAlreadyConfigured_reverts() public givenIsEnabled givenAssetIsAdded`
- L139: `function test_whenVaultIsZeroAddress() public givenIsEnabled`
- L152: `function test_givenVaultAssetDoesNotMatchAsset_reverts() public givenIsEnabled`
- L170: `function test_setsAssetVault( uint256 depositCap_, uint256 minimumDeposit_ ) public givenIsEnabled`
- L190: `function test_whenMinimumDepositExceedsDepositCap_reverts( uint256 depositCap_, uint256 minimumDeposit_ ) public givenIsEnabled`
- L213: `function test_whenDepositCapEqualsMinimumDeposit_succeeds( uint256 amount_ ) public givenIsEnabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/addAssetPeriod.t.sol

구분: test / 정의: DepositManagerAddAssetPeriodTest

의존 import: `./DepositManagerTest.sol`, `src/interfaces/IERC20.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/libraries/Uint2Str.sol`, `src/libraries/String.sol`

- L14: `function assertReceiptTokenConfigured( uint256 tokenId_, IERC20 asset_, uint8 depositPeriod_, address facility_, string memory facilityName_ ) internal view`
- L84: `function assertAssetConfigured( address asset_, uint8 depositPeriod_, address facility_ ) internal view`
- L175: `function test_givenPolicyIsDisabled_reverts() public`
- L184: `function test_whenCallerIsNotManagerOrAdmin_reverts(address caller_) public givenIsEnabled`
- L196: `function test_givenAssetVaultHasNotBeenConfigured_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L209: `function test_givenFacilityNameIsNotSet_reverts() public givenIsEnabled givenAssetIsAdded`
- L223: `function test_givenAssetIsAlreadyConfiguredWithSameDepositPeriod_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L245: `function test_whenAssetAddressIsZero_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L258: `function test_whenDepositPeriodIsZero_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`
- L288: `function test_givenAssetIsAlreadyConfiguredWithDifferentDepositPeriod() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L331: `function test_givenAssetIsAlreadyConfiguredWithDifferentFacility() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L368: `function test_configuresAsset() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`
- L396: `function test_unknownTokenIdReturnsEmptyValues() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/borrowingDefault.t.sol

구분: test / 정의: DepositManagerBorrowingDefaultTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`

- L22: `function test_givenDisabled_reverts() public`
- L41: `function test_givenNotDepositOperator_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L64: `function test_givenAssetNotConfigured_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L87: `function test_givenNoBorrows_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L114: `function test_whenDefaultAmountExceedsBorrowed_reverts( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT) givenDepositorHasApprovedSpendingReceiptToken(previousRecipientBorrowActualAmount)`
- L147: `function test_givenAssetSpendingNotApproved_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT)`
- L179: `function test_success( uint256 amount_, uint256 yieldAmount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT) givenDepositorHasApprovedSpendingReceiptToken(previousRecipientBorrowActualAmount)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/borrowingRepay.t.sol

구분: test / 정의: DepositManagerBorrowingRepayTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`

- L23: `function _takeSnapshot(uint256 amount_) internal`
- L39: `function test_givenDisabled_reverts() public`
- L58: `function test_givenNotDepositOperator_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L81: `function test_givenAssetNotConfigured_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L108: `function test_givenNoBorrows() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenRecipientHasApprovedSpendingAsset(BORROW_AMOUNT)`
- L180: `function test_whenAmountExceedsBorrowed_givenSecondLoan( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT) givenDepositorHasAsset(MINT_AMOUNT) givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT) givenRecipientHasApprovedSpendingAsset(100e18)`
- L263: `function test_whenAmountExceedsBorrowed( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT) givenRecipientHasApprovedSpendingAsset(100e18)`
- L339: `function test_givenAssetSpendingNotApproved_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT)`
- L367: `function test_whenAmountLessThanOneShare( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT) givenRecipientHasApprovedSpendingAsset(previousRecipientBorrowActualAmount)`
- L406: `function test_success( uint256 amount_, uint256 yieldAmount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT) givenRecipientHasApprovedSpendingAsset(previousRecipientBorrowActualAmount)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/borrowingWithdraw.t.sol

구분: test / 정의: DepositManagerBorrowingWithdrawTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`

- L23: `function _takeSnapshot(uint256 amount_) internal`
- L39: `function test_givenDisabled_reverts() public`
- L57: `function test_givenNotDepositOperator_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L79: `function test_whenRecipientIsZeroAddress_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L101: `function test_givenAssetNotConfigured_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L123: `function test_givenNoDeposits_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L148: `function test_givenNoBorrow_whenAmountExceedsDeposits_reverts( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L182: `function test_givenNoBorrow( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L273: `function test_whenAmountExceedsUnborrowed_reverts( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT)`
- L311: `function test_whenBorrowAmountIsLessThanOneShare( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT)`
- L391: `function test_success( uint256 amount_, uint256 yieldAmount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(BORROW_AMOUNT)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/claimYield.t.sol

구분: test / 정의: DepositManagerClaimYieldTest

의존 import: `./DepositManagerTest.sol`

- L7: `function _getExpectedMaxYield() internal view returns (uint256)`
- L24: `function _takeSnapshot() internal`
- L38: `function test_givenContractIsDisabled_reverts() public`
- L48: `function test_givenCallerIsNotDepositOperator_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L62: `function test_givenDepositAssetIsNotConfigured_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L76: `function test_insolvent_reverts( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L101: `function test_whenAmountLessThanOneShare( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L164: `function test_claimYield_givenAssetPeriodIsDisabled( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenAssetPeriodIsDisabled`
- L229: `function test_claimYield_givenVaultAddressIsZeroAddress() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAddedWithZeroAddress givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L250: `function test_givenBorrowed_claimYield( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(1e18)`
- L321: `function test_claimYield( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L386: `function test_claimYield_fuzz( uint256 depositAmount_, uint256 yieldAmount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(type(uint256).max)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/deposit.t.sol

구분: test / 정의: DepositManagerDepositTest

의존 import: `./DepositManagerTest.sol`, `src/test/mocks/MockERC20FeeOnTransfer.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`

- L27: `function test_givenPolicyIsDisabled_reverts() public`
- L45: `function test_whenCallerIsNotDepositOperator_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L69: `function test_givenAssetPeriodDoesNotExist_givenAssetVaultIsSet_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`
- L89: `function test_givenAssetPeriodDoesNotExist_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`
- L112: `function test_givenAssetPeriodIsDisabled_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenAssetPeriodIsDisabled`
- L137: `function test_whenDepositorAddressIsZeroAddress_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L161: `function test_whenDepositAmountIsZero_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L185: `function test_whenDepositAmountIsBelowMinimum_reverts( uint256 minimumDeposit_, uint256 depositAmount_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L224: `function test_givenDepositorHasNotApprovedSpendingAsset_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L249: `function test_givenDepositorDoesNotHaveSufficientAssetBalance_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT + 1)`
- L275: `function test_givenAssetIsFeeOnTransfer_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L323: `function test_givenAssetDepositCapIsZero_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenAssetDepositCapIsSet(0) givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT)`
- L352: `function test_givenAssetIsAddedWithZeroAddress_givenTotalAssetsAreGreaterThanDepositCap_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAddedWithZeroAddress givenAssetDepositCapIsSet(101e18) givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasAsset(MINT_AMOUNT) givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT)`
- L386: `function test_givenAssetIsAddedWithZeroAddress( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAddedWithZeroAddress givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT)`
- L433: `function test_whenShouldWrapIsTrue_givenReceiptTokenHasNotBeenWrapped() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT)`
- L476: `function test_whenShouldWrapIsTrue_givenReceiptTokenHasBeenWrapped() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(10e18, true)`
- L517: `function test_givenTotalAssetsAreGreaterThanDepositCap_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetDepositCapIsSet(101e18) givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasAsset(MINT_AMOUNT) givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT)`
- L548: `function test_whenAmountLessThanOneShare_reverts( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT)`
- L588: `function test_success( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/disableAssetPeriod.sol

구분: test / 정의: DepositManagerDisableAssetPeriodTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`

- L22: `function test_givenContractIsDisabled_reverts() public`
- L32: `function test_givenCallerIsNotManagerOrAdmin_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L46: `function test_givenThereIsNoAssetPeriod_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L60: `function test_givenAssetPeriodIsAlreadyDisabled_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L80: `function test_setsAssetPeriodToDisabled() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/enableAssetPeriod.sol

구분: test / 정의: DepositManagerEnableAssetPeriodTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`

- L22: `function test_givenContractIsDisabled_reverts() public`
- L32: `function test_givenCallerIsNotManagerOrAdmin_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L46: `function test_givenThereIsNoAssetPeriod_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L60: `function test_givenAssetPeriodIsAlreadyEnabled_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L76: `function test_setsAssetPeriodToEnabled() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/maxClaimYield.t.sol

구분: test / 정의: DepositManagerMaxClaimYieldTest

의존 import: `./DepositManagerTest.sol`

- L7: `function _getExpectedMaxYield() internal view returns (uint256)`
- L22: `function _takeSnapshot() internal`
- L34: `function test_givenContractIsDisabled() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenIsDisabled`
- L57: `function test_givenAssetVaultIsNotConfigured() public givenIsEnabled givenFacilityNameIsSetDefault`
- L69: `function test_givenAssetPeriodIsDisabled() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenAssetPeriodIsDisabled`
- L92: `function test_givenAssetIsAddedWithZeroAddress() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAddedWithZeroAddress givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L109: `function test_givenBorrowedFullAmount() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(previousDepositorDepositActualAmount)`
- L145: `function test_givenBorrowedPartialAmount() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenBorrow(1e18)`
- L189: `function test_givenNoYieldToClaim() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L205: `function test_maxClaimYield() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/rescue.t.sol

구분: test / 정의: DepositManagerRescueTest, address, address

의존 import: `./DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/utils/RoleDefinitions.sol`

- L15: `function setUp() public override`
- L26: `function test_rescue_givenContractDisabled_reverts() public`
- L36: `function test_rescue_givenCallerNotAdmin_reverts() public givenIsEnabled`
- L51: `function test_rescue_givenNoManagedAssets_givenTokenAddressZero_reverts() public givenIsEnabled`
- L61: `function test_rescue_givenAssetWithZeroVault_givenTokenAddressZero_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAddedWithZeroAddress`
- L78: `function test_rescue_givenAssetWithVault_givenTokenAddressZero_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`
- L94: `function test_rescue_givenTokenIsConfiguredAsset_givenAssetDisabled_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded`
- L117: `function test_rescue_givenTokenIsConfiguredAsset_reverts() public givenIsEnabled givenAssetIsAdded`
- L136: `function test_rescue_givenTokenIsConfiguredVault_reverts() public givenIsEnabled givenAssetIsAdded`
- L155: `function test_rescue_givenTokenNotConfigured_givenZeroBalance_doesNotRevertOrEmit() public givenIsEnabled`
- L169: `function test_rescue_givenTokenNotConfigured_givenHasBalance_transfersToTrsryAndEmits() public givenIsEnabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/setAssetDepositCap.t.sol

구분: test / 정의: DepositManagerSetAssetDepositCapTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/bases/interfaces/IAssetManager.sol`

- L13: `function test_givenContractIsNotEnabled_reverts() public`
- L25: `function test_givenCallerIsNotAdminOrManager_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L41: `function test_givenAssetIsNotConfigured_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L57: `function test_whenDepositCapIsLessThanMinimumDeposit_reverts( uint256 minimumDeposit_, uint256 depositCap_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L84: `function test_setDepositCap( uint256 depositCap_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`
- L103: `function test_depositCapEqualsMinimumDeposit() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`
- L132: `function test_bothZeroValues() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/setAssetMinimumDeposit.t.sol

구분: test / 정의: DepositManagerSetAssetMinimumDepositTest

의존 import: `src/test/policies/DepositManager/DepositManagerTest.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`, `src/bases/interfaces/IAssetManager.sol`

- L18: `function test_givenCallerIsNotManagerOrAdmin_reverts( address caller_ ) public givenIsEnabled givenAssetIsAdded`
- L32: `function test_givenContractIsDisabled_reverts() public`
- L43: `function test_givenAssetIsNotConfigured_reverts() public givenIsEnabled`
- L53: `function test_whenMinimumDepositExceedsDepositCap_reverts( uint256 depositCap_, uint256 minimumDeposit_ ) public givenIsEnabled`
- L80: `function test_setsAssetMinimumDeposit( uint256 minimumDeposit_ ) public givenIsEnabled givenAssetIsAdded`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/setOperatorName.t.sol

구분: test / 정의: DepositManagerSetOperatorNameTest

의존 import: `./DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `@forge-std-1.9.6/console2.sol`

- L19: `function test_givenContractIsDisabled_reverts() public`
- L31: `function test_givenCallerIsNotManagerOrAdmin_reverts(address caller_) public givenIsEnabled`
- L45: `function test_givenOperatorNameAlreadySet_reverts() public givenIsEnabled`
- L66: `function test_givenOperatorNameIsEmpty_reverts() public givenIsEnabled`
- L80: `function test_givenOperatorNameAlreadyInUse_reverts() public givenIsEnabled`
- L99: `function test_givenOperatorNameLengthGreaterThanThree_reverts() public givenIsEnabled`
- L113: `function test_givenOperatorNameContainsInvalidCharacters_reverts( uint8 index_, bytes1 character_ ) public givenIsEnabled`
- L149: `function test_success( bytes1 character1_, bytes1 character2_, bytes1 character3_ ) public givenIsEnabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/supportsInterface.t.sol

구분: test / 정의: DepositManagerSupportsInterfaceTest

의존 import: `./DepositManagerTest.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/test/lib/ERC165.sol`

- L15: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositManager/withdraw.t.sol

구분: test / 정의: DepositManagerWithdrawTest

의존 import: `./DepositManagerTest.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`

- L15: `function test_givenContractIsDisabled_reverts() public`
- L34: `function test_givenCallerDoesNotHaveDepositOperatorRole_reverts( address caller_ ) public givenIsEnabled givenFacilityNameIsSetDefault`
- L57: `function test_givenDepositAssetConfigurationDoesNotExist_reverts() public givenIsEnabled givenFacilityNameIsSetDefault`
- L81: `function test_givenWrappedIsTrue_givenDepositorHasNotApprovedContractToSpendWrappedReceiptToken_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, true)`
- L108: `function test_givenWrappedIsTrue_givenDepositorWrappedReceiptTokenBalanceIsInsufficient_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, true) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT + 1)`
- L136: `function test_givenWrappedIsTrue() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, true) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L171: `function test_givenDepositorHasNotApprovedContractToSpendReceiptToken_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false)`
- L198: `function test_givenDepositorReceiptTokenBalanceIsInsufficient_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT + 1)`
- L231: `function test_givenAssetIsAddedWithZeroAddress_givenRemainingDeposit( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAddedWithZeroAddress givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L268: `function test_givenAssetIsAddedWithZeroAddress() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAddedWithZeroAddress givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L298: `function test_givenAssetPeriodIsDisabled() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT) givenAssetPeriodIsDisabled`
- L335: `function test_givenRemainingDeposit( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L361: `function test_givenRecipientAddressIsDifferentToDepositor_zeroAddress_reverts() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L378: `function test_givenRecipientAddressIsDifferentToDepositor( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L406: `function test_givenMaxYieldClaimed() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L460: `function test_givenMaxYieldClaimed_fuzz( uint256 depositAmount_, uint256 yieldAmount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(type(uint256).max) givenDepositorHasApprovedSpendingReceiptToken(type(uint256).max)`
- L525: `function test_withdraw() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`
- L560: `function test_givenAssetDepositCapIsExceeded() public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT) givenAssetDepositCapIsSet(0)`
- L596: `function test_withdraw_lessThanOneVaultShare( uint256 amount_ ) public givenIsEnabled givenFacilityNameIsSetDefault givenAssetIsAdded givenAssetPeriodIsAdded givenDepositorHasApprovedSpendingAsset(MINT_AMOUNT) givenDeposit(MINT_AMOUNT, false) givenDepositorHasApprovedSpendingReceiptToken(MINT_AMOUNT)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/DepositRedemptionVaultTest.sol

구분: test / 정의: DepositRedemptionVaultTest

의존 import: `forge-std/Test.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/policies/deposits/DepositRedemptionVault.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/modules/MINTR/OlympusMinter.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/modules/DEPOS/OlympusDepositPositionManager.sol`, `src/policies/RolesAdmin.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/deposits/DepositManager.sol`, `src/policies/deposits/ReceiptTokenManager.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/policies/interfaces/deposits/IConvertibleDepositFacility.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `@openzeppelin-5.3.0/token/ERC6909/draft-ERC6909.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`

- L88: `function setUp() public virtual`
- L128: `function _createStack() internal`
- L334: `function _createCDPosition( address account_, uint256 amount_, uint256 conversionPrice_, bool wrapPosition_ ) internal returns (uint256 positionId)`
- L352: `function _createCDPosition( address account_, uint256 amount_, uint256 conversionPrice_, bool wrapPosition_, bool wrapReceipt_ ) internal returns (uint256 positionId)`
- L371: `function _createCDPosition( IERC20 asset_, uint8 depositPeriod_, address account_, uint256 amount_, uint256 conversionPrice_, bool wrapPosition_, bool wrapReceipt_ ) internal returns (uint256 positionId)`
- L402: `function _createDeposit( address account_, IERC20 asset_, uint8 depositPeriod_, uint256 amount_ ) internal returns (uint256)`
- L450: `function _createYDPosition( address account_, uint256 amount_ ) internal returns (uint256 positionId)`
- L540: `function _startRedemption( address user_, IERC20 asset_, uint8 depositPeriod_, uint256 amount_ ) internal`
- L561: `function _depositAndStartRedemption( address user_, IERC20 asset_, uint8 depositPeriod_, uint256 amount_ ) internal`
- L608: `function _getWrappedReceiptToken( IERC20 asset_, uint8 depositPeriod_ ) internal view returns (IERC20)`
- L620: `function _accrueYield(IERC4626 vault_, uint256 amount_) internal`
- L656: `function _takeRateSnapshot() internal`
- L715: `function _repayLoan( address user_, uint16 redemptionId_, uint256 amount_, uint256 maxSlippage_ ) internal`
- L725: `function _repayLoan(address user_, uint16 redemptionId_, uint256 amount_) internal`
- L752: `function _assertMintApproval(uint256 expected_) internal view`
- L760: `function _assertReceiptTokenBalance( address recipient_, uint256 depositAmount_, bool isWrapped_ ) internal view`
- L796: `function _assertAssetBalance( uint256 expectedTreasuryBalance_, uint256 expectedRecipientBalance_ ) internal view`
- L817: `function _assertVaultBalance() internal view`
- L823: `function _assertAvailableDeposits(uint256 expected_) internal view`
- L831: `function _assertRedemption( address user_, uint16 redemptionId_, IERC20 depositToken_, uint8 depositPeriod_, uint256 amount_, address facility_ ) internal view`
- L848: `function _assertLoan( address user_, uint16 redemptionId_, uint256 initialPrincipal_, uint256 principal_, uint256 interest_, bool isDefaulted_, uint48 dueDate_ ) internal view`
- L869: `function _assertLoan( address user_, uint16 redemptionId_, uint256 principal_, uint256 interest_, bool isDefaulted_, uint48 dueDate_ ) internal view`
- L888: `function _assertDepositTokenBalances( address user_, uint256 userExpected_, uint256 treasuryExpected_, uint256 claimerExpected_ ) internal view`
- L921: `function _assertReceiptTokenBalances( address user_, uint256 userExpected_, uint256 redemptionVaultExpected_ ) internal view`
- L940: `function _expectRoleRevert(bytes32 role_) internal`
- L944: `function _expectRevertNotAuthorized() internal`
- L948: `function _expectRevertNotEnabled() internal`
- L952: `function _expectRevertInvalidConfiguration(IERC20 asset_, uint8 depositPeriod_) internal`
- L962: `function _expectRevertDepositNotConfigured(IERC20 asset_, uint8 depositPeriod_) internal`
- L973: `function _expectRevertRedemptionVaultZeroAmount() internal`
- L979: `function _expectRevertReceiptTokenInsufficientAllowance( address spender_, uint256 currentAllowance_, uint256 amount_ ) internal`
- L995: `function _expectRevertReceiptTokenInsufficientBalance( uint256 currentBalance_, uint256 amount_ ) internal`
- L1010: `function _expectRevertInsufficientAvailableDeposits( uint256 requestedAmount_, uint256 availableAmount_ ) internal`
- L1023: `function _expectRevertInvalidFacility(address facility_) internal`
- L1032: `function _expectRevertFacilityNotRegistered(address facility_) internal`
- L1041: `function _expectRevertFacilityExists(address facility_) internal`
- L1050: `function _expectRevertInvalidRedemptionId(address user_, uint16 redemptionId_) internal`
- L1060: `function _expectRevertInvalidLoan(address user_, uint16 redemptionId_) internal`
- L1070: `function _expectRevertMaxSlippageExceededPartial() internal`
- L1076: `function _expectRevertMaxSlippageExceeded( address user_, uint16 redemptionId_, uint256 actualAmount_, uint256 maxAmount_ ) internal`
- L1093: `function _expectRevertMaxBorrowPercentageNotSet(IERC20) internal`
- L1099: `function _expectRevertDepositFacilityZeroAmount() internal`
- L1105: `function _expectRevertInterestRateNotSet(IERC20 asset_) internal`
- L1115: `function _expectRevertLoanIncorrectState(address user_, uint16 redemptionId_) internal`
- L1125: `function _expectRevertERC20InsufficientAllowance() internal`
- L1129: `function _expectRevertOutOfBounds(uint16 rate_) internal`
- L1138: `function _expectRevertRedemptionVaultUnpaidLoan(address user_, uint16 redemptionId_) internal`
- L1148: `function _expectRevertInvalidAmount( address user_, uint16 redemptionId_, uint256 amount_ ) internal`
- L1163: `function _expectRevertAlreadyRedeemed(address user_, uint16 redemptionId_) internal`
- L1173: `function _expectRevertZeroAddress() internal`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/authorizeFacility.t.sol

구분: test / 정의: DepositRedemptionVaultAuthorizeFacilityTest

의존 import: `./DepositRedemptionVaultTest.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`

- L20: `function test_callerNotAdmin_reverts(address caller_) public`
- L35: `function test_facilityAddressZero_reverts() public`
- L47: `function test_facilityAlreadyRegistered_reverts() public`
- L59: `function test_facilityDoesNotImplementIDepositFacility_reverts() public`
- L76: `function test_success() public givenFacilityIsDeauthorized(cdFacilityAddress)`
- L108: `function test_multipleFacilities() public givenFacilityIsDeauthorized(cdFacilityAddress) givenFacilityIsDeauthorized(address(cdFacilityTwo))`
- L150: `function test_reauthorizeAfterDeauthorization() public givenFacilityIsDeauthorized(cdFacilityAddress)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/borrowAgainstRedemption.t.sol

구분: test / 정의: DepositRedemptionVaultBorrowAgainstRedemptionTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/libraries/FullMath.sol`

- L21: `function test_givenContractIsDisabled_reverts() public`
- L33: `function test_givenRedemptionIdIsInvalid_reverts() public givenLocallyActive`
- L45: `function test_givenFacilityIsNotAuthorized_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenFacilityIsDeauthorized(address(cdFacility))`
- L62: `function test_givenBorrowPercentageIsZero_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenMaxBorrowPercentage(iReserveToken, 0)`
- L79: `function test_givenInterestRateIsZero_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenAnnualInterestRate(iReserveToken, 0)`
- L96: `function test_givenLoanAlreadyExists_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoan(recipient, 0)`
- L113: `function test_borrowAmountLessThanZero_reverts( uint256 commitmentAmount_ ) public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 1)`
- L144: `function test_success( uint48 elapsed_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT)`
- L180: `function test_givenOtherDeposits( uint48 elapsed_ ) public givenLocallyActive givenAddressHasConvertibleDepositTokenDefault(COMMITMENT_AMOUNT) givenCommittedDefault(COMMITMENT_AMOUNT)`
- L221: `function test_givenCommitmentAmountFuzz( uint256 commitmentAmount_ ) public givenLocallyActive givenAddressHasConvertibleDepositToken( recipientTwo, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositTokenDefault(RESERVE_TOKEN_AMOUNT) givenVaultAccruesYield(iVault, 3e18)`
- L304: `function test_givenCommitmentAmountFuzz_givenYieldAmountFuzz( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_ ) public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L386: `function test_givenCommitmentAmountFuzz_givenYieldAmountFuzz_givenMaxBorrowPercentageFuzz( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_, uint16 maxBorrowPercentage_ ) public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L495: `function test_givenMaxBorrowPercentageIsSmall_givenCommitmentAmountIsSmall_reverts( uint256 redemptionAmount_ ) public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 1) givenAddressHasConvertibleDepositTokenDefault(1e18) givenVaultAccruesYield(iVault, 3e18)`
- L518: `function test_givenMaxBorrowPercentageIsSmall_givenCommitmentAmountIsSmall_whenActualLoanAmountIsLessThanOne_reverts( uint256 redemptionAmount_ ) public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 1) givenAddressHasConvertibleDepositTokenDefault(1e18) givenVaultAccruesYield(iVault, 3e18)`
- L541: `function test_givenMaxBorrowPercentageIsSmall( uint256 redemptionAmount_ ) public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 1) givenAddressHasConvertibleDepositTokenDefault(1e18) givenVaultAccruesYield(iVault, 3e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/cancelRedemption.t.sol

구분: test / 정의: DepositRedemptionVaultCancelRedemptionTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/interfaces/IERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`

- L20: `function _assertRedemptionCancelled( address user_, uint16 redemptionId_, IERC20 depositToken_, uint8 depositPeriod_, uint256 depositTokenBalanceBefore_, uint256 amount_, uint256 previousUserCommitmentAmount_ ) internal view`
- L59: `function test_contractDisabled_reverts() public`
- L71: `function test_invalidCommitmentId_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L87: `function test_redemptionIdExistsForDifferentUser_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L103: `function test_deauthorizedFacility_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenFacilityIsDeauthorized(address(cdFacility))`
- L120: `function test_amountIsZero_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L136: `function test_amountGreaterThanCommitment_reverts( uint256 amount_ ) public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L157: `function test_success_partialCancellation( uint256 firstAmount_, uint256 secondAmount_ ) public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L208: `function test_success_fullCancellation() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L263: `function test_givenLoanPosition_unpaid_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault`
- L280: `function test_givenLoanPosition_partiallyPaid_reverts( uint256 amount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L307: `function test_givenLoanPosition_paid( uint256 amount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L370: `function test_givenLoanPosition_givenDefaultedWithoutRetainedRedemption_reverts( uint256 amount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0) givenLoanClaimedDefault(recipient, 0)`
- L394: `function test_givenLoanPosition_givenDefaultedWithRetainedRedemption( uint256 amount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient givenLoanRepaid(recipient, 0, LOAN_AMOUNT / 2) givenLoanExpired(recipient, 0) givenLoanClaimedDefault(recipient, 0)`
- L444: `function test_success( uint256 amount_ ) public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L490: `function test_givenOtherDeposits( uint256 amount_ ) public givenLocallyActive givenAddressHasConvertibleDepositTokenDefault(COMMITMENT_AMOUNT) givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L533: `function test_positionBased_succeeds( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L595: `function test_positionBased_givenPositionTransferred() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L666: `function test_positionBased_givenPositionSplit() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/claimDefaultedLoan.t.sol

구분: test / 정의: DepositRedemptionVaultClaimDefaultedLoanTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`

- L31: `function test_givenContractIsDisabled_reverts() public`
- L43: `function test_givenRedemptionIdIsInvalid_reverts( uint16 redemptionId_ ) public givenLocallyActive`
- L57: `function test_givenLoanHasNotBeenCreated_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT)`
- L73: `function test_givenFacilityIsNotAuthorized_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenFacilityIsDeauthorized(address(cdFacility))`
- L91: `function test_givenLoanHasNotExpired_reverts( uint48 elapsed_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault`
- L108: `function test_givenLoanIsDefaulted_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0) givenLoanClaimedDefault(recipient, 0)`
- L127: `function test_givenLoanIsFullyRepaid_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L159: `function test_givenLoanPrincipalHasBeenPartiallyRepaid( uint256 principalAmount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L252: `function test_givenClaimDefaultRewardPercentageIsNonZero_givenNoRetainedCollateral() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenMaxBorrowPercentage(iReserveToken, 100e2) givenLoanDefault givenLoanExpired(recipient, 0) givenClaimDefaultRewardPercentage(100)`
- L329: `function test_givenClaimDefaultRewardPercentageIsZero() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0)`
- L403: `function test_givenClaimDefaultRewardPercentageIsNonZero() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0) givenClaimDefaultRewardPercentage(100)`
- L469: `function test_givenCommitmentAmountFuzz( uint256 commitmentAmount_ ) public givenLocallyActive givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositToken( recipientTwo, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositTokenDefault(RESERVE_TOKEN_AMOUNT) givenVaultAccruesYield(iVault, 3e18) givenClaimDefaultRewardPercentage(100)`
- L566: `function test_givenCommitmentAmountFuzz_givenYieldFuzz( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_, uint256 yieldAmountTwo_ ) public givenLocallyActive givenVaultHasDeposit(1000e18) givenClaimDefaultRewardPercentage(100)`
- L682: `function test_givenMaxBorrowPercentageIs9999_givenClaimDefaultRewardPercentageIsNonZero_givenYieldAccrued_smallAmount() public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 9999) givenCommittedDefault(10000) givenLoanDefault givenLoanExpired(recipient, 0) givenClaimDefaultRewardPercentage(100) givenVaultAccruesYield(iVault, 3e18)`
- L772: `function test_givenMaxBorrowPercentageIs100_givenClaimDefaultRewardPercentageIsNonZero() public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 100e2) givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0) givenClaimDefaultRewardPercentage(100)`
- L839: `function test_givenMaxBorrowPercentageIs100_givenClaimDefaultRewardPercentageIsNonZero_givenPrincipalRepayment() public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 100e2) givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenClaimDefaultRewardPercentage(100) givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L923: `function test_givenMaxBorrowPercentageIs100_givenClaimDefaultRewardPercentageIsNonZero_givenPrincipalRepayment_givenYieldAccrued() public givenLocallyActive givenMaxBorrowPercentage(iReserveToken, 100e2) givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenClaimDefaultRewardPercentage(100) givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient givenVaultAccruesYield(iVault, 3e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/deauthorizeFacility.t.sol

구분: test / 정의: DepositRedemptionVaultDeauthorizeFacilityTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`

- L22: `function test_callerNotAdminOrEmergency_reverts(address caller_) public`
- L36: `function test_facilityNotRegistered_reverts() public`
- L56: `function test_success() public givenFacilityIsAuthorized(testFacility)`
- L88: `function test_multipleFacilities_deauthorizeOne() public`
- L140: `function test_deauthorizeAllFacilities() public`
- L175: `function test_reauthorizeAfterDeauthorization() public givenFacilityIsAuthorized(testFacility)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/extendLoan.t.sol

구분: test / 정의: DepositRedemptionVaultExtendLoanTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/libraries/FullMath.sol`

- L17: `function test_givenContractIsDisabled_reverts() public`
- L29: `function test_givenRedemptionIdIsInvalid_reverts() public givenLocallyActive`
- L47: `function test_givenLoanHasNotBeenCreated_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT)`
- L69: `function test_givenFacilityIsNotAuthorized_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenFacilityIsDeauthorized(address(cdFacility))`
- L87: `function test_whenMonthsIsZero_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault`
- L110: `function test_givenLoanHasExpired_reverts( uint48 elapsed_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault`
- L135: `function test_givenLoanIsDefaulted_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0) givenLoanClaimedDefault(recipient, 0)`
- L160: `function test_givenLoanIsRepaid_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L189: `function test_givenAnnualInterestRateIsNotSet_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenAnnualInterestRate(iReserveToken, 0)`
- L213: `function test_givenCallerHasNotApprovedSpending_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken`
- L235: `function test_givenLoanInterestPartiallyRepaid( uint256 amount_, uint8 months_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L300: `function test_givenLoanPrincipalPartiallyRepaid( uint256 principalAmount_, uint8 months_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L372: `function test_success( uint8 months_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/finishRedemption.t.sol

구분: test / 정의: DepositRedemptionVaultFinishRedemptionTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/interfaces/IERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@forge-std-1.9.6/console2.sol`

- L22: `function _assertRedeemed( address user_, uint16 redemptionId_, IERC20 depositToken_, uint8 depositPeriod_, address facility_, uint256 amount_, uint256 otherUserCommitmentAmount_, uint256 alreadyRedeemedAmount_, uint256 cancelledAmount_ ) internal view`
- L85: `function test_contractDisabled_reverts() public`
- L97: `function test_redemptionIdDoesNotExist_reverts() public givenLocallyActive`
- L109: `function test_redemptionIdExistsForDifferentUser_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L125: `function test_deauthorizedFacility_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenFacilityIsDeauthorized(address(cdFacility))`
- L142: `function test_beforeRedeemableTimestamp_reverts( uint48 timestamp_ ) public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L176: `function test_alreadyRedeemed_reverts() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenCommitmentPeriodElapsed(0) givenRedeemed(recipient, 0)`
- L194: `function test_existingCommitment_sameUser( uint8 index_ ) public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenCommitmentPeriodElapsed(0)`
- L250: `function test_existingCommitment_differentUser() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenCommitted(recipientTwo, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenCommitmentPeriodElapsed(0)`
- L301: `function test_givenLoanPosition_unpaid_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenCommitmentPeriodElapsed(0)`
- L319: `function test_givenLoanPosition_partiallyPaid_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L348: `function test_givenLoanPosition_paid() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient`
- L412: `function test_givenLoanPosition_givenDefaultedWithoutRetainedRedemption_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0) givenLoanClaimedDefault(recipient, 0) givenCommitmentPeriodElapsed(0)`
- L436: `function test_givenLoanPosition_givenDefaultedWithRetainedRedemption() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenReserveTokenSpendingByRedemptionVaultIsApprovedByRecipient givenLoanRepaid(recipient, 0, LOAN_AMOUNT / 2) givenLoanExpired(recipient, 0) givenLoanClaimedDefault(recipient, 0) givenCommitmentPeriodElapsed(0)`
- L487: `function test_cancelled( uint256 cancelledAmount_ ) public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L608: `function test_success() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L663: `function test_success_fuzz( uint48 timestamp_ ) public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT)`
- L714: `function test_givenCommitmentAmountFuzz( uint256 commitmentAmount_ ) public givenLocallyActive givenAddressHasConvertibleDepositTokenDefault(RESERVE_TOKEN_AMOUNT) givenVaultAccruesYield(iVault, 100e18)`
- L779: `function test_whenWithdrawnAmountIsZero( uint256 redemptionAmount ) public givenLocallyActive givenAddressHasConvertibleDepositTokenDefault(RESERVE_TOKEN_AMOUNT) givenVaultAccruesYield(iVault, 10_000e18)`
- L847: `function test_positionBased( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L923: `function test_positionBased_startRedemptionOnOrAfterExpiry_canFinishImmediately( uint256 amount_, uint48 timeOffset_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L1001: `function test_positionBased_split() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L1055: `function test_positionBased_transferred() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/repayLoan.t.sol

구분: test / 정의: DepositRedemptionVaultRepayLoanTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/bases/interfaces/IAssetManager.sol`

- L24: `function test_givenContractIsDisabled_reverts() public`
- L35: `function test_givenRedemptionIdIsInvalid_reverts() public givenLocallyActive`
- L46: `function test_givenLoanHasNotBeenCreated_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT)`
- L61: `function test_givenFacilityIsNotAuthorized_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenFacilityIsDeauthorized(address(cdFacility))`
- L78: `function test_whenAmountIsZero_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault`
- L94: `function test_givenLoanHasExpired_reverts( uint48 elapsed_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault`
- L112: `function test_givenLoanIsDefaulted_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenLoanExpired(recipient, 0) givenLoanClaimedDefault(recipient, 0)`
- L130: `function test_givenLoanIsRepaid_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L156: `function test_whenAmountIsGreaterThanPrincipalAndInterest_reverts( uint256 amount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L187: `function test_givenCallerHasNotApprovedSpending_reverts() public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken`
- L205: `function test_whenAmountIsLessThanOrEqualToInterestOwed_givenMaxSlippage( uint256 amount_, uint256 maxSlippage_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L267: `function test_whenAmountIsLessThanOrEqualToInterestOwed( uint256 amount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L331: `function test_whenAmountIsGreaterThanInterestOwed_givenMinimumDeposit() public givenLocallyActive givenMinimumDeposit(1e16) givenVaultHasDeposit(1000e18)`
- L419: `function test_whenAmountIsGreaterThanInterestOwed( uint256 principalAmount_ ) public givenLocallyActive givenCommittedDefault(COMMITMENT_AMOUNT) givenLoanDefault givenRecipientHasReserveToken givenReserveTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`
- L482: `function test_whenAmountIsGreaterThanInterestOwed_givenDepositCap() public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L592: `function test_givenCommitmentAmountFuzz_repayInFull( uint256 commitmentAmount_ ) public givenLocallyActive givenVaultHasDeposit(1000e18) givenAddressHasConvertibleDepositToken( recipientTwo, iReserveToken, PERIOD_MONTHS, RESERVE_TOKEN_AMOUNT ) givenAddressHasConvertibleDepositTokenDefault(RESERVE_TOKEN_AMOUNT) givenVaultAccruesYield(iVault, 3e18)`
- L671: `function test_givenCommitmentAmountFuzz_givenYieldFuzz_repayInFull( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_, uint256 yieldAmountTwo_ ) public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L753: `function test_smallPayments() public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L807: `function test_givenVaultHasDifferentWithdrawableAmount_whenRepayingInFull_whenMaxSlippageIsZero_reverts( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_, uint256 yieldAmountTwo_ ) public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L851: `function test_givenVaultHasDifferentWithdrawableAmount_whenRepayingInFull_whenSlippageIsGreaterThanMax_reverts( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_, uint256 yieldAmountTwo_ ) public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L895: `function test_givenVaultHasDifferentWithdrawableAmount_whenRepayingInFull_whenSlippageIsLessThanMax( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_, uint256 yieldAmountTwo_, uint256 maxSlippage_ ) public givenLocallyActive givenVaultHasDeposit(1000e18)`
- L986: `function test_givenVaultHasDifferentWithdrawableAmount_whenRepayingInFull_whenSlippageIsLessThanMax_givenSecondLoan( uint256 depositAmount_, uint256 commitmentAmount_, uint256 yieldAmount_, uint256 yieldAmountTwo_, uint256 maxSlippage_ ) public givenLocallyActive givenVaultHasDeposit(1000e18)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/setAnnualInterestRate.t.sol

구분: test / 정의: DepositRedemptionVaultSetAnnualInterestRateTest

의존 import: `./DepositRedemptionVaultTest.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `src/interfaces/IERC20.sol`

- L17: `function test_givenContractIsDisabled_reverts() public`
- L33: `function test_givenCallerIsNotAdminOrManager_reverts( address caller_ ) public givenLocallyActive`
- L53: `function test_whenRateIsGreaterThan100e2_reverts(uint16 rate_) public givenLocallyActive`
- L67: `function test_whenAssetIsZeroAddress_reverts(uint16 rate_) public givenLocallyActive`
- L81: `function test_whenFacilityIsZeroAddress_reverts(uint16 rate_) public givenLocallyActive`
- L96: `function test_givenAssetIsNotSupported(bool isAdmin_, uint16 rate_) public givenLocallyActive`
- L122: `function test_givenFacilityIsNotAuthorized( bool isAdmin_, uint16 rate_ ) public givenLocallyActive`
- L150: `function test_givenAssetIsSupported(bool isAdmin_, uint16 rate_) public givenLocallyActive`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/setClaimDefaultRewardPercentage.t.sol

구분: test / 정의: DepositRedemptionVaultSetClaimDefaultRewardPercentageTest

의존 import: `./DepositRedemptionVaultTest.sol`

- L14: `function test_givenContractIsDisabled_reverts() public`
- L26: `function test_givenCallerIsNotAdminOrManager_reverts( address caller_ ) public givenLocallyActive`
- L42: `function test_whenPercentageIsGreaterThan100e2_reverts( uint16 percent_ ) public givenLocallyActive`
- L58: `function test_success(bool isAdmin_, uint16 percent_) public givenLocallyActive`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/setMaxBorrowPercentage.t.sol

구분: test / 정의: DepositRedemptionVaultSetMaxBorrowPercentageTest

의존 import: `./DepositRedemptionVaultTest.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `src/interfaces/IERC20.sol`

- L17: `function test_givenContractIsDisabled_reverts() public`
- L29: `function test_givenCallerIsNotAdminOrManager_reverts( address caller_ ) public givenLocallyActive`
- L45: `function test_whenRateIsGreaterThan100e2_reverts(uint16 rate_) public givenLocallyActive`
- L59: `function test_whenAssetIsZeroAddress_reverts(uint16 rate_) public givenLocallyActive`
- L73: `function test_whenFacilityIsZeroAddress_reverts(uint16 rate_) public givenLocallyActive`
- L88: `function test_givenAssetIsNotSupported(bool isAdmin_, uint16 rate_) public givenLocallyActive`
- L114: `function test_givenFacilityIsNotAuthorized( bool isAdmin_, uint16 rate_ ) public givenLocallyActive`
- L142: `function test_givenAssetIsSupported(bool isAdmin_, uint16 rate_) public givenLocallyActive`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/startRedemption.t.sol

구분: test / 정의: DepositRedemptionVaultStartRedemptionTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/modules/DEPOS/IDepositPositionManager.sol`, `src/interfaces/IERC20.sol`

- L19: `function _assertCommitment( address user_, uint16 redemptionId_, IERC20 depositToken_, uint8 depositPeriod_, uint256 receiptTokenBalanceBefore_, uint256 amount_, uint256 previousUserCommitmentAmount_, uint256 previousOtherUserCommitmentAmount_, address facility_ ) internal view`
- L77: `function _assertOneUserRedemption( address user_, address redemptionOneAsset_, uint256 redemptionOneAmount_ ) internal view`
- L94: `function _assertTwoUserRedemptions( address user_, address redemptionOneAsset_, uint256 redemptionOneAmount_, address redemptionTwoAsset_, uint256 redemptionTwoAmount_ ) internal view`
- L120: `function test_contractDisabled_reverts() public`
- L137: `function test_depositTokenNotConfigured_reverts() public givenLocallyActive`
- L154: `function test_facilityNotRegistered_reverts() public givenLocallyActive`
- L171: `function test_deauthorizedFacility_reverts() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT ) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT) givenFacilityIsDeauthorized(cdFacilityAddress)`
- L199: `function test_amountIsZero_reverts() public givenLocallyActive`
- L211: `function test_spendingIsNotApproved_reverts() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT )`
- L241: `function test_insufficientReceiptTokenBalance_reverts() public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT ) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L277: `function test_insufficientAvailableDeposits_reverts( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasYieldDepositPosition(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(depositManager), COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L315: `function test_existingCommitment_sameReceiptToken() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT ) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L377: `function test_existingCommitment_differentReceiptToken() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenAddressHasConvertibleDepositToken( recipient, iReserveTokenTwo, PERIOD_MONTHS, COMMITMENT_AMOUNT ) givenReceiptTokenTwoSpendingIsApproved( recipient, address(redemptionVault), COMMITMENT_AMOUNT )`
- L443: `function test_existingCommitment_differentUser() public givenLocallyActive givenCommitted(recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT) givenAddressHasConvertibleDepositToken( recipientTwo, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT ) givenReceiptTokenSpendingIsApproved( recipientTwo, address(redemptionVault), COMMITMENT_AMOUNT )`
- L508: `function test_success( uint256 amount_ ) public givenLocallyActive givenAddressHasConvertibleDepositToken( recipient, iReserveToken, PERIOD_MONTHS, COMMITMENT_AMOUNT ) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L573: `function _assertCommitmentWithPositionExpiry( address user_, uint16 redemptionId_, IERC20 depositToken_, uint8 depositPeriod_, uint256 receiptTokenBalanceBefore_, uint256 amount_, uint256 previousUserCommitmentAmount_, uint256 previousOtherUserCommitmentAmount_, address facility_, uint48 expectedExpiry_ ) internal view`
- L636: `function test_positionBased_invalidPositionId_reverts() public givenLocallyActive`
- L648: `function test_positionBased_notOwner_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L670: `function test_positionBased_amountIsZero_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L692: `function test_positionBased_amountGreaterThanRemainingDeposit_reverts() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L720: `function test_positionBased_expiredPosition_succeeds() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L776: `function test_positionBased_succeeds( uint256 amount_ ) public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, COMMITMENT_AMOUNT) givenReceiptTokenSpendingIsApproved(recipient, address(redemptionVault), COMMITMENT_AMOUNT)`
- L850: `function test_positionBased_split() public givenLocallyActive givenRecipientHasReserveToken givenReserveTokenSpendingIsApprovedByRecipient givenAddressHasPositionNoWrap(recipient, RESERVE_TOKEN_AMOUNT) givenReceiptTokenSpendingIsApproved( recipient, address(redemptionVault), RESERVE_TOKEN_AMOUNT )`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/DepositRedemptionVault/supportsInterface.t.sol

구분: test / 정의: DepositRedemptionVaultSupportsInterfaceTest

의존 import: `./DepositRedemptionVaultTest.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/test/lib/ERC165.sol`

- L14: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Distributor.t.sol

구분: test / 정의: DistributorTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `policies/Distributor/Distributor.sol`, `policies/interfaces/IDistributor.sol`, `src/Kernel.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `../mocks/OlympusMocks.sol`, `../mocks/MockUniV2Pair.sol`, `../modules/MINTR.t.sol`

- L50: `function setUp() public`
- L130: `function test_defaultState() public`
- L139: `function test_configureDependencies() public`
- L153: `function test_requestPermissions() public`
- L174: `function testCorrectness_distributeOnlyStaking() public`
- L180: `function testCorrectness_distributeNotUnlocked() public`
- L191: `function test_retrieveBountyOnlyStaking() public`
- L196: `function test_retrieveBountyIsZero() public`
- L210: `function testCorrectness_nextRewardFor() public`
- L224: `function testCorrectness_setBountyRequiresRole(address user_) public`
- L237: `function testCorrectness_setBounty(uint256 newBounty_) public`
- L245: `function testCorrectness_setPoolsRequiresRole(address user_) public`
- L262: `function testCorrectness_setPools() public`
- L275: `function testCorrectness_removePoolRequiresRole(address user_) public`
- L295: `function testCorrectness_removePoolFailsOnSanityCheck() public`
- L309: `function testCorrectness_removesPool() public`
- L335: `function testCorrectness_addPoolRequiresRole(address user_) public`
- L348: `function testCorrectness_addPoolEmptySlot() public`
- L361: `function testCorrectness_addPoolOccupiedSlot() public`
- L379: `function testCorrectness_setRewardRateRequiresRole(address user_) public`
- L392: `function testCorrectness_setsRewardRate(uint256 amount_) public`
- L400: `function test_triggerRebaseStory1() public`
- L416: `function test_triggerRebaseStory2() public`
- L431: `function test_triggerRebaseStory3() public`
- L447: `function test_triggerRebaseStory4() public`
- L471: `function test_triggerRebaseStory5() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Emergency.t.sol

구분: test / 정의: EmergencyTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/larping.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `libraries/FullMath.sol`, `src/Kernel.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `src/external/OlympusERC20.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `policies/Emergency.sol`

- L51: `function setUp() public`
- L135: `function test_configureDependencies() public`
- L149: `function test_requestPermissions() public`
- L181: `function testCorrectness_ShutdownMINTR() public`
- L225: `function testCorrectness_ShutdownTRSRY() public`
- L270: `function testCorrectness_Shutdown() public`
- L348: `function testCorrectness_OnlyPermissionedAddressCanShutdown() public`
- L375: `function testCorrectness_OnlyPermissionedAddressCanShutdownMinting() public`
- L399: `function testCorrectness_OnlyPermissionedAddressCanShutdownWithdrawals() public`
- L423: `function testCorrectness_RestartMINTR() public`
- L480: `function testCorrectness_RestartTRSRY() public`
- L529: `function testCorrectness_Restart() public`
- L621: `function testCorrectness_OnlyPermissionedAddressCanRestart() public`
- L652: `function testCorrectness_OnlyPermissionedAddressCanRestartMinting() public`
- L680: `function testCorrectness_OnlyPermissionedAddressCanRestartWithdrawals() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/EmissionManager.t.sol

구분: test / 정의: EmissionManagerTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/bonds/BondFixedTermSDA.sol`, `src/test/lib/bonds/BondAggregator.sol`, `src/test/lib/bonds/BondFixedTermTeller.sol`, `@solmate-6.2.0/auth/authorities/RolesAuthority.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockPrice.sol`, `src/test/mocks/MockOhm.sol`, `src/test/mocks/MockGohm.sol`, `src/test/mocks/MockClearinghouse.sol`, `src/test/mocks/MockConvertibleDepositAuctioneer.sol`, `libraries/FullMath.sol`, `src/Kernel.sol`, `modules/RANGE/OlympusRange.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/CHREG/OlympusClearinghouseRegistry.sol`, `policies/RolesAdmin.sol`, `policies/EmissionManager.sol`, `policies/utils/PolicyAdmin.sol`, `policies/interfaces/IEmissionManager.sol`, `interfaces/IPeriodicTask.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/interfaces/IERC20.sol`, `src/test/lib/ERC165.sol`

- L258: `function setUp() public`
- L503: `function triggerFullCycle() internal`
- L538: `function _expectRevertNotAuthorized() internal`
- L543: `function _expectRevertRoleRequired(string memory role_) internal`
- L554: `function test_execute_whenNotLocallyActive_NothingHappens() public`
- L599: `function test_execute_withoutHeartRole_reverts() public`
- L608: `function test_execute_incrementsBeatCounterModulo3() public`
- L634: `function test_execute_whenNextBeatNotZero_incrementsCounter() public`
- L670: `function test_execute_whenNextBeatIsZero_whenPremiumBelowMinimum_whenNoAdjustment() public givenNextBeatIsZero givenPremiumBelowMinimum`
- L728: `function test_execute_whenNextBeatIsZero_whenPremiumBelowMinimum_whenNoAdjustment_surplus() public givenNextBeatIsZero givenPremiumBelowMinimum givenCDAuctioneerHasSurplus`
- L784: `function test_execute_whenNextBeatIsZero_whenPremiumBelowMinimum_whenNoAdjustment_noSurplus() public givenNextBeatIsZero givenPremiumBelowMinimum givenCDAuctioneerHasZero`
- L840: `function test_execute_givenDifferentReserveDecimals() public givenPremiumBelowMinimum`
- L935: `function test_execute_whenNextBeatIsZero_whenPremiumEqualMinimum_whenNoAdjustment() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasDeficit`
- L1050: `function test_execute_whenNextBeatIsZero_whenPremiumEqualMinimum_whenNoAdjustment_surplus() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasSurplus`
- L1108: `function test_execute_whenNextBeatIsZero_whenPremiumEqualMinimum_whenNoAdjustment_noSurplus() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasZero`
- L1166: `function test_execute_whenNextBeatIsZero_givenPremiumAboveMinimum_whenNoAdjustment() public givenNextBeatIsZero givenPremiumAboveMinimum givenCDAuctioneerHasDeficit`
- L1281: `function test_execute_whenNextBeatIsZero_givenPremiumAboveMinimum_whenNoAdjustment_bondMarketsDisabled() public givenNextBeatIsZero givenPremiumAboveMinimum givenCDAuctioneerHasDeficit`
- L1337: `function test_execute_whenNextBeatIsZero_givenPremiumAboveMinimum_whenNoAdjustment_surplus() public givenNextBeatIsZero givenPremiumAboveMinimum givenCDAuctioneerHasSurplus`
- L1395: `function test_execute_whenNextBeatIsZero_givenPremiumAboveMinimum_whenNoAdjustment_noSurplus() public givenNextBeatIsZero givenPremiumAboveMinimum givenCDAuctioneerHasZero`
- L1453: `function test_execute_whenNextBeatIsZero_whenPositiveRateAdjustment() public givenNextBeatIsZero givenPositiveRateAdjustment givenCDAuctioneerHasDeficit`
- L1570: `function test_execute_whenNextBeatIsZero_whenPositiveRateAdjustment_surplus() public givenNextBeatIsZero givenPositiveRateAdjustment givenCDAuctioneerHasSurplus`
- L1701: `function test_execute_whenNextBeatIsZero_whenPositiveRateAdjustment_noSurplus() public givenNextBeatIsZero givenPositiveRateAdjustment givenCDAuctioneerHasZero`
- L1832: `function test_execute_whenNextBeatIsZero_whenNegativeRateAdjustment() public givenNextBeatIsZero givenNegativeRateAdjustment givenCDAuctioneerHasDeficit`
- L1949: `function test_execute_whenNextBeatIsZero_whenNegativeRateAdjustment_surplus() public givenNextBeatIsZero givenNegativeRateAdjustment givenCDAuctioneerHasSurplus`
- L2080: `function test_execute_whenNextBeatIsZero_whenNegativeRateAdjustment_noSurplus() public givenNextBeatIsZero givenNegativeRateAdjustment givenCDAuctioneerHasZero`
- L2213: `function test_callback_whenSenderNotTeller_reverts() public`
- L2221: `function test_callback_whenIdNotActiveMarket_reverts(uint256 id_) public`
- L2234: `function test_callback_whenActiveMarketIdNotZero_whenIdNotActiveMarket_reverts( uint256 id_ ) public givenCDAuctioneerHasDeficit`
- L2253: `function test_callback_whenReserveBalanceLessThanInput_reverts( uint128 balance_, uint128 input_ ) public`
- L2276: `function test_callback_success(uint128 input_, uint128 output_) public`
- L2331: `function test_execute_whenCalculatedTickSizeBelowMinimum_setsTargetToZero() public givenNextBeatIsZero givenPremiumAboveMinimum`
- L2367: `function test_executeCallback_success() public givenNextBeatIsZero givenCDAuctioneerHasDeficit`
- L2437: `function test_createPendingBondMarket_whenCallerNotAuthorized_reverts(address caller_) public`
- L2448: `function test_createPendingBondMarket_whenContractIsDisabled_reverts() public givenShutdown`
- L2459: `function test_shutdown_whenCallerNotEmergencyShutdownRole_reverts(address rando_) public`
- L2469: `function test_shutdown_success() public`
- L2494: `function test_shutdown_whenMarketIsActive_closesMarket() public givenPremiumEqualToMinimum givenCDAuctioneerHasDeficit givenThereIsPreviousSale`
- L2533: `function test_restart_whenCallerNotEmergencyRestartRole_reverts(address rando_) public`
- L2555: `function test_restart_whenRestartTimeElapsed_reverts(uint48 elapsed_) public givenShutdown`
- L2574: `function test_restart_whenRestartTimeFrameNotElapsed_success( uint48 elapsed_ ) public givenShutdown`
- L2598: `function test_enable_whenCallerNotEmissionsAdmin_reverts(address rando_) public`
- L2620: `function test_enable_whenAlreadyActive_reverts() public`
- L2640: `function test_enable_whenRestartTimeframeNotElapsed_reverts( uint48 elapsed_ ) public givenShutdown`
- L2677: `function test_enable_whenParamsLengthInvalid_reverts() public givenShutdown givenRestartTimeframeElapsed`
- L2690: `function test_enable_whenBaseEmissionRateZero_reverts() public givenShutdown givenRestartTimeframeElapsed`
- L2716: `function test_enable_whenMinimumPremiumZero_reverts() public givenShutdown givenRestartTimeframeElapsed`
- L2742: `function test_enable_whenBackingZero_reverts() public givenShutdown givenRestartTimeframeElapsed`
- L2768: `function test_enable_whenRestartTimeframeZero_reverts() public givenShutdown givenRestartTimeframeElapsed`
- L2794: `function test_enable_whenMinPriceScalarBelowOneHundredPercent_reverts( uint256 minPriceScalar_ ) public givenShutdown givenRestartTimeframeElapsed`
- L2821: `function test_enable_whenBondMarketCapacityScalarAboveMax_reverts( uint256 bondMarketCapacityScalar_ ) public givenShutdown givenRestartTimeframeElapsed`
- L2848: `function test_enable_success() public givenShutdown givenRestartTimeframeElapsed`
- L2900: `function test_enable_setsMinPriceScalar( uint256 minPriceScalar_ ) public givenShutdown givenRestartTimeframeElapsed`
- L2936: `function test_enable_setsTickSizeAndEmitsEvent() public givenShutdown givenRestartTimeframeElapsed`
- L2971: `function test_enable_withZeroMinTickSize_reverts() public givenShutdown givenRestartTimeframeElapsed`
- L3001: `function test_changeBaseRate_whenCallerNotAuthorized_reverts(address rando_) public`
- L3011: `function test_changeBaseRate_whenNegativeAdjustmentUnderflows_reverts() public`
- L3025: `function test_changeBaseRate_whenPositiveAdjustmentOverflows_reverts() public`
- L3039: `function test_changeBaseRate_positive_success(uint8 callerIndex_) public`
- L3064: `function test_changeBaseRate_negative_success(uint8 callerIndex_) public`
- L3091: `function test_setMinimumPremium_whenCallerNotAuthorized_reverts(address rando_) public`
- L3101: `function test_setMinimumPremium_whenMinimumPremiumZero_reverts() public`
- L3109: `function test_setMinimumPremium_success(uint8 callerIndex_) public`
- L3133: `function test_setBacking_whenCallerNotEmissionsAdmin_reverts(address rando_) public`
- L3143: `function test_setBacking_whenNewBackingTenPercentLessThanCurrent_reverts( uint256 newBacking_ ) public`
- L3155: `function test_setBacking_success(uint256 newBacking_) public`
- L3168: `function test_setRestartTimeframe_whenCallerNotEmissionsAdmin_reverts(address rando_) public`
- L3178: `function test_setRestartTimeframe_whenRestartTimeframeIsZero_reverts() public`
- L3186: `function test_setRestartTimeframe_success(uint48 restartTimeframe_) public`
- L3203: `function test_setBondContracts_whenCallerNotEmissionsAdmin_reverts(address rando_) public`
- L3213: `function test_setBondContracts_whenBondAuctioneerZero_reverts() public`
- L3221: `function test_setBondContracts_whenBondTellerZero_reverts() public`
- L3229: `function test_setBondContracts_success() public`
- L3245: `function test_setCDAuctionContract_whenCallerNotEmissionsAdmin_reverts(address rando_) public`
- L3255: `function test_setCDAuctionContract_whenZero_reverts() public`
- L3263: `function test_setCDAuctionContract_differentAsset_reverts() public`
- L3278: `function test_setCDAuctionContract_success() public`
- L3293: `function test_setTickSize_whenCallerisNotAuthorized_reverts(address rando_) public`
- L3303: `function test_setTickSize_success(uint8 callerIndex_) public`
- L3322: `function test_setTickSize_zeroValue_reverts() public`
- L3339: `function test_execute_whenDeficit_whenScalarIsZero_doesNotCreateBondMarket() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasDeficit givenBondMarketCapacityScalar(0)`
- L3372: `function test_execute_whenDeficit_whenScalarIsOneHundredPercent_givenAuctioneerIsDisabled() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasDeficit givenBondMarketCapacityScalar(1e18)`
- L3407: `function test_execute_whenDeficit_whenScalarIsOneHundredPercent_createsFullBondMarket() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasDeficit givenBondMarketCapacityScalar(1e18)`
- L3440: `function test_execute_whenDeficit_whenScalarIsTwoHundredPercent_createsDoubledBondMarket() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasDeficit givenBondMarketCapacityScalar(2e18)`
- L3475: `function test_execute_whenDeficit_whenScalarRoundsToZero_doesNotCreateBondMarket_givenExistingPendingCapacity() public givenNextBeatIsZero givenPremiumEqualToMinimum givenCDAuctioneerHasDeficit`
- L3544: `function test_execute_whenDeficit_whenScalarRoundsToZero_doesNotCreateBondMarket() public givenNextBeatIsZero givenPremiumEqualToMinimum givenBondMarketCapacityScalar(1e9 - 1)`
- L3577: `function test_execute_passesCorrectTickSizeToAuctioneer() public givenNextBeatIsZero givenPremiumAboveMinimum`
- L3610: `function test_getSupply_success() public`
- L3632: `function test_getReserves_success() public`
- L3684: `function test_getNextSale_whenPremiumBelowMinimum() public givenPremiumBelowMinimum`
- L3696: `function test_getNextSale_whenPremiumEqualToMinimum() public givenPremiumEqualToMinimum`
- L3710: `function test_getNextSale_whenPremiumAboveMinimum() public givenPremiumAboveMinimum`
- L3730: `function test_getPremium_whenPriceBelowBacking() public`
- L3741: `function test_getPremium_whenPriceEqualsBacking() public`
- L3752: `function test_getPremium_whenPriceAboveBacking() public`
- L3783: `function test_getSizeFor_zero() public view`
- L3787: `function test_getSizeFor(uint256 target_) public view`
- L3796: `function test_getSizeFor_whenTargetEqualsTickSize_returnsTickSize() public view`
- L3806: `function test_getSizeFor_whenTargetBelowTickSize_returnsZero() public view`
- L3817: `function test_getSizeFor_whenTargetAboveTickSize_returnsTickSize() public view`
- L3828: `function test_execute_whenCalculatedTickSizeIsZero_setsTargetToZero() public givenNextBeatIsZero givenPremiumAboveMinimum`
- L3855: `function test_disable_disablesAuction() public`
- L3877: `function test_supportsInterface() public view`
- L3908: `function test_setMinPriceScalar_whenCallerNotAuthorized_reverts(address caller_) public`
- L3922: `function test_setMinPriceScalar_whenNewMinPriceScalarBelowOneHundredPercent_reverts( uint256 newMinPriceScalar_ ) public`
- L3939: `function test_setMinPriceScalar_success(uint8 callerIndex_, uint256 newMinPriceScalar_) public`
- L3966: `function test_setBondMarketCapacityScalar_whenCallerIsNotAuthorized_reverts( address caller_ ) public`
- L3982: `function test_setBondMarketCapacityScalar_whenNewScalarAboveMax_reverts( uint256 newScalar_ ) public`
- L4002: `function test_setBondMarketCapacityScalar_success( uint8 callerIndex_, uint256 newScalar_ ) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Heart.t.sol

구분: test / 정의: HeartTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockPrice.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `policies/Distributor/ZeroDistributor.sol`, `src/test/mocks/MockStakingForZD.sol`, `src/test/mocks/MockYieldRepo.sol`, `src/test/mocks/MockReserveMigrator.sol`, `src/test/mocks/MockEmissionManager.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockOperator.sol`, `libraries/FullMath.sol`, `src/Kernel.sol`, `policies/Heart.sol`, `policies/interfaces/IOperator.sol`, `policies/interfaces/IDistributor.sol`, `policies/interfaces/IYieldRepo.sol`, `policies/interfaces/IReserveMigrator.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`

- L80: `function setUp() public`
- L189: `function test_configureDependencies() public`
- L203: `function testRevert_configureDependencies_invalidFrequency() public`
- L225: `function test_requestPermissions() public view`
- L254: `function testCorrectness_beat() public`
- L284: `function testCorrectness_cannotBeatIfInactive() public`
- L295: `function testCorrectness_cannotBeatIfTooEarly() public`
- L302: `function testCorrectness_cannotBeatRepeatedlyIfSkipped() public`
- L321: `function test_beatFailsIfPrice_reverts() public`
- L336: `function test_beatFailsIfOperate_reverts() public`
- L358: `function testFuzz_rewardAuction(uint48 wait_) public`
- L397: `function testCorrectness_viewFrequency() public view`
- L405: `function testFuzz_currentReward(uint48 wait_) public`
- L433: `function testCorrectness_resetBeat() public`
- L450: `function testCorrectness_activate_deactivate() public`
- L473: `function testCorrectness_setRewardAuctionParams() public`
- L512: `function testCorrectness_enable(address caller_) public`
- L534: `function testCorrectness_disable(address caller_) public`
- L557: `function testCorrectness_resetBeat(address caller_) public`
- L576: `function testCorrectness_setRewardAuctionParams(address caller_) public`
- L598: `function testCorrectness_setDistributor() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/LegacyBurner.t.sol

구분: test / 정의: LegacyBurnerTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `forge-std/console2.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/external/OlympusERC20.sol`, `src/test/mocks/MockLegacyAuthority.sol`, `src/Kernel.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/BondManager.sol`, `policies/LegacyBurner.sol`, `src/test/mocks/MockLegacyInverseBondDepo.sol`

- L47: `function setUp() public`
- L134: `function _setUpForBurning() internal`
- L152: `function test_burnRevertsIfBondManagerHasNotGivenApproval() public`
- L157: `function test_burnRevertsIfReplacementAuthorityNotSet() public`
- L166: `function test_burnRevertsIfAlreadyCalled() public`
- L175: `function test_burnCanBeCalledByAnyone(address caller_) public`
- L183: `function test_burnBurnsOhmFromManagerAndDepo() public`
- L201: `function test_burnMintsRewardsToCaller() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/LoanConsolidatorFork.t.sol

구분: test / 정의: LoanConsolidatorForkTest

의존 import: `forge-std/Test.sol`, `src/test/mocks/MockFlashloanLender.sol`, `solmate/tokens/ERC20.sol`, `forge-std/interfaces/IERC4626.sol`, `src/interfaces/maker-dao/IERC3156FlashBorrower.sol`, `src/interfaces/maker-dao/IERC3156FlashLender.sol`, `src/external/cooler/CoolerFactory.sol`, `src/policies/Clearinghouse.sol`, `src/external/cooler/Cooler.sol`, `src/modules/RGSTY/OlympusContractRegistry.sol`, `src/policies/ContractRegistryAdmin.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/modules/CHREG/CHREG.v1.sol`, `src/modules/CHREG/OlympusClearinghouseRegistry.sol`, `src/Kernel.sol`, `clones/ClonesWithImmutableArgs.sol`, `src/policies/LoanConsolidator.sol`, `src/test/lib/ClearinghouseLowerLTC.sol`, `src/test/lib/ClearinghouseHigherLTC.sol`

- L79: `function setUp() public`
- L233: `function _assignEmergencyRole() internal`
- L244: `function _setLenderFee(uint256 borrowAmount_, uint256 fee_) internal`
- L256: `function _grantCallerApprovals( address caller_, address clearinghouseTo_, address coolerFrom_, address coolerTo_, uint256[] memory ids_ ) internal`
- L295: `function _grantCallerApprovals(uint256[] memory ids_) internal`
- L305: `function _grantCallerApprovals( uint256 gOhmAmount_, uint256 daiAmount_, uint256 usdsAmount_ ) internal`
- L317: `function _consolidate( address caller_, address clearinghouseFrom_, address clearinghouseTo_, address coolerFrom_, address coolerTo_, uint256[] memory ids_ ) internal`
- L329: `function _consolidate(uint256[] memory ids_) internal`
- L340: `function _consolidateWithNewOwner( address caller_, address clearinghouseFrom_, address clearinghouseTo_, address coolerFrom_, address coolerTo_, uint256[] memory ids_ ) internal`
- L358: `function _getInterestDue( address cooler_, uint256[] memory ids_ ) internal view returns (uint256)`
- L372: `function _getInterestDue(uint256[] memory ids_) internal view returns (uint256)`
- L414: `function _createCooler( CoolerFactory coolerFactory_, address wallet_, ERC20 token_ ) internal returns (address)`
- L446: `function _createLoans(Clearinghouse clearinghouse_, Cooler cooler_, address wallet_) internal`
- L463: `function _createCoolerAndLoans( Clearinghouse clearinghouse_, CoolerFactory coolerFactory_, address wallet_, ERC20 token_ ) internal`
- L477: `function _cloneCooler( address owner_, address collateral_, address debt_, address factory_ ) internal returns (Cooler)`
- L492: `function _createClearinghouseWithLowerLTC() internal returns (Clearinghouse)`
- L514: `function _createClearinghouseWithHigherLTC() internal returns (Clearinghouse)`
- L538: `function _assertCoolerLoans(uint256 collateral_) internal`
- L552: `function _assertCoolerLoansCrossClearinghouse( address coolerFrom_, address coolerTo_, uint256 collateral_ ) internal`
- L574: `function _assertTokenBalances( uint256 walletABalance, uint256 lenderBalance, uint256 collectorBalance, uint256 collateralBalance ) internal`
- L611: `function _assertTokenBalances( address reserveTo_, address coolerFrom_, address coolerTo_, uint256 walletABalance, uint256 lenderBalance, uint256 collectorBalance, uint256 collateralBalance ) internal`
- L676: `function _assertApprovals() internal`
- L680: `function _assertApprovals(address coolerFrom_, address coolerTo_) internal`
- L835: `function test_consolidate_policyNotActive_reverts() public`
- L844: `function test_consolidate_defaultDeactivated_reverts() public givenPolicyActive`
- L853: `function test_consolidate_deactivated_reverts() public givenPolicyActive givenActivated givenDeactivated`
- L867: `function test_consolidate_thirdPartyClearinghouseFrom_reverts() public givenPolicyActive givenActivated`
- L900: `function test_consolidate_thirdPartyClearinghouseTo_reverts() public givenPolicyActive givenActivated`
- L933: `function test_consolidate_thirdPartyCoolerFrom_reverts() public givenPolicyActive givenActivated`
- L962: `function test_consolidate_thirdPartyCoolerTo_reverts() public givenPolicyActive givenActivated`
- L987: `function test_consolidate_clearinghouseFromNotActive() public givenPolicyActive givenActivated`
- L1025: `function test_consolidate_clearinghouseFromPolicyNotActive() public givenPolicyActive givenActivated`
- L1067: `function test_consolidate_clearinghouseFromNotActive_clearinghouseFromPolicyNotActive_reverts() public givenPolicyActive givenActivated`
- L1120: `function test_consolidate_sameCooler_noLoans_reverts() public givenPolicyActive givenActivated`
- L1134: `function test_consolidate_sameCooler_oneLoan_reverts() public givenPolicyActive givenActivated`
- L1149: `function test_consolidate_differentCooler_noLoans_reverts() public givenPolicyActive givenActivated`
- L1193: `function test_consolidate_differentCooler_oneLoan() public givenPolicyActive givenActivated`
- L1248: `function test_consolidate_callerNotOwner_coolerFrom_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L1274: `function test_consolidate_callerNotOwner_coolerTo_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L1300: `function test_consolidate_insufficientGOhmApproval_reverts() public givenPolicyActive givenActivated`
- L1319: `function test_consolidate_insufficientDaiApproval_reverts() public givenPolicyActive givenActivated`
- L1341: `function test_consolidate_insufficientUsdsApproval_reverts() public givenPolicyActive givenActivated`
- L1373: `function test_consolidate_noProtocolFee() public givenPolicyActive givenActivated`
- L1391: `function test_consolidate_noProtocolFee_fuzz( uint256 loanOneCollateral_, uint256 loanTwoCollateral_ ) public givenPolicyActive givenActivated givenCoolerB(dai)`
- L1480: `function test_consolidate_lenderFee() public givenPolicyActive givenActivated givenAdminHasRole givenMockFlashloanLender givenMockFlashloanLenderFee(1000) givenMockFlashloanLenderHasBalance(20_000_000e18)`
- L1528: `function test_consolidate_protocolFee() public givenPolicyActive givenActivated givenAdminHasRole givenProtocolFee(1000)`
- L1562: `function test_consolidate_noProtocolFee_disabledClearinghouse_reverts() public givenPolicyActive givenActivated`
- L1590: `function test_consolidate_protocolFee_daiToUsds() public givenPolicyActive givenActivated givenAdminHasRole givenProtocolFee(1000)`
- L1643: `function test_consolidate_protocolFee_usdsToDai() public givenPolicyActive givenActivated givenAdminHasRole givenProtocolFee(1000)`
- L1731: `function test_consolidate_protocolFee_usdsToUsds() public givenPolicyActive givenActivated givenAdminHasRole givenProtocolFee(1000)`
- L1785: `function test_consolidate_clearinghouseFromLowerLTC() public givenPolicyActive givenActivated`
- L1835: `function test_consolidate_clearinghouseFromHigherLTC_insufficientCollateral_reverts() public givenPolicyActive givenActivated`
- L1870: `function test_consolidate_clearinghouseFromHigherLTC() public givenPolicyActive givenActivated`
- L1976: `function test_consolidateWithNewOwner_policyNotActive_reverts() public givenCoolerB(dai)`
- L1992: `function test_consolidateWithNewOwner_deactivated_reverts() public givenPolicyActive givenActivated givenDeactivated givenAdminHasRole givenCoolerB(dai)`
- L2015: `function test_consolidateWithNewOwner_thirdPartyClearinghouseFrom_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2049: `function test_consolidateWithNewOwner_thirdPartyClearinghouseTo_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2083: `function test_consolidateWithNewOwner_thirdPartyCoolerFrom_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2113: `function test_consolidateWithNewOwner_thirdPartyCoolerTo_reverts() public givenPolicyActive givenActivated`
- L2142: `function test_consolidateWithNewOwner_sameCooler_reverts() public givenPolicyActive givenActivated`
- L2172: `function test_consolidateWithNewOwner_sameOwner_reverts() public givenPolicyActive givenActivated`
- L2208: `function test_consolidateWithNewOwner_noLoans_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2250: `function test_consolidateWithNewOwner_oneLoan() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2303: `function test_consolidateWithNewOwner_callerNotOwner_coolerFrom_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2335: `function test_consolidateWithNewOwner_insufficientGOhmApproval_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2363: `function test_consolidateWithNewOwner_insufficientDaiApproval_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2394: `function test_consolidateWithNewOwner_insufficientUsdsApproval_reverts() public givenPolicyActive givenActivated givenCoolerB(usds)`
- L2425: `function test_consolidateWithNewOwner_noProtocolFee() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2469: `function test_consolidateWithNewOwner_lenderFee() public givenPolicyActive givenActivated givenCoolerB(dai) givenAdminHasRole givenMockFlashloanLender givenMockFlashloanLenderFee(100) givenMockFlashloanLenderHasBalance(20_000_000e18)`
- L2528: `function test_consolidateWithNewOwner_protocolFee() public givenPolicyActive givenActivated givenCoolerB(dai) givenAdminHasRole givenProtocolFee(1000)`
- L2578: `function test_consolidateWithNewOwner_disabledClearinghouse_reverts() public givenPolicyActive givenActivated givenCoolerB(dai)`
- L2613: `function test_consolidateWithNewOwner_protocolFee_daiToUsds() public givenPolicyActive givenActivated givenCoolerB(usds) givenAdminHasRole givenProtocolFee(1000)`
- L2669: `function test_consolidateWithNewOwner_protocolFee_usdsToDai() public givenPolicyActive givenActivated givenCoolerB(dai) givenAdminHasRole givenProtocolFee(1000)`
- L2730: `function test_consolidateWithNewOwner_protocolFee_usdsToUsds() public givenPolicyActive givenActivated givenCoolerB(usds) givenAdminHasRole givenProtocolFee(1000)`
- L2799: `function test_setFeePercentage_whenPolicyNotActive_reverts() public givenAdminHasRole`
- L2807: `function test_setFeePercentage_notAdmin_reverts() public givenAdminHasRole givenPolicyActive`
- L2815: `function test_setFeePercentage_aboveMax_reverts() public givenAdminHasRole givenPolicyActive`
- L2825: `function test_setFeePercentage( uint256 feePercentage_ ) public givenAdminHasRole givenPolicyActive`
- L2862: `function test_requiredApprovals_policyNotActive_reverts() public`
- L2871: `function test_requiredApprovals_noLoans() public givenPolicyActive`
- L2889: `function test_requiredApprovals_oneLoan() public givenPolicyActive`
- L2926: `function test_requiredApprovals_noProtocolFee() public givenPolicyActive`
- L2960: `function test_requiredApprovals_protocolFee() public givenPolicyActive givenAdminHasRole givenProtocolFee(1000)`
- L3000: `function test_requiredApprovals_lenderFee() public givenPolicyActive givenAdminHasRole givenMockFlashloanLender givenMockFlashloanLenderFee(1000) givenMockFlashloanLenderHasBalance(20_000_000e18)`
- L3041: `function test_requiredApprovals_protocolFee_daiToUsds() public givenPolicyActive givenAdminHasRole givenProtocolFee(1000)`
- L3081: `function test_requiredApprovals_protocolFee_usdsToDai() public givenPolicyActive givenAdminHasRole givenProtocolFee(1000)`
- L3125: `function test_requiredApprovals_protocolFee_usdsToUsds() public givenPolicyActive givenAdminHasRole givenProtocolFee(1000)`
- L3169: `function test_requiredApprovals_fuzz( uint256 loanOneCollateral_, uint256 loanTwoCollateral_ ) public givenPolicyActive givenCoolerB(dai)`
- L3217: `function test_requiredApprovals_clearinghouseFromLowerLTC() public givenPolicyActive`
- L3235: `function test_requiredApprovals_clearinghouseFromHigherLTC() public givenPolicyActive`
- L3261: `function test_collateralRequired_fuzz( uint256 loanOneCollateral_, uint256 loanTwoCollateral_ ) public givenPolicyActive givenCoolerB(dai)`
- L3333: `function test_collateralRequired_clearinghouseFromLowerLTC() public givenPolicyActive`
- L3360: `function test_collateralRequired_clearinghouseFromHigherLTC() public givenPolicyActive`
- L3403: `function test_fundsRequired_noProtocolFee() public givenPolicyActive`
- L3428: `function test_fundsRequired_lenderFee() public givenPolicyActive givenAdminHasRole givenMockFlashloanLender givenMockFlashloanLenderFee(10000) givenMockFlashloanLenderHasBalance(20_000_000e18)`
- L3460: `function test_fundsRequired_interestDue() public givenPolicyActive givenAdminHasRole givenProtocolFee(1000)`
- L3494: `function test_fundsRequired_toUsds() public givenPolicyActive givenAdminHasRole givenProtocolFee(1000)`
- L3525: `function test_fundsRequired_toDai() public givenPolicyActive givenAdminHasRole`
- L3557: `function test_constructor_zeroKernel_reverts() public`
- L3565: `function test_constructor_feePercentageAboveMax_reverts() public`
- L3575: `function test_constructor(uint256 feePercentage_) public`
- L3597: `function test_activate_policyNotActive_reverts() public givenAdminHasRole`
- L3605: `function test_activate_notAdminOrEmergency_reverts() public givenPolicyActive givenDeactivated givenAdminHasRole`
- L3621: `function test_activate_asAdmin_reverts() public givenPolicyActive givenDeactivated givenAdminHasRole`
- L3638: `function test_activate_asEmergency() public givenPolicyActive givenDeactivated givenAdminHasRole`
- L3650: `function test_activate_asEmergency_alreadyActive() public givenPolicyActive givenAdminHasRole`
- L3669: `function test_deactivate_policyNotActive_reverts() public givenAdminHasRole`
- L3677: `function test_deactivate_notAdminOrEmergency_reverts() public givenPolicyActive givenAdminHasRole`
- L3690: `function test_deactivate_asAdmin_reverts() public givenPolicyActive givenAdminHasRole`
- L3700: `function test_deactivate_asEmergency() public givenPolicyActive givenAdminHasRole`
- L3707: `function test_deactivate_asEmergency_alreadyDeactivated() public givenPolicyActive givenDeactivated givenAdminHasRole`
- L3721: `function _idsA() internal pure returns (uint256[] memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Minter.t.sol

구분: test / 정의: MinterTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockOhm.sol`, `src/Kernel.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `policies/Minter.sol`

- L34: `function setUp() public`
- L108: `function test_configureDependencies() public`
- L120: `function test_requestPermissions() public`
- L147: `function testFuzz_mint(uint256 amount_) public`
- L162: `function testRevert_mint_zeroAmount() public`
- L170: `function testRevert_mint_invalidCategory() public`
- L178: `function testRevert_burnFrom_accessControl() public`
- L198: `function testFuzz_addCategory(bytes32 category_) public`
- L220: `function testRevert_addCategory_categoryApproved() public`
- L228: `function test_removeCategory() public`
- L244: `function testRevert_removeCategory_categoryNotApproved() public`
- L256: `function test_getCategories() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Operator.t.sol

구분: test / 정의: OperatorTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/bonds/BondFixedTermSDA.sol`, `src/test/lib/bonds/BondAggregator.sol`, `src/test/lib/bonds/BondFixedTermTeller.sol`, `solmate/auth/authorities/RolesAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockPrice.sol`, `src/test/mocks/MockOhm.sol`, `interfaces/IBondSDA.sol`, `interfaces/IBondAggregator.sol`, `libraries/FullMath.sol`, `src/Kernel.sol`, `modules/RANGE/OlympusRange.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/Operator.sol`, `policies/BondCallback.sol`, `policies/RolesAdmin.sol`

- L71: `function setUp() public`
- L222: `function test_configureDependencies() public`
- L240: `function test_requestPermissions() public`
- L269: `function knockDownWall(bool high_) internal returns (uint256 amountIn, uint256 amountOut)`
- L306: `function testCorrectness_swapHighWall() public`
- L339: `function testCorrectness_swapLowWall() public`
- L375: `function testCorrectness_highWallBreaksAtThreshold() public`
- L403: `function testCorrectness_lowWallBreaksAtThreshold() public`
- L431: `function testCorrectness_cannotSwapHighWallWhenDown() public`
- L452: `function testCorrectness_cannotSwapLowWallWhenDown() public`
- L473: `function testCorrectness_cannotSwapHighWallWithStalePrice() public`
- L494: `function testCorrectness_cannotSwapLowWallWithStalePrice() public`
- L515: `function testCorrectness_swapRevertsOnSlippage() public`
- L555: `function testCorrectness_swapRevertsWithInvalidToken() public`
- L583: `function testCorrectness_highCushionDeployedInSpread() public`
- L616: `function testCorrectness_highCushionClosedBelowSpread() public`
- L652: `function testCorrectness_highCushionClosedAboveSpread() public`
- L688: `function testCorrectness_highCushionClosedWhenWallDown() public`
- L713: `function testCorrectness_highCushionNotDeployedWhenWallDown() public`
- L735: `function testCorrectness_lowCushionDeployedInSpread() public`
- L768: `function testCorrectness_lowCushionClosedBelowSpread() public`
- L804: `function testCorrectness_lowCushionClosedAboveSpread() public`
- L840: `function testCorrectness_lowCushionClosedWhenWallDown() public`
- L865: `function testCorrectness_lowCushionNotDeployedWhenWallDown() public`
- L887: `function test_marketClosesAsExpected1() public`
- L938: `function test_marketClosesAsExpected2() public`
- L972: `function testCorrectness_highCushionPurchasesReduceCapacity() public`
- L1014: `function testCorrectness_lowCushionPurchasesReduceCapacity() public`
- L1063: `function testCorrectness_lowWallRegenA() public`
- L1106: `function testCorrectness_lowWallRegenB() public`
- L1162: `function testCorrectness_lowWallRegenC() public`
- L1203: `function testCorrectness_lowWallRegenD() public`
- L1264: `function testCorrectness_lowWallRegenTime() public`
- L1307: `function testCorrectness_lowCushionClosedOnRegen() public`
- L1332: `function testCorrectness_highWallRegenA() public`
- L1375: `function testCorrectness_highWallRegenB() public`
- L1431: `function testCorrectness_highWallRegenC() public`
- L1472: `function testCorrectness_highWallRegenD() public`
- L1533: `function testCorrectness_highWallRegenTime() public`
- L1576: `function testCorrectness_highCushionClosedOnRegen() public`
- L1607: `function testCorrectness_onlyHeartCanOperate() public`
- L1626: `function testCorrectness_cannotOperatorIfNotInitialized() public`
- L1638: `function testCorrectness_nonPolicyCannotSetConfig() public`
- L1700: `function testCorrectness_nonGuardianCannotCall() public`
- L1732: `function testCorrectness_setSpreads() public`
- L1802: `function testCorrectness_setThresholdFactor() public`
- L1818: `function testCorrectness_cannotSetSpreadWithInvalidParams() public`
- L1860: `function testCorrectness_setCushionFactor_fuzz(uint32 cushionFactor_) public`
- L1878: `function testCorrectness_constructor_cushionFactor_fuzz(uint32 cushionFactor_) public`
- L1907: `function testCorrectness_constructor_cushionFactor_zero() public`
- L1931: `function testCorrectness_constructor_cushionFactor_aboveHundredPercent() public`
- L1955: `function testCorrectness_cannotSetCushionFactorWithInvalidParams() public`
- L1972: `function testCorrectness_setCushionParams() public`
- L1996: `function testCorrectness_cannotSetCushionParamsWithInvalidParams() public`
- L2023: `function testCorrectness_setReserveFactor_fuzz(uint32 reserveFactor_) public`
- L2041: `function testCorrectness_constructor_reserveFactor_fuzz(uint32 reserveFactor_) public`
- L2070: `function testCorrectness_constructor_reserveFactor_zero() public`
- L2094: `function testCorrectness_constructor_reserveFactor_aboveHundredPercent() public`
- L2118: `function testCorrectness_cannotSetReserveFactorWithInvalidParams() public`
- L2135: `function testCorrectness_setRegenParams() public`
- L2197: `function testCorrectness_setBondContracts() public`
- L2221: `function testCorrectness_initialize() public`
- L2255: `function testCorrectness_cannotInitializeTwice() public`
- L2267: `function testCorrectness_regenerate() public`
- L2357: `function testCorrectness_cannotPerformMarketOpsWhileInactive() public`
- L2405: `function testCorrectness_deactivateShutsdownCushions() public`
- L2468: `function testCorrectness_viewFullCapacity() public`
- L2490: `function testCorrectness_viewGetAmountOut() public`
- L2534: `function testCorrectness_updateRange() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/Parthenon.t.sol

구분: test / 정의: ParthenonTest

의존 import: `solmate/test/utils/mocks/MockERC20.sol`, `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/modules/INSTR/OlympusInstructions.sol`, `src/modules/VOTES/OlympusVotes.sol`, `src/policies/Parthenon.sol`, `src/Kernel.sol`

- L42: `function setUp() public`
- L122: `function test_configureDependencies() public`
- L134: `function test_requestPermissions() public`
- L151: `function testCorrectness_submitProposal() public`
- L194: `function testRevert_submitProposal_WarmupNotCompleted() public`
- L208: `function testCorrectness_activateProposal() public`
- L245: `function testRevert_activateProposal_UnableToActivate() public`
- L263: `function testRevert_activateProposal_ProposalAlreadyActivated() public`
- L272: `function testRevert_activateProposal_NotAuthorized() public`
- L281: `function testCorrectness_vote() public`
- L357: `function testRevert_vote_WarmupNotCompleted() public`
- L371: `function testCorrectness_executeProposal() public`
- L405: `function testRevert_executeProposal_ExecutorNotSubmitter() public`
- L420: `function testRevert_executeProposal_NotEnoughVotesToExecute() public`
- L449: `function testRevert_executeProposal_ProposalAlreadyExecuted() public`
- L468: `function testRevert_executeProposal_ExecutionTimelockStillActive() public`
- L482: `function testRevert_executeProposal_ExecutionWindowExpired() public`
- L497: `function testCorrectness_reclaimCollateral() public`
- L515: `function testRevert_reclaimCollateral_UnmetCollateralDuration() public`
- L526: `function testRevert_reclaimCollateral_CollateralAlreadyReturned() public`
- L540: `function testRevert_reclaimCollateral_NotAuthorized() public`
- L555: `function _submitProposal() internal returns (uint256 proposalId)`
- L574: `function _submitUnactivatedProposal() internal returns (uint256 proposalId)`
- L588: `function _submitAndExecuteProposal() internal returns (uint256 proposalId)`
- L613: `function _calculateCollateral() internal view returns (uint256 collateralAmt)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/PriceConfig.t.sol

구분: test / 정의: PriceConfigTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `forge-std/console2.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `libraries/FullMath.sol`, `src/test/mocks/MockPriceFeed.sol`, `policies/PriceConfig.sol`, `modules/PRICE/OlympusPrice.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `src/Kernel.sol`

- L42: `function setUp() public`
- L118: `function test_configureDependencies() public`
- L130: `function test_requestPermissions() public`
- L149: `function getObs(uint8 nonce) internal returns (uint256[] memory)`
- L195: `function testCorrectness_initialize(uint8 nonce) public`
- L216: `function testCorrectness_noObservationsBeforeInitialized() public`
- L225: `function testCorrectness_changeMovingAverageDuration(uint8 nonce) public`
- L249: `function testCorrectness_changeObservationFrequency(uint8 nonce) public`
- L288: `function testCorrectness_changeUpdateThresholds(uint8 nonce) public`
- L325: `function testCorrectness_changeMinimumTargetPrice(uint8 nonce, uint256 newValue) public`
- L339: `function testCorrectness_onlyAuthorizedCanCallAdminFunctions() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReceiptTokenManager/ReceiptTokenManagerTest.sol

구분: test / 정의: ReceiptTokenManagerTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/policies/deposits/ReceiptTokenManager.sol`, `src/interfaces/IERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@openzeppelin-5.3.0/token/ERC6909/draft-ERC6909.sol`

- L78: `function expectInsufficientBalance(address owner, uint256 balance, uint256 amount) internal`
- L91: `function expectInsufficientAllowance( address spender, uint256 allowance, uint256 amount ) internal`
- L108: `function expectInvalidReceiver(address receiver_) internal`
- L112: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReceiptTokenManager/burn.t.sol

구분: test / 정의: ReceiptTokenManagerBurnTest

의존 import: `./ReceiptTokenManagerTest.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC6909Wrappable.sol`, `@forge-std-1.9.6/StdError.sol`

- L17: `function test_burnFromNonExistentToken() public`
- L33: `function test_whenCallerIsNotTokenOwner_givenRecipientHasApprovedSpending_reverts() public createReceiptToken`
- L56: `function test_whenCallerIsNotTokenOwner_reverts() public createReceiptToken`
- L70: `function test_whenCallerIsTokenOwner_givenRecipientHasNotApprovedSpending_reverts() public createReceiptToken mintToRecipient`
- L83: `function test_whenCallerIsTokenOwner_givenRecipientHasApprovedSpending() public createReceiptToken mintToRecipient allowOwnerToSpend`
- L101: `function test_givenTokenOwnerHasNotApprovedSpending() public createReceiptToken`
- L119: `function test_burnZeroAmount_reverts() public createReceiptToken mintToRecipient`
- L129: `function test_burnFullBalance() public createReceiptToken mintToRecipient allowOwnerToSpend`
- L142: `function test_burnPartialBalance() public createReceiptToken mintToRecipient allowOwnerToSpend`
- L155: `function test_burnMultipleTimes() public createReceiptToken mintToRecipient allowOwnerToSpend`
- L171: `function test_burnWithoutBalance_reverts() public createReceiptToken allowOwnerToSpendAll`
- L177: `function test_burnMoreThanBalance_reverts() public createReceiptToken mintToRecipient allowOwnerToSpendAll`
- L192: `function test_whenWrappedIsTrue_givenRecipientHasNotApprovedERC20Spending() public createReceiptToken mintToRecipientWrapped`
- L207: `function test_whenWrappedIsTrue_insufficientBalance_reverts() public createReceiptToken mintToRecipient allowOwnerToSpend`
- L222: `function test_whenWrappedIsTrue() public createReceiptToken mintToRecipientWrapped allowOwnerToSpend`
- L241: `function test_cannotBurnOtherOwnersToken() public createReceiptToken`
- L268: `function test_burnFromMultipleRecipients() public createReceiptToken`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReceiptTokenManager/createToken.t.sol

구분: test / 정의: ReceiptTokenManagerCreateTokenTest

의존 import: `./ReceiptTokenManagerTest.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `src/interfaces/IERC20.sol`, `src/libraries/String.sol`, `src/interfaces/IDepositReceiptToken.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`

- L29: `function test_createTokenSuccess() public`
- L148: `function test_createTokenAlreadyExists() public`
- L176: `function test_tokenIdIncludesOwner() public view`
- L199: `function test_multipleOwnersCanCreateTokens() public`
- L319: `function test_tokenHasCorrectName() public`
- L338: `function test_tokenHasCorrectName_depositPeriodOneMonth() public`
- L359: `function test_tokenHasCorrectSymbol() public`
- L384: `function test_tokenHasCorrectDecimals() public`
- L402: `function test_tokenOwnershipSetCorrectly() public`
- L422: `function test_tokenMetadataSetCorrectly() public`
- L452: `function test_createTokenZeroAsset_reverts() public`
- L470: `function test_createTokenZeroDepositPeriod_reverts() public`
- L483: `function test_createTokenZeroOperator_reverts() public`
- L501: `function test_createTokenEmptyOperatorName_succeeds() public`
- L527: `function test_createTokenZeroDecimals_succeeds() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReceiptTokenManager/mint.t.sol

구분: test / 정의: ReceiptTokenManagerMintTest

의존 import: `./ReceiptTokenManagerTest.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC6909Wrappable.sol`, `@forge-std-1.9.6/StdError.sol`

- L17: `function test_mintToNonExistentToken() public`
- L32: `function test_whenCallerIsTokenOwner() public createReceiptToken`
- L45: `function test_whenCallerIsNotTokenOwner_reverts() public createReceiptToken`
- L59: `function test_whenCallerIsTokenOwner_mintToSelf() public createReceiptToken`
- L72: `function test_mintToZeroAddress_reverts() public createReceiptToken`
- L80: `function test_mintZeroAmount_reverts() public createReceiptToken`
- L88: `function test_mintLargeAmount() public createReceiptToken`
- L102: `function test_mintMultipleTimes() public createReceiptToken`
- L118: `function test_mintToMultipleRecipients() public createReceiptToken`
- L142: `function test_mintWithWrapFalse() public createReceiptToken`
- L166: `function test_mintWithWrapTrue() public createReceiptToken`
- L193: `function test_mintWithWrapMixed() public createReceiptToken`
- L222: `function test_cannotMintOtherOwnersToken() public createReceiptToken`
- L246: `function test_mintOverflowProtection() public createReceiptToken`
- L259: `function test_mintMaxPlusOneOverflow() public createReceiptToken`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReceiptTokenManager/supportsInterface.t.sol

구분: test / 정의: ReceiptTokenManagerSupportsInterfaceTest

의존 import: `./ReceiptTokenManagerTest.sol`, `src/interfaces/IERC20.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `@openzeppelin-5.3.0/interfaces/draft-IERC6909.sol`, `src/policies/interfaces/deposits/IReceiptTokenManager.sol`, `src/interfaces/IERC6909Wrappable.sol`, `src/test/lib/ERC165.sol`

- L14: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReceiptTokenManager/transfer.t.sol

구분: test / 정의: ReceiptTokenManagerTransferTest

의존 import: `./ReceiptTokenManagerTest.sol`

- L14: `function setUp() public override`
- L26: `function test_transferSuccess() public createReceiptToken mintToRecipient`
- L55: `function test_transferToSelf() public createReceiptToken mintToRecipient`
- L72: `function test_transferZeroAmount() public createReceiptToken mintToRecipient`
- L93: `function test_transferInsufficientBalance_reverts() public createReceiptToken mintToRecipient`
- L104: `function test_transferToZeroAddress_reverts() public createReceiptToken mintToRecipient`
- L116: `function test_transferEntireBalance() public createReceiptToken mintToRecipient`
- L141: `function test_transferFromWithAllowance() public createReceiptToken mintToRecipient allowOwnerToSpend`
- L181: `function test_transferFromWithoutAllowance_reverts() public createReceiptToken mintToRecipient`
- L191: `function test_transferFromInsufficientAllowance_reverts() public createReceiptToken mintToRecipient`
- L211: `function test_transferFromUnlimitedAllowance() public createReceiptToken mintToRecipient allowOwnerToSpendAll`
- L239: `function test_transferFromSelfNoAllowance() public createReceiptToken mintToRecipient`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReserveMigrator.t.sol

구분: test / 정의: ReserveMigratorTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockDaiUsds.sol`, `src/Kernel.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/ReserveMigrator.sol`

- L48: `function setUp() public`
- L114: `function _issueFrom(address receiver_, uint256 amount_) internal`
- L130: `function _issueWrappedFrom(address receiver_, uint256 amount_) internal`
- L156: `function _validateStartBalances() internal`
- L167: `function _validateEndBalances() internal`
- L182: `function migrateAndValidate() public`
- L191: `function migrateAndValidateInactive() public`
- L272: `function test_migrate_whenCalledByNonHeartRole_itReverts(address caller_) public`
- L291: `function test_migrate_whenTreasuryZero_whenMigratorZero_itDoesNothing() public`
- L301: `function test_migrate_whenTreasuryZero_whenMigratorNonZeroReserves( uint256 amount_ ) public givenAmountValid(amount_) givenMigratorHasFrom(amount_)`
- L314: `function test_migrate_whenTreasuryZero_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenAmountValid(amount_) givenMigratorHasWrappedFrom(amount_)`
- L327: `function test_migrate_whenTreasuryZero_whenMigratorNonZeroBoth( uint256 amount_ ) public givenAmountValid(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L344: `function test_migrate_whenTreasuryNonZeroReserves_whenMigratorZero( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_)`
- L356: `function test_migrate_whenTreasuryNonZeroReserves_whenMigratorNonZeroReserves( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenMigratorHasFrom(amount_)`
- L369: `function test_migrate_whenTreasuryNonZeroReserves_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L387: `function test_migrate_whenTreasuryNonZeroReserves_whenMigratorNonZeroBoth( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L406: `function test_migrate_whenTreasuryNonZeroWrappedReserves_whenMigratorZero( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_)`
- L419: `function test_migrate_whenTreasuryNonZeroWrappedReserves_whenMigratorNonZeroReserves( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_)`
- L437: `function test_migrate_whenTreasuryNonZeroWrappedReserves_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L455: `function test_migrate_whenTreasuryNonZeroWrappedReserves_whenMigratorNonZeroBoth( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L474: `function test_migrate_whenTreasuryNonZeroBoth_whenMigratorZero( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_)`
- L492: `function test_migrate_whenTreasuryNonZeroBoth_whenMigratorNonZeroReserves( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_)`
- L511: `function test_migrate_whenTreasuryNonZeroBoth_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L530: `function test_migrate_whenTreasuryNonZeroBoth_whenMigratorNonZeroBoth( uint256 amount_ ) public givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L548: `function test_migrate_whenNotLocallyActive_whenTreasuryZero_whenMigratorZero() public givenInactive`
- L560: `function test_migrate_whenNotLocallyActive_whenTreasuryZero_whenMigratorNonZeroReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenMigratorHasFrom(amount_)`
- L571: `function test_migrate_whenNotLocallyActive_whenTreasuryZero_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenMigratorHasWrappedFrom(amount_)`
- L582: `function test_migrate_whenNotLocallyActive_whenTreasuryZero_whenMigratorNonZeroBoth( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L599: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroReserves_whenMigratorZero( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_)`
- L610: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroReserves_whenMigratorNonZeroReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenMigratorHasFrom(amount_)`
- L627: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroReserves_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L644: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroReserves_whenMigratorNonZeroBoth( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L662: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroWrappedReserves_whenMigratorZero( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_)`
- L673: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroWrappedReserves_whenMigratorNonZeroReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_)`
- L690: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroWrappedReserves_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L707: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroWrappedReserves_whenMigratorNonZeroBoth( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L725: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroBoth_whenMigratorZero( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_)`
- L742: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroBoth_whenMigratorNonZeroReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_)`
- L760: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroBoth_whenMigratorNonZeroWrappedReserves( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasWrappedFrom(amount_)`
- L778: `function test_migrate_whenNotLocallyActive_whenTreasuryNonZeroBoth_whenMigratorNonZeroBoth( uint256 amount_ ) public givenInactive givenAmountValid(amount_) givenTreasuryHasFrom(amount_) givenTreasuryHasWrappedFrom(amount_) givenMigratorHasFrom(amount_) givenMigratorHasWrappedFrom(amount_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/ReserveWrapper.t.sol

구분: test / 정의: ReserveWrapperTest

의존 import: `@forge-std-1.9.6/Test.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC4626.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/Kernel.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/RolesAdmin.sol`, `src/interfaces/IPeriodicTask.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/interfaces/IERC20.sol`, `src/test/lib/ERC165.sol`, `src/policies/interfaces/IReserveWrapper.sol`, `src/policies/ReserveWrapper.sol`

- L43: `function setUp() public`
- L110: `function test_constructor_whenReserveIsZeroAddress_reverts() public`
- L123: `function test_constructor_whenSReserveAssetIsNotTheSameAsTheReserve_reverts() public`
- L139: `function test_constructor() public view`
- L148: `function test_execute_givenCallerDoesNotHaveHeartRole_reverts(address caller_) public`
- L165: `function test_execute_givenContractIsDisabled() public givenAddressHasReserveTokens(address(TRSRY), 1e18)`
- L181: `function test_execute_givenReserveBalanceIsZero() public givenEnabled`
- L194: `function test_execute_givenPreviewDepositWouldResultInZeroShares( uint256 amount_ ) public givenEnabled`
- L216: `function test_execute_givenTRSRYIsDisabled() public givenEnabled`
- L238: `function test_execute(uint256 amount_) public givenEnabled`
- L262: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/RolesAdmin.t.sol

구분: test / 정의: RolesAdminTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/tokens/ERC20.sol`, `policies/RolesAdmin.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `src/Kernel.sol`

- L27: `function setUp() public`
- L48: `function test_configureDependencies() public`
- L58: `function test_requestPermissions() public view`
- L74: `function testCorrectness_OnlyAdmin() public`
- L86: `function testCorrectness_GrantRole() public`
- L94: `function testCorrectness_RevokeRole() public`
- L104: `function testCorrectness_ChangeAdmin() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/TreasuryCustodian.t.sol

구분: test / 정의: TreasuryCustodianTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/tokens/ERC20.sol`, `src/modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/ROLES/ROLES.v1.sol`, `policies/RolesAdmin.sol`, `src/policies/TreasuryCustodian.sol`, `src/Kernel.sol`

- L31: `function setUp() public`
- L58: `function test_configureDependencies() public`
- L70: `function test_requestPermissions() public`
- L90: `function test_UnauthorizedChangeDebt(uint256 amount_) public`
- L104: `function test_ChangeDebt(uint256 amount_) public`
- L116: `function test_GrantWithdrawerApproval(uint256 amount_) public`
- L122: `function test_GrantDebtorApproval(uint256 amount_) public`
- L128: `function test_RevokeOldPolicyApproval() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/V1MigratorFork.t.sol

구분: test / 정의: V1MigratorForkTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IgOHM.sol`, `src/policies/V1Migrator.sol`, `src/Kernel.sol`

- L42: `function setUp() public`
- L63: `function _deployV1Migrator() internal`
- L86: `function test_v1Migrator_migrationWorks(uint256 amount) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/V1MigratorTest.sol

구분: test / 정의: V1MigratorTest

의존 import: `forge-std/Test.sol`, `forge-std/StdInvariant.sol`, `src/test/lib/UserFactory.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IgOHM.sol`, `src/test/mocks/MockOhm.sol`, `src/test/mocks/MockGohm.sol`, `src/Kernel.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `src/policies/V1Migrator.sol`, `@openzeppelin-5.3.0/utils/cryptography/Hashes.sol`

- L59: `function setUp() public virtual`
- L153: `function _generateMerkleTree() internal`
- L179: `function _refreshMerkleTreeWithDifferentAllocations() internal`
- L188: `function _generateMerkleTreeWithAllocations( uint256 aliceAllowance_, uint256 bobAllowance_ ) internal`
- L217: `function _generateLeaves() internal view returns (bytes32[] memory leaves)`
- L224: `function _leaf(address account_, uint256 amount_) internal pure returns (bytes32)`
- L230: `function _sortBytes32Array(bytes32[] memory arr) internal pure`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/configureDependencies.t.sol

구분: test / 정의: V1MigratorConfigureDependenciesTest

의존 import: `./V1MigratorTest.sol`, `src/Kernel.sol`

- L12: `function test_configureDependencies() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/disable.t.sol

구분: test / 정의: V1MigratorDisableTest

의존 import: `./V1MigratorTest.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`

- L13: `function test_givenDisabled_reverts() public givenContractDisabled`
- L26: `function test_givenEnabled_givenCallerHasEmergencyRole() public`
- L38: `function test_givenEnabled_givenCallerHasAdminRole() public`
- L50: `function test_givenEnabled_givenCallerDoesNotHaveEmergencyOrAdminRole_reverts( address caller_ ) public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/enable.t.sol

구분: test / 정의: V1MigratorEnableTest

의존 import: `./V1MigratorTest.sol`

- L12: `function test_givenContractEnabled_reverts() public`
- L29: `function test_givenContractDisabled_givenCallerDoesNotHaveAdminRole_reverts( address caller_ ) public givenContractDisabled`
- L53: `function test_givenContractDisabled_givenCallerHasAdminRole() public givenContractDisabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/migrate.t.sol

구분: test / 정의: V1MigratorMigrateTest

의존 import: `./V1MigratorTest.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/interfaces/IV1Migrator.sol`

- L18: `function _expectedOHMv2(uint256 ohmV1Amount_) internal view returns (uint256 ohmV2Amount_)`
- L28: `function test_givenContractIsDisabled_reverts() public givenContractDisabled`
- L41: `function test_whenAmountIsZero_reverts() public`
- L54: `function test_givenInvalidMerkleProof_reverts() public`
- L69: `function test_givenNoApproval_reverts() public`
- L82: `function test_givenInsufficientBalance_reverts() public givenAliceApproved`
- L100: `function test_givenAmountExceedsAllocation_reverts() public givenAliceApproved`
- L120: `function test_givenPartialMigration_exceedsAllowance_reverts( uint256 amount_ ) public givenAlicePartiallyMigrated(500e9)`
- L144: `function test_givenMultiplePartialMigrations_succeeds() public givenAliceApproved`
- L232: `function test_givenPartialMigration_secondMigration( uint256 amount_ ) public givenAlicePartiallyMigrated(500e9)`
- L273: `function test_fullAmount_succeeds() public givenAliceApproved`
- L315: `function test_givenFullyMigrated( uint256 amount_ ) public givenAliceFullyMigrated givenAliceApproved`
- L347: `function test_givenCapReached_reverts() public givenCapReached givenBobApproved`
- L379: `function test_givenPartialMigration_exceedsRemainingApproval_reverts() public`
- L433: `function test_givenCallerNotProofOwner_reverts() public givenAliceApproved givenBobApproved`
- L448: `function test_givenBothMigrated_trackedIndependently() public givenAliceApproved givenBobApproved`
- L513: `function test_givenMultipleUsers_partialMigrationsTrackedIndependently() public givenAliceApproved givenBobApproved`
- L562: `function test_givenRootUpdated_whenProofIsOld_reverts() public givenAlicePartiallyMigrated(500e9)`
- L589: `function test_givenRootRefreshed_canMigrateAgain( uint256 amount_ ) public givenAlicePartiallyMigrated(500e9) givenAliceApproved`
- L625: `function test_fuzz_migrate_exceedsAllowance_reverts(uint256 amount) public givenAliceApproved`
- L641: `function test_fuzz(uint256 amount_) public givenAliceApproved`
- L666: `function test_previewMigrate_whenAmountIsZero_returnsZero() public`
- L670: `function test_previewMigrate_whenAmountIsNonZero_returnsConvertedAmount() public`
- L678: `function test_previewMigrate_matchesHelperFunction() public`
- L688: `function test_fuzz_previewMigrate_matchesMigrate(uint256 amount_) public`
- L702: `function test_previewMigrate_smallAmountsMayRoundToZero() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/requestPermissions.t.sol

구분: test / 정의: V1MigratorRequestPermissionsTest

의존 import: `./V1MigratorTest.sol`, `src/Kernel.sol`

- L13: `function test_requestPermissions() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/rescue.t.sol

구분: test / 정의: V1MigratorRescueTest

의존 import: `src/interfaces/IERC20.sol`, `src/policies/interfaces/IV1Migrator.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`, `src/test/mocks/MockOhm.sol`, `src/test/policies/V1Migrator/V1MigratorTest.sol`

- L17: `function setUp() public override`
- L28: `function test_rescue_givenEnabled_givenAdmin() public`
- L52: `function test_rescue_givenEnabled_givenLegacyMigrationAdmin() public`
- L76: `function test_rescue_givenEnabled_givenUnauthorized_reverts(address caller_) public`
- L94: `function test_rescue_givenEnabled_givenZeroToken_reverts() public`
- L104: `function test_rescue_givenEnabled_givenZeroBalance_reverts() public`
- L116: `function test_rescue_givenDisabled_givenAdmin() public`
- L145: `function test_rescue_givenEnabled_givenAdmin_rescuesOHMv1() public`
- L170: `function test_rescue_givenEnabled_givenAdmin_rescuesOHMv2() public`
- L194: `function test_rescue_givenEnabled_givenAdmin_emitsRescuedEvent() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/setMerkleRoot.t.sol

구분: test / 정의: V1MigratorSetMerkleRootTest

의존 import: `./V1MigratorTest.sol`, `src/policies/interfaces/utils/IPolicyAdmin.sol`, `src/policies/interfaces/IV1Migrator.sol`

- L17: `function test_givenDisabled_succeeds() public givenContractDisabled`
- L31: `function test_givenNonAuthorizedCaller_reverts(address caller_) public`
- L49: `function test_fuzz(bytes32 newRoot_) public`
- L64: `function test_succeeds(uint8 callerIndex_) public givenAlicePartiallyMigrated(500e9)`
- L95: `function test_givenSameMerkleRoot_reverts() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/setRemainingMintApproval.t.sol

구분: test / 정의: V1MigratorSetRemainingMintApprovalTest

의존 import: `./V1MigratorTest.sol`, `src/policies/interfaces/IV1Migrator.sol`

- L18: `function _expectedOHMv2(uint256 ohmV1Amount_) internal view returns (uint256 ohmV2Amount_)`
- L28: `function test_givenDisabled_succeeds() public givenContractDisabled`
- L44: `function test_givenCallerIsNotAdmin_reverts(address caller_) public`
- L65: `function test_givenAdmin_setsHigherApproval_increasesApproval() public`
- L88: `function test_givenAdmin_setsLowerApproval_decreasesApproval() public`
- L107: `function test_givenAdmin_fuzz(uint256 newCap_) public`
- L123: `function test_givenApprovalSetToZero_migrationsBlocked() public givenAliceApproved`
- L149: `function test_givenApprovalSetToX_amountXWorks_amountXPlusOneFails() public givenAliceApproved`
- L188: `function test_givenMultipleApprovalChanges_remainingMintApprovalReflectsMINTR() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/supportsInterface.t.sol

구분: test / 정의: V1MigratorSupportsInterfaceTest

의존 import: `./V1MigratorTest.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/interfaces/IVersioned.sol`, `src/policies/interfaces/IV1Migrator.sol`, `src/periphery/interfaces/IEnabler.sol`

- L19: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/V1Migrator/verifyClaim.t.sol

구분: test / 정의: V1MigratorVerifyClaimTest

의존 import: `./V1MigratorTest.sol`

- L12: `function test_whenInvalidProof() public view`
- L24: `function test_whenWrongAmount() public view`
- L35: `function test_givenDisabled_validClaim() public givenContractDisabled`
- L50: `function test_validClaim() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/VohmVault.t.sol

구분: test / 정의: VohmVaultTest

의존 import: `solmate/test/utils/mocks/MockERC20.sol`, `solmate/tokens/ERC20.sol`, `forge-std/Test.sol`, `forge-std/console2.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/Kernel.sol`, `src/policies/VohmVault.sol`, `src/modules/VOTES/OlympusVotes.sol`

- L37: `function setUp() public`
- L62: `function test_configureDependencies() public`
- L72: `function test_requestPermissions() public`
- L90: `function testCorrectness_deposit() public`
- L105: `function testCorrectness_withdraw() public`
- L134: `function testRevert_withdraw_unvested() public`
- L162: `function testCorrectness_mint() public`
- L177: `function testCorrectness_redeem() public`
- L206: `function testRevert_redeem_unvested() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/YieldRepurchaseFacility.t.sol

구분: test / 정의: YieldRepurchaseFacilityTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/bonds/BondFixedTermSDA.sol`, `src/test/lib/bonds/BondAggregator.sol`, `src/test/lib/bonds/BondFixedTermTeller.sol`, `solmate/auth/authorities/RolesAuthority.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockPrice.sol`, `src/test/mocks/MockOhm.sol`, `src/test/mocks/MockClearinghouse.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `libraries/FullMath.sol`, `src/Kernel.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/CHREG/OlympusClearinghouseRegistry.sol`, `policies/RolesAdmin.sol`, `policies/YieldRepurchaseFacility.sol`

- L68: `function setUp() public`
- L196: `function _mintYield() internal`
- L235: `function test_setup() public view`
- L258: `function test_endEpoch_firstCall_currentLessThanWall() public`
- L325: `function test_endEpoch_firstCall_currentGreaterThanWall() public`
- L365: `function test_endEpoch_isShutdown() public`
- L393: `function test_endEpoch_notDivisBy3() public`
- L432: `function test_endEpoch_divisBy3_notEpochLength() public`
- L551: `function test_adjustNextYield() public`
- L605: `function test_shutdown() public`
- L660: `function test_getReserveBalance() public`
- L709: `function test_getNextYield() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/bridge/CCIPBurnMintTokenPool.t.sol

구분: test / 정의: CCIPBurnMintTokenPoolTest

의존 import: `forge-std/Test.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/utils/PolicyAdmin.sol`, `src/policies/interfaces/ICCIPTokenPool.sol`, `src/Kernel.sol`, `src/modules/MINTR/OlympusMinter.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/bridge/CCIPBurnMintTokenPool.sol`, `src/policies/RolesAdmin.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/modules/MINTR/MINTR.v1.sol`, `src/test/mocks/MockOhm.sol`, `src/test/policies/bridge/mocks/MockCCIPRouter.sol`, `src/test/policies/bridge/mocks/MockRMNProxy.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/Pool.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/RateLimiter.sol`, `@chainlink-ccip-1.6.0/ccip/pools/TokenPool.sol`

- L59: `function setUp() public`
- L79: `function _createStack() internal`
- L105: `function _createTokenPool() internal`
- L114: `function _installTokenPool() internal`
- L118: `function _uninstallTokenPool() internal`
- L202: `function _increaseMinterApproval(uint256 amount) internal`
- L207: `function _assertBridgedSupply(uint256 expected) internal view`
- L211: `function _assertMinterApproval(uint256 expected) internal view`
- L215: `function _assertIsEnabled(bool expected) internal view`
- L219: `function _assertIsPolicyActive(bool expected) internal view`
- L223: `function _expectRevertNotEnabled() internal`
- L227: `function _expectRevertNotDisabled() internal`
- L231: `function _expectRevertNotAdmin() internal`
- L237: `function _assertTokenPoolOhmBalance(uint256 expected_) internal view`
- L241: `function _assertReceiverOhmBalance(uint256 expected_) internal view`
- L251: `function test_constructor() public`
- L270: `function test_enable_givenEnabled_reverts() public givenTokenPoolIsInstalled givenIsEnabled`
- L279: `function test_enable_callerNotAdmin_reverts(address caller_) public givenTokenPoolIsInstalled`
- L290: `function test_enable() public givenTokenPoolIsInstalled`
- L308: `function test_disable_givenDisabled_reverts() public givenTokenPoolIsInstalled`
- L317: `function test_disable_callerNotAdmin_reverts( address caller_ ) public givenTokenPoolIsInstalled givenIsEnabled`
- L330: `function test_disable() public givenTokenPoolIsInstalled givenIsEnabled`
- L346: `function test_configureDependencies_differentToken_reverts() public`
- L366: `function test_configureDependencies() public givenChainIsNotMainnet`
- L400: `function _getLockOrBurnParams( uint256 amount_ ) internal view returns (Pool.LockOrBurnInV1 memory)`
- L413: `function test_lockOrBurn_givenDisabled_reverts() public givenTokenPoolIsInstalled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L426: `function test_lockOrBurn_givenDifferentToken_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L451: `function test_lockOrBurn_givenUnsupportedRemoteChain_reverts() public givenTokenPoolIsInstalled givenIsEnabled`
- L464: `function test_lockOrBurn_remoteChainCursed_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L481: `function test_lockOrBurn_callerNotOnRamp_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L497: `function test_lockOrBurn_insufficientBalance_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenTokenPoolHasOHM(AMOUNT - 1)`
- L512: `function test_lockOrBurn_zeroAmount_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenTokenPoolHasOHM(AMOUNT - 1)`
- L527: `function test_lockOrBurn() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM)) givenTokenPoolHasOHM(AMOUNT)`
- L570: `function _getReleaseOrMintParams( uint256 amount_ ) internal view returns (Pool.ReleaseOrMintInV1 memory)`
- L586: `function test_releaseOrMint_givenDisabled_reverts() public givenTokenPoolIsInstalled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L599: `function test_releaseOrMint_givenDifferentToken_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L627: `function test_releaseOrMint_givenUnsupportedRemoteChain_reverts() public givenTokenPoolIsInstalled givenIsEnabled`
- L640: `function test_releaseOrMint_sourceChainCursed_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L657: `function test_releaseOrMint_callerNotOffRamp_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L673: `function test_releaseOrMint_zeroAmount_reverts() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L687: `function test_releaseOrMint_originalSenderNotEVM() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`
- L720: `function test_releaseOrMint() public givenTokenPoolIsInstalled givenIsEnabled givenRemoteChainIsSupported(REMOTE_CHAIN, REMOTE_POOL, address(remoteOHM))`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/bridge/CCIPBurnMintTokenPoolFork.t.sol

구분: test / 정의: IOwnable, CCIPBurnMintTokenPoolForkTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/test/lib/ModuleTestFixtureGenerator.sol`, `src/test/mocks/MockOhm.sol`, `src/Kernel.sol`, `src/modules/MINTR/OlympusMinter.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/bridge/CCIPBurnMintTokenPool.sol`, `src/policies/RolesAdmin.sol`, `src/periphery/bridge/CCIPCrossChainBridge.sol`, `@chainlink-local-0.2.5/ccip/CCIPLocalSimulatorFork.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/RateLimiter.sol`, `@chainlink-ccip-1.6.0/ccip/pools/TokenPool.sol`, `@chainlink-ccip-1.6.0/ccip/interfaces/ITokenAdminRegistry.sol`, `@chainlink-ccip-1.6.0/ccip/libraries/Client.sol`, `@chainlink-ccip-1.6.0/ccip/interfaces/IRouterClient.sol`

- L23: `function owner() external returns (address)`
- L66: `function setUp() public`
- L238: `function _addTokenAndPool( MockOhm token_, CCIPBurnMintTokenPool tokenPool_, address tokenAdminRegistry_ ) internal`
- L258: `function _applyChainUpdates( CCIPBurnMintTokenPool tokenPool, uint64 remoteChainSelector, address remotePool, address remoteTokenAddress ) internal`
- L290: `function _setTrustedRemote( CCIPCrossChainBridge bridge_, uint64 chainSelector_, address remote_ ) internal`
- L299: `function _setGasLimit( CCIPCrossChainBridge bridge_, uint64 chainSelector_, uint32 gasLimit_ ) internal`
- L318: `function test_mainnetToPolygon() public`
- L366: `function test_mainnetToPolygon_noBridge() public`
- L429: `function test_polygonToMainnet() public`
- L481: `function test_polygonToMainnet_noBridge() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/bridge/mocks/MockCCIPRouter.sol

구분: test / 정의: MockCCIPRouter

의존 import: `@chainlink-ccip-1.6.0/ccip/libraries/Client.sol`, `src/interfaces/IERC20.sol`

- L22: `function getOnRamp(uint64) external view returns (address)`
- L26: `function setOnRamp(address onRamp_) external`
- L30: `function isOffRamp(uint64, address offRamp_) external view returns (bool)`
- L34: `function setOffRamp(address offRamp_) external`
- L38: `function setFee(uint256 fee_) external`
- L42: `function getFee(uint64, Client.EVM2AnyMessage memory) external view returns (uint256)`
- L46: `function ccipSend( uint64 destinationChainSelector_, Client.EVM2AnyMessage memory message_ ) external payable returns (bytes32)`
- L77: `function getMessageTokens() external view returns (address[] memory)`
- L81: `function getMessageTokenAmounts() external view returns (uint256[] memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/bridge/mocks/MockRMNProxy.sol

구분: test / 정의: MockRMNProxy

의존 import: 없음

- L10: `function setIsCursed(bytes16 selector, bool cursed) external`
- L15: `function isCursed(bytes16 selector) external view returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/CoolerLtvOracle.t.sol

구분: test / 정의: CoolerLtvOracleTestBase, CoolerLtvOracleTestAdmin, CoolerLtvOracleTestAccess, CoolerLtvOracleTestOLTV

의존 import: `forge-std/Test.sol`, `policies/cooler/CoolerLtvOracle.sol`, `policies/interfaces/cooler/ICoolerLtvOracle.sol`, `policies/RolesAdmin.sol`, `src/policies/utils/RoleDefinitions.sol`, `modules/ROLES/ROLES.v1.sol`, `modules/ROLES/OlympusRoles.sol`, `test/mocks/MockGohm.sol`, `solmate/test/utils/mocks/MockERC20.sol`

- L51: `function setUp() public virtual`
- L79: `function checkOltvData( uint96 expectedStartingValue, uint40 expectedStartTime, uint96 expectedTargetValue, uint40 expectedTargetTime, uint96 expectedSlope ) internal view`
- L102: `function test_construction_failDecimalsCollateral() public`
- L118: `function test_construction_failDecimalsDebt() public`
- L134: `function test_construction_failMaxLLTVPremiumTooHigh() public`
- L149: `function test_construction_failLLTVPremiumTooHigh() public`
- L164: `function test_construction_success() public view`
- L191: `function test_configureDependencies_success() public`
- L201: `function test_configureDependencies_fail() public`
- L214: `function test_requestPermissions() public view`
- L219: `function test_setMaxOriginationLtvDelta() public`
- L229: `function test_setMinOriginationLtvTargetTimeDelta() public`
- L239: `function test_setMaxOriginationLtvRateOfChange() public`
- L250: `function test_setMaxLiquidationLtvPremiumBps() public`
- L261: `function test_setLiquidationLtvPremiumBps_failMax() public`
- L267: `function test_setLiquidationLtvPremiumBps_failDecrease() public`
- L273: `function test_setLiquidationLtvPremiumBps_success() public`
- L289: `function expectOnlyOverseer() internal`
- L294: `function test_access_setMaxOriginationLtvDelta() public`
- L299: `function test_access_setMinOriginationLtvTargetTimeDelta() public`
- L304: `function test_access_setMaxOriginationLtvRateOfChange() public`
- L309: `function test_access_setOriginationLtvAt() public`
- L314: `function test_access_setMaxLiquidationLtvPremiumBps() public`
- L319: `function test_access_setLiquidationLtvPremiumBps() public`
- L326: `function test_setOriginationLtvAt_cannotDecreaseOLTV() public`
- L333: `function test_setOriginationLtvAt_immediate_successUp() public`
- L353: `function test_setOriginationLtvAt_breachDeltaUp() public`
- L372: `function test_setOriginationLtvAt_breachMinDateDelta() public`
- L425: `function test_setOriginationLtvAt_breachMaxOltvRateOfChange() public`
- L445: `function test_setOriginationLtvAt_flatAtTargetTime() public`
- L462: `function test_setOriginationLtvAt_increasesAtExpectedRateSecs() public`
- L498: `function test_setOriginationLtvAt_increasesAtExpectedRateYear() public`
- L560: `function test_setOriginationLtvAt_keepTheSame() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/CoolerTreasuryBorrower.t.sol

구분: test / 정의: CoolerTreasuryBorrowerTestBase

의존 import: `forge-std/Test.sol`, `policies/cooler/CoolerTreasuryBorrower.sol`, `policies/interfaces/cooler/ICoolerTreasuryBorrower.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/policies/utils/RoleDefinitions.sol`, `policies/RolesAdmin.sol`, `policies/RolesAdmin.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/TRSRY/OlympusTreasury.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/interfaces/IERC20.sol`

- L37: `function setUp() public`
- L89: `function test_construction_failDecimalsDebt() public`
- L96: `function test_construction_success() public view`
- L107: `function test_configureDependencies_success() public`
- L119: `function test_configureDependencies_fail() public`
- L132: `function test_requestPermissions() public view`
- L148: `function test_access_borrow() public`
- L159: `function test_access_repay() public`
- L170: `function test_access_setDebt() public`
- L181: `function test_disabled_borrow() public givenDisabled`
- L188: `function test_disabled_repay() public givenDisabled`
- L195: `function test_disabled_setDebt() public givenDisabled`
- L202: `function test_borrow_failZeroAmount() public`
- L208: `function test_borrow_failZeroReceiver() public`
- L214: `function test_borrow_once() public`
- L230: `function test_borrow_twice() public`
- L252: `function test_repay_failZeroAmount() public`
- L258: `function test_repay_noDebt() public`
- L273: `function test_repay_overRepay() public`
- L292: `function test_repay_underRepay() public`
- L310: `function test_setDebt() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MockCoolerTreasuryBorrower.m.sol

구분: test / 정의: MockCoolerTreasuryBorrower

의존 import: `src/Kernel.sol`, `modules/ROLES/OlympusRoles.sol`, `src/policies/utils/PolicyEnabler.sol`, `policies/interfaces/cooler/ICoolerTreasuryBorrower.sol`, `solmate/utils/SafeTransferLib.sol`, `src/interfaces/IERC20.sol`, `solmate/tokens/ERC20.sol`, `solmate/utils/FixedPointMathLib.sol`, `modules/TRSRY/TRSRY.v1.sol`

- L31: `constructor(address kernel_, address debtToken_) Policy(Kernel(kernel_))`
- L40: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L58: `function requestPermissions() external view override returns (Permissions[] memory requests)`
- L67: `function borrow( uint256 amountInWei, address recipient ) external override onlyEnabled onlyRole(COOLER_ROLE)`
- L89: `function repay() external override onlyEnabled onlyRole(COOLER_ROLE)`
- L97: `function writeOffDebt( uint256 debtTokenAmount ) external override onlyEnabled onlyRole(COOLER_ROLE)`
- L104: `function setDebt(uint256 debtTokenAmount) external override onlyEnabled onlyAdminRole`
- L109: `function debtToken() external view override returns (IERC20)`
- L114: `function convertToDebtTokenAmount( uint256 amountInWei ) external view override returns (IERC20 dToken, uint256 dTokenAmount)`
- L121: `function _convertToDebtTokenAmount(uint256 amountInWei) private view returns (uint256)`
- L126: `function _reduceDebtToTreasury(uint256 debtTokenAmount) private`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerAccess.t.sol

구분: test / 정의: MonoCoolerAccessTest

의존 import: `./MonoCoolerBase.t.sol`, `modules/ROLES/ROLES.v1.sol`, `src/policies/utils/RoleDefinitions.sol`, `src/policies/utils/PolicyAdmin.sol`

- L10: `function expectOnlyOverseer() internal`
- L16: `function expectOnlyEmergencyOrAdmin() internal`
- L22: `function test_access_setLtvOracle() public`
- L27: `function test_access_setTreasuryBorrower() public`
- L32: `function test_access_setLiquidationsPaused() public`
- L37: `function test_access_setBorrowPaused() public`
- L42: `function test_access_setInterestRateWad() public`
- L47: `function test_access_setMaxDelegateAddresses() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerAdmin.t.sol

구분: test / 정의: MockLtvOracle, MonoCoolerAdminTest

의존 import: `./MonoCoolerBase.t.sol`, `policies/interfaces/cooler/IMonoCooler.sol`, `policies/RolesAdmin.sol`, `test/mocks/MockGohm.sol`, `policies/cooler/MonoCooler.sol`, `src/Kernel.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/DLGTE/OlympusGovDelegation.sol`, `policies/cooler/CoolerTreasuryBorrower.sol`, `policies/interfaces/cooler/ICoolerTreasuryBorrower.sol`

- L19: `constructor(uint96 originationLtv_, uint96 liquidationLtv_)`
- L24: `function currentLtvs() external view returns (uint96, uint96)`
- L38: `function test_construction_failDecimalsCollateral() public`
- L52: `function test_construction_failLtv() public`
- L68: `function test_construction_success() public view`
- L138: `function test_configureDependencies_success() public`
- L155: `function test_configureDependencies_failVersions() public`
- L168: `function test_changingDependencies() public`
- L188: `function test_requestPermissions() public view`
- L208: `function test_setLtvOracle_fail_newOLTV_gt_newLLTV() public`
- L215: `function test_setLtvOracle_fail_newOLTV_lt_oldOLTV() public`
- L227: `function test_setLtvOracle_fail_newLLTV_lt_oldLLTV() public`
- L239: `function test_setLtvOracle_success() public`
- L256: `function test_setTreasuryBorrower_failDecimals() public`
- L269: `function test_setTreasuryBorrower_success() public`
- L282: `function test_setLiquidationsPaused() public`
- L297: `function test_setBorrowPaused() public`
- L312: `function test_setInterestRateWad_fail_max() public`
- L324: `function test_setInterestRateWad_success() public`
- L343: `function test_setMaxDelegateAddresses() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerAuthorization.t.sol

구분: test / 정의: MonoCoolerAuthorization

의존 import: `./MonoCoolerBase.t.sol`, `@openzeppelin/contracts/utils/cryptography/ECDSA.sol`, `policies/interfaces/cooler/IMonoCooler.sol`

- L23: `function buildDomainSeparator() internal view returns (bytes32)`
- L27: `function signedAuth( address account, uint256 accountPk, address authorized, uint96 authorizationDeadline, uint256 signatureDeadline ) internal view returns (IMonoCooler.Authorization memory auth, IMonoCooler.Signature memory sig)`
- L51: `function _calculateSigner( IMonoCooler.Authorization memory authorization_, IMonoCooler.Signature memory signature_ ) internal view returns (address)`
- L65: `function test_isSenderAuthorized_self() public view`
- L70: `function test_setAuthorization_beforeAtAfterDeadline() public`
- L87: `function test_setAuthorizationWithSig() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerBase.t.sol

구분: test / 정의: MonoCoolerBaseTest

의존 import: `forge-std/Test.sol`, `policies/cooler/MonoCooler.sol`, `policies/interfaces/cooler/IMonoCooler.sol`, `policies/cooler/CoolerLtvOracle.sol`, `policies/cooler/CoolerTreasuryBorrower.sol`, `test/mocks/MockOhm.sol`, `test/mocks/MockStakingReal.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `test/mocks/MockGohm.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `policies/RolesAdmin.sol`, `modules/ROLES/OlympusRoles.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/DLGTE/OlympusGovDelegation.sol`, `src/external/cooler/DelegateEscrowFactory.sol`, `modules/DLGTE/IDLGTE.v1.sol`

- L63: `function setUp() public virtual`
- L154: `function checkGlobalState( uint128 expectedTotalDebt, uint256 expectedInterestAccumulator ) internal view`
- L167: `function addCollateral(address account, uint128 collateralAmount) internal`
- L171: `function addCollateral( address caller, address onBehalfOf, uint128 collateralAmount, IDLGTEv1.DelegationRequest[] memory delegationRequests ) internal`
- L180: `function addCollateral( IMonoCooler theCooler, address caller, address onBehalfOf, uint128 collateralAmount, IDLGTEv1.DelegationRequest[] memory delegationRequests ) internal`
- L194: `function withdrawCollateral( address caller, address onBehalfOf, address recipient, uint128 collateralAmount, IDLGTEv1.DelegationRequest[] memory delegationRequests ) internal`
- L206: `function borrow( address caller, address onBehalfOf, uint128 amount, address recipient ) internal`
- L215: `function borrow( IMonoCooler theCooler, address caller, address onBehalfOf, uint128 amount, address recipient ) internal`
- L227: `function repay(address caller, address onBehalfOf, uint128 amount) internal`
- L234: `function expectNoDelegations(address account) internal view`
- L243: `function expectOneDelegation( address account, address expectedDelegate, uint256 expectedDelegationAmount ) internal view`
- L251: `function expectOneDelegation( IMonoCooler theCooler, address account, address expectedDelegate, uint256 expectedDelegationAmount ) internal view`
- L272: `function expectTwoDelegations( address account, address expectedDelegate1, uint256 expectedDelegationAmount1, address expectedDelegate2, uint256 expectedDelegationAmount2 ) internal view`
- L301: `function expectAccountDelegationSummary( address account, uint256 expectedTotalGOhm, uint256 expectedDelegatedGOhm, uint256 expectedNumDelegateAddresses, uint256 expectedMaxAllowedDelegateAddresses ) internal view`
- L332: `function checkAccountState( address account, IMonoCooler.AccountState memory expectedAccountState ) internal view`
- L350: `function checkAccountPosition( address account, IMonoCooler.AccountPosition memory expectedPosition ) internal view`
- L357: `function checkAccountPosition( IMonoCooler theCooler, address account, IMonoCooler.AccountPosition memory expectedPosition ) internal view`
- L409: `function checkLiquidityStatus( address account, IMonoCooler.LiquidationStatus memory expectedLiquidationStatus ) internal view`
- L449: `function checkBatchLiquidate( address[] memory accounts, uint128 expectedCollateralClaimed, uint128 expectedDebtWiped, uint128 expectedIncentives ) internal`
- L469: `function noDelegationRequest() internal pure returns (IDLGTEv1.DelegationRequest[] memory)`
- L473: `function delegationRequest( address to, uint256 amount ) internal pure returns (IDLGTEv1.DelegationRequest[] memory delegationRequests)`
- L481: `function unDelegationRequest( address from, uint256 amount ) internal pure returns (IDLGTEv1.DelegationRequest[] memory delegationRequests)`
- L492: `function transferDelegationRequest( address from, address to, uint256 amount ) internal pure returns (IDLGTEv1.DelegationRequest[] memory delegationRequests)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerBorrow.t.sol

구분: test / 정의: MonoCoolerBorrowTest

의존 import: `./MonoCoolerBase.t.sol`, `policies/interfaces/cooler/IMonoCooler.sol`

- L15: `function test_borrow_failPaused() public`
- L24: `function test_borrow_failZeroAmount() public`
- L29: `function test_borrow_failBadRecipient() public`
- L34: `function test_borrow_success_newBorrow_sameRecipient() public`
- L211: `function test_borrow_success_newBorrow_diffRecipient() public`
- L272: `function test_borrow_twice_immediately() public`
- L447: `function test_borrow_twice_1dayLater() public`
- L627: `function test_borrow_notEnoughDebt_single() public`
- L639: `function test_borrow_fail_originationLtv() public`
- L655: `function test_borrow_success_maxBorrow_twice() public`
- L673: `function test_borrow_success_maxBorrow() public`
- L752: `function test_borrow_fail_maxBorrow_overOriginationLtv() public`
- L786: `function test_borrow_onBehalfOf_fail_noAuthorization() public`
- L792: `function test_borrow_onBehalfOf_withAuthorization() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerChangedDebt.t.sol

구분: test / 정의: MonoCoolerChangeDebtToken18dpTest, MonoCoolerChangeDebtToken6dpTest

의존 import: `./MonoCoolerBase.t.sol`, `policies/interfaces/cooler/IMonoCooler.sol`, `@solmate-6.2.0/test/utils/mocks/MockERC20.sol`, `./MockCoolerTreasuryBorrower.m.sol`, `src/Kernel.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `src/interfaces/IERC20.sol`

- L18: `function setUp() public override`
- L24: `function changeDebtToken() private returns (uint128)`
- L60: `function test_changeDebt_existingPosition() public`
- L192: `function setUp() public override`
- L198: `function changeDebtToken() private returns (uint128)`
- L237: `function test_changeDebt_existingPosition() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerCollateral.t.sol

구분: test / 정의: MonoCoolerAddCollateralTest, MonoCoolerWithdrawCollateralTest, MonoCoolerCollateralViewTest, MonoCoolerCollateralApplyDelegationsTest

의존 import: `./MonoCoolerBase.t.sol`, `policies/interfaces/cooler/IMonoCooler.sol`, `modules/DLGTE/IDLGTE.v1.sol`

- L23: `function test_addCollateral_failZeroAmount() public`
- L28: `function test_addCollateral_failZeroOnBehalfOf() public`
- L33: `function test_addCollateral_simple() public`
- L88: `function test_addCollateral_onBehalfOfNoDelegations() public`
- L145: `function test_addCollateral_failTooMuchDelegation() public`
- L164: `function test_addCollateral_withDelegations_direct() public`
- L225: `function test_addCollateral_withDelegations_onBehalfOf_failUnauthorized() public`
- L234: `function test_addCollateral_withDelegations_onBehalfOf_withAuthorization() public`
- L342: `function test_addCollateral_thenApplyDelegations_sameUser() public`
- L409: `function test_addCollateral_thenApplyDelegations_onBehalfOf_noAuthorization() public`
- L500: `function test_addCollateral_thenApplyDelegations_onBehalfOf_withAuthorization() public`
- L575: `function test_addCollateral_fail_cannotUndelegate() public`
- L594: `function test_addCollateral_fail_cannotOverDelegate() public`
- L614: `function test_addCollateral_success_exactDelegationComplex() public`
- L654: `function test_withdrawCollateral_failZeroAmount() public`
- L659: `function test_withdrawCollateral_failZeroRecipient() public`
- L664: `function test_withdrawCollateral_failNoCollateral_noGohm() public`
- L670: `function test_withdrawCollateral_failNoCollateral_withGohm() public`
- L677: `function test_withdrawCollateral_failNotEnoughCollateral() public`
- L684: `function test_withdrawCollateral_successSameRecipient() public`
- L737: `function test_withdrawCollateral_successDifferentRecipient() public`
- L792: `function test_withdrawCollateral_fail_notEnoughUndelgated() public`
- L806: `function test_withdrawCollateral_fail_cannotDelegate() public`
- L813: `function test_withdrawCollateral_fail_undelegateTooMuch() public`
- L827: `function test_withdrawCollateral_success_undelegateExact() public`
- L854: `function test_withdrawCollateral_success_withDelegations() public`
- L914: `function test_withdrawCollateral_fail_originationLtv() public`
- L945: `function test_withdrawCollateral_success_maxOriginationLtv() public`
- L1000: `function test_withdrawCollateral_fail_max() public`
- L1028: `function test_withdrawCollateral_onBehalfOf_notAuthorized() public`
- L1034: `function test_withdrawCollateral_onBehalfOf_withAuthorization() public`
- L1067: `function test_debtDeltaForMaxOriginationLtv() public`
- L1113: `function test_applyDelegations_fail_zeroDelegate() public`
- L1120: `function test_applyDelegations_fail_notAuthorized() public`
- L1127: `function test_applyDelegations_success_self() public`
- L1148: `function test_applyDelegations_success_onBehalfOf() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerLiquidations.t.sol

구분: test / 정의: MonoCoolerComputeLiquidityBaseTest, MonoCoolerComputeLiquidityTest, MonoCoolerApplyUnhealthyDelegations, MonoCoolerLiquidationsTest

의존 import: `./MonoCoolerBase.t.sol`, `policies/interfaces/cooler/IMonoCooler.sol`, `modules/DLGTE/IDLGTE.v1.sol`, `policies/interfaces/cooler/ICoolerLtvOracle.sol`, `policies/cooler/MonoCooler.sol`, `policies/RolesAdmin.sol`, `test/mocks/MockStakingReal.sol`, `forge-std/console2.sol`

- L16: `function noAddresses() internal pure returns (address[] memory accounts)`
- L20: `function oneAddress(address acct) internal pure returns (address[] memory accounts)`
- L25: `function twoAddresses( address acct1, address acct2 ) internal pure returns (address[] memory accounts)`
- L34: `function noDelegationRequests() internal pure returns (IDLGTEv1.DelegationRequest[][] memory requests)`
- L42: `function oneDelegationRequest( IDLGTEv1.DelegationRequest[] memory request ) internal pure returns (IDLGTEv1.DelegationRequest[][] memory requests)`
- L49: `function twoDelegationRequests( IDLGTEv1.DelegationRequest[] memory request1, IDLGTEv1.DelegationRequest[] memory request2 ) internal pure returns (IDLGTEv1.DelegationRequest[][] memory requests)`
- L58: `function _cooler2Setup( uint128 collateralAmount, uint256 delegationAmount ) internal returns (MonoCooler newCooler)`
- L140: `function test_computeLiquidity_noBorrowsNoCollateral() external view`
- L154: `function test_computeLiquidity_noBorrowsWithCollateral() external`
- L170: `function test_computeLiquidity_withBorrowUnderOLTV() external`
- L188: `function test_computeLiquidity_withBorrowAtOLTV() external`
- L207: `function test_computeLiquidity_withBorrowOverOLTV() external`
- L228: `function test_computeLiquidity_withBorrowAboveLLTV() external`
- L254: `function test_computeLiquidity_withBorrow_ltvDrip_underLLTV() external`
- L286: `function test_computeLiquidity_withBorrow_ltvDrip_overLLTV() external`
- L318: `function test_computeLiquidity_afterRepayAll() external`
- L358: `function test_computeLiquidity_overLLTV_cappedToCollateral() external`
- L396: `function test_applyUnhealthyDelegations_fail_paused() external`
- L404: `function test_applyUnhealthyDelegations_fail_cannotLiquidate() external`
- L410: `function test_applyUnhealthyDelegations_fail_noUndelegations() external`
- L422: `function test_applyUnhealthyDelegations_success_oneUndelegation() external`
- L441: `function test_applyUnhealthyDelegations_success_twoUndelegations() external`
- L467: `function test_applyUnhealthyDelegations_fromOtherPolicy_empty() external`
- L486: `function test_applyUnhealthyDelegations_fromOtherPolicy_alreadyHasEnoughUndelegated() external`
- L501: `function test_applyUnhealthyDelegations_fromOtherPolicy_lessThanEnough() external`
- L520: `function test_applyUnhealthyDelegations_onlyOne() external`
- L545: `function test_applyUnhealthyDelegations_withMaxUndelegations() external`
- L599: `function test_batchLiquidate_fail_paused() external`
- L607: `function test_batchLiquidate_noAccounts() external`
- L645: `function test_batchLiquidate_oneAccount_noLiquidate() external`
- L683: `function test_batchLiquidate_oneAccount_noLiquidateAtMax() external`
- L719: `function test_batchLiquidate_oneAccount_canLiquidateAboveMax() external`
- L803: `function test_batchLiquidate_cappedIncentive() external`
- L821: `function test_batchLiquidate_noOhmToBurn() external`
- L860: `function test_batchLiquidate_twoAccounts_oneLiquidate() external`
- L993: `function test_batchLiquidate_twoAccounts_bothLiquidate() external`
- L1128: `function test_batchLiquidate_emptyDelegationRequests() external`
- L1172: `function test_batchLiquidate_twoAccounts_withUndelegations() external`
- L1285: `function test_batchLiquidate_twoCoolers_withUndelegations() external`
- L1318: `function test_batchLiquidate_oneAccount_withMaxUndelegations() external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/MonoCoolerRepay.t.sol

구분: test / 정의: MonoCoolerRepayTest

의존 import: `./MonoCoolerBase.t.sol`, `policies/interfaces/cooler/IMonoCooler.sol`

- L10: `function test_repay_failZeroAmount() public`
- L15: `function test_repay_failBadOnBehalfOf() public`
- L20: `function test_repay_failNoDebt() public`
- L26: `function test_repay_failUnderMinRequired() public`
- L40: `function test_repay_failNoApproval() public`
- L52: `function test_repay_success_full() public`
- L124: `function test_repay_success_overFull() public`
- L195: `function test_repay_success_partial_onBehalfOf() public`
- L376: `function test_repay_success_partialNotEnoughDebt() public`
- L397: `function test_repay_success_partialWithDelay() public`
- L470: `function test_repay_success_afterUnhealthy() public`
- L590: `function test_repay_success_evenWhenPaused() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/cooler/TestException.t.sol

구분: test / 정의: MockRevert, MockException, TestException

의존 import: `forge-std/Test.sol`

- L7: `function div(uint256 numerator, uint256 denominator) external pure returns (uint256)`
- L13: `function tryDiv( MockRevert theContract, uint256 numerator, uint256 denominator ) external pure returns (uint256, bool)`
- L27: `function test_tryDiv() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/pOLY.t.sol

구분: test / 정의: MockGohm, pOLYTest

의존 import: `forge-std/Test.sol`, `src/test/lib/UserFactory.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `src/test/mocks/MockGenesisClaim.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/RolesAdmin.sol`, `policies/pOLY.sol`, `src/Kernel.sol`, `interfaces/IgOHM.sol`

- L23: `constructor()`
- L25: `function balanceFrom(uint256 gohmAmount_) public view returns (uint256)`
- L29: `function balanceTo(uint256 ohmAmount_) public view returns (uint256)`
- L33: `function totalSupply() external view override returns (uint256)`
- L35: `function balanceOf(address account) external view override returns (uint256)`
- L37: `function transfer(address recipient, uint256 amount) external override returns (bool)`
- L39: `function allowance(address owner, address spender) external view override returns (uint256)`
- L41: `function approve(address spender, uint256 amount) external override returns (bool)`
- L43: `function transferFrom( address sender, address recipient, uint256 amount ) external override returns (bool)`
- L49: `function mint(address _to, uint256 _amount) external override`
- L51: `function sOHM() external view returns (address)`
- L53: `function burn(address _from, uint256 _amount) external override`
- L55: `function migrate(address _staking, address _sOHM) external override`
- L57: `function getPriorVotes( address account, uint256 blockNumber ) external view override returns (uint256)`
- L84: `function setUp() public`
- L167: `function _checkTerms( address user, uint256 expectedPercent, uint256 expectedGClaimed, uint256 expectedNewMax ) private view`
- L191: `function test_claimRevertsIfUserNotApproved(address user_) public`
- L206: `function test_claimRevertsIfClaimMoreThanVested() public`
- L221: `function test_claimRevertsIfClaimMoreThanAccountMax() public`
- L237: `function test_claimIncreasesUsersGohmClaimedValue() public`
- L253: `function test_claimTransfersDaiFromUser() public`
- L269: `function test_claimMintsOhmToUser() public`
- L293: `function test_pushWalletChangeCannotBeCalledWithoutClaim(address user_) public`
- L305: `function test_pushWalletChangeFlagsWalletChangeForUser() public`
- L327: `function test_pullWalletCannotBeCalledByUnflaggedWallet(address user_) public`
- L338: `function test_pullWalletAddsToUsersTerms() public`
- L350: `function test_pullWalletSetsWalletChangeToZeroAddress(address newWallet_) public`
- L366: `function test_pullWalletCopiesTermsFromOldWalletToNewWallet(address newWallet_) public`
- L381: `function test_pullWalletDeletesTermsForOldWallet(address newWallet_) public`
- L395: `function test_pullWalletOldWalletCanNoLongerClaim(address newWallet_) public`
- L422: `function test_migrateCanOnlyBeCalledByPolyAdmin(address user_) public`
- L438: `function test_migrateCopiesTermsFromPreviousPolyContract( address migratedUser1_, address migratedUser2_ ) public`
- L469: `function test_migrateGenesisCanOnlyBeCalledByPolyAdmin(address user_) public`
- L485: `function test_migrateGenesisCopiesTermsFromPreviousGenesisClaimContract( address migratedUser1_, address migratedUser2_ ) public`
- L516: `function test_setTermsCanOnlyBeCalledByPolyAdmin(address user_) public`
- L529: `function test_setTermsCanOnlySetTermsForAccountThatHasNoCurrentClaim() public`
- L536: `function test_setTermsCannotIncreaseTotalAllocationBeyondMax(address user_) public`
- L545: `function test_setTermsSetsTermsForAccount(address user_) public`
- L555: `function test_setTermsIncreasesTotalAllocatedValue(address user_) public`
- L575: `function test_redeemableFor() public`
- L587: `function test_getCirculatingSupply() public`
- L602: `function test_getAccountClaimed() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyAdmin/MockPolicyAdmin.sol

구분: test / 정의: MockPolicyAdmin

의존 import: `src/Kernel.sol`, `src/policies/utils/PolicyAdmin.sol`, `src/modules/ROLES/ROLES.v1.sol`

- L9: `constructor(Kernel kernel_) Policy(kernel_)`
- L11: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L20: `function gatedToAdminRole() external view onlyAdminRole returns (bool)`
- L24: `function gatedToEmergencyRole() external view onlyEmergencyRole returns (bool)`
- L28: `function gatedToEmergencyOrAdminRole() external view onlyEmergencyOrAdminRole returns (bool)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyAdmin/PolicyAdminTest.sol

구분: test / 정의: PolicyAdminTest

의존 import: `forge-std/Test.sol`, `src/Kernel.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/RolesAdmin.sol`, `src/policies/utils/RoleDefinitions.sol`, `./MockPolicyAdmin.sol`

- L23: `function setUp() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyAdmin/onlyAdminRole.t.sol

구분: test / 정의: PolicyAdminOnlyAdminRoleTest

의존 import: `./PolicyAdminTest.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/utils/RoleDefinitions.sol`

- L14: `function test_callerNotAdminRole_reverts() public`
- L22: `function test_callerHasAdminRole() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyAdmin/onlyEmergencyOrAdminRole.t.sol

구분: test / 정의: PolicyAdminOnlyEmergencyOrAdminRoleTest

의존 import: `src/policies/utils/PolicyAdmin.sol`, `./PolicyAdminTest.sol`

- L15: `function test_callerNotEmergencyOrAdminRole_reverts() public`
- L23: `function test_callerHasAdminRole() public`
- L29: `function test_callerHasEmergencyRole() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyAdmin/onlyEmergencyRole.t.sol

구분: test / 정의: PolicyAdminOnlyEmergencyRoleTest

의존 import: `./PolicyAdminTest.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/utils/RoleDefinitions.sol`

- L14: `function test_callerNotEmergencyRole_reverts() public`
- L22: `function test_callerHasEmergencyRole() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyEnabler/MockPolicyEnabler.sol

구분: test / 정의: MockPolicyEnabler, MockPolicyEnablerWithCustomLogic

의존 import: `forge-std/console2.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/utils/PolicyEnabler.sol`

- L18: `constructor(Kernel kernel_) Policy(kernel_)`
- L20: `function configureDependencies() external override returns (Keycode[] memory dependencies)`
- L29: `function requiresEnabled() external view onlyEnabled returns (bool)`
- L33: `function requiresDisabled() external view onlyDisabled returns (bool)`
- L54: `constructor(Kernel kernel_) MockPolicyEnabler(kernel_)`
- L56: `function setEnableShouldRevert(bool shouldRevert_) external`
- L60: `function setDisableShouldRevert(bool shouldRevert_) external`
- L64: `function _enable(bytes calldata data_) internal override`
- L77: `function _disable(bytes calldata data_) internal override`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyEnabler/PolicyEnablerTest.sol

구분: test / 정의: PolicyEnablerTest

의존 import: `forge-std/Test.sol`, `src/Kernel.sol`, `src/modules/ROLES/OlympusRoles.sol`, `src/policies/RolesAdmin.sol`, `src/policies/utils/RoleDefinitions.sol`, `./MockPolicyEnabler.sol`

- L32: `function setUp() public`
- L99: `function _assertStateVariables( bool isEnabled_, uint256 expectedEnableValue_, uint256 expectedDisableValue_, uint256 expectedDisableAnotherValue_ ) internal view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyEnabler/disable.t.sol

구분: test / 정의: PolicyEnablerDisableTest

의존 import: `src/policies/utils/PolicyAdmin.sol`, `./PolicyEnablerTest.sol`, `src/periphery/interfaces/IEnabler.sol`

- L28: `function test_callerNotEmergencyOrAdminRole_reverts(address caller_) public`
- L39: `function test_policyDisabled_reverts() public`
- L48: `function test_callerHasAdminRole() public givenEnabled`
- L61: `function test_callerHasEmergencyRole() public givenEnabled`
- L74: `function test_customLogic_reverts() public givenPolicyHasCustomLogic givenPolicyDisableCustomLogicReverts givenEnableData(5) givenEnabled givenDisableData(1, 2)`
- L90: `function test_customLogic( uint256 value_, uint256 anotherValue_ ) public givenPolicyHasCustomLogic givenEnableData(5) givenEnabled givenDisableData(value_, anotherValue_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyEnabler/enable.t.sol

구분: test / 정의: PolicyEnablerEnableTest

의존 import: `./PolicyEnablerTest.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/periphery/interfaces/IEnabler.sol`

- L27: `function test_callerNotEmergencyOrAdminRole_reverts(address caller_) public`
- L41: `function test_policyEnabled_reverts() public givenEnabled`
- L50: `function test_callerHasAdminRole() public`
- L63: `function test_callerHasEmergencyRole_reverts() public`
- L75: `function test_customLogic_reverts() public givenPolicyHasCustomLogic givenPolicyEnableCustomLogicReverts givenEnableData(1)`
- L89: `function test_customLogic( uint256 value_ ) public givenPolicyHasCustomLogic givenEnableData(value_)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyEnabler/onlyDisabled.t.sol

구분: test / 정의: PolicyEnablerOnlyDisabledTest

의존 import: `./PolicyEnablerTest.sol`, `src/periphery/interfaces/IEnabler.sol`

- L12: `function test_policyEnabled_reverts() public givenEnabled`
- L20: `function test_policyDisabled() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyEnabler/onlyEnabled.t.sol

구분: test / 정의: PolicyEnablerOnlyEnabledTest

의존 import: `./PolicyEnablerTest.sol`, `src/periphery/interfaces/IEnabler.sol`

- L12: `function test_policyDisabled_reverts() public`
- L20: `function test_policyEnabled() public givenEnabled`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/policies/utils/PolicyEnabler/supportsInterface.t.sol

구분: test / 정의: PolicyEnablerSupportsInterfaceTest

의존 import: `./PolicyEnablerTest.sol`, `@openzeppelin-5.3.0/interfaces/IERC165.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/interfaces/IERC20.sol`, `src/test/lib/ERC165.sol`

- L12: `function test_supportsInterface() public view`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/CCIPBridgeSolanaProposal.t.sol

구분: test / 정의: CCIPBridgeSolanaProposalTest

의존 import: `./ProposalTest.sol`, `src/proposals/CCIPBridgeSolana.sol`

- L12: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/ContractRegistryProposal.t.sol

구분: test / 정의: ContractRegistryProposalTest

의존 import: `./ProposalTest.sol`, `proposal-sim/test/TestSuite.t.sol`, `forge-std/console2.sol`, `src/Kernel.sol`, `src/policies/ContractRegistryAdmin.sol`, `src/proposals/ContractRegistryProposal.sol`

- L16: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/ConvertibleDepositActivatorFork.t.sol

구분: test / 정의: ConvertibleDepositActivatorForkTest

의존 import: `@forge-std-1.9.6/Test.sol`, `@forge-std-1.9.6/console2.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IERC4626.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/modules/DEPOS/OlympusDepositPositionManager.sol`, `src/modules/DEPOS/PositionTokenRenderer.sol`, `src/policies/deposits/ReceiptTokenManager.sol`, `src/policies/deposits/DepositManager.sol`, `src/policies/deposits/ConvertibleDepositFacility.sol`, `src/policies/deposits/ConvertibleDepositAuctioneer.sol`, `src/policies/deposits/DepositRedemptionVault.sol`, `src/policies/EmissionManager.sol`, `src/policies/Heart.sol`, `src/policies/ReserveWrapper.sol`, `src/policies/interfaces/deposits/IDepositManager.sol`, `src/policies/interfaces/deposits/IDepositRedemptionVault.sol`, `src/policies/interfaces/deposits/IDepositFacility.sol`, `src/policies/interfaces/deposits/IConvertibleDepositAuctioneer.sol`, `src/bases/interfaces/IPeriodicTaskManager.sol`, `src/periphery/interfaces/IEnabler.sol`, `src/bases/interfaces/IAssetManager.sol`, `src/policies/interfaces/IDistributor.sol`, `src/policies/interfaces/IHeart.sol`, `src/modules/TRSRY/TRSRY.v1.sol`, `src/interfaces/AggregatorV2V3Interface.sol`, `src/proposals/ConvertibleDepositActivator.sol`

- L99: `function setUp() public`
- L131: `function _deployConvertibleDepositSystem() internal`
- L172: `function _installModulesAndPolicies() internal`
- L191: `function _mockChainlinkOracles() internal`
- L221: `function _grantRequiredRoles() internal`
- L234: `function _setupUserWithUSDSBalance() internal`
- L245: `function _inflatePremium() internal`
- L257: `function _performHeartbeats(uint256 count) internal`
- L271: `function _setupSystemWithPremiumAndHeartbeats() internal`
- L281: `function test_constructor_setsParametersCorrectly() public view`
- L293: `function test_constructor_constants() public view`
- L310: `function test_activate_revertsWhen_notOwner(address caller_) public`
- L321: `function test_activate_revertsWhen_alreadyActivated() public`
- L336: `function test_activate_setsActivatedFlag() public`
- L347: `function test_activate_emitsActivatedEvent() public`
- L359: `function test_activate_configuresContracts() public`
- L385: `function test_activate_configuresAssets() public`
- L422: `function test_activate_configuresAuction() public`
- L480: `function test_activate_configuresPeriodicTasks() public`
- L499: `function test_activate_configuresAuthorizations() public`
- L528: `function test_fullActivationWorkflow() public`
- L557: `function test_heartbeat_runsSuccessfully_afterActivation() public`
- L575: `function test_depositFunctionality_worksAfterActivation() public`
- L598: `function test_auctionFunctionality_worksAfterActivation() public`
- L642: `function test_emissionManagerFunctionality_worksAfterActivation() public`
- L657: `function test_redemptionFunctionality_worksAfterActivation() public`
- L703: `function test_heartbeatWithAllTasks_worksAfterActivation() public`
- L727: `function test_heartbeatWithDepositAndYield_worksAfterActivation() public`
- L770: `function test_roleAssignments_areCorrectAfterActivation() public`
- L790: `function test_cannotActivate_withoutAdminRole() public`
- L797: `function test_cannotActivate_twice() public`
- L810: `function test_policiesAreActive_afterActivation() public`
- L826: `function test_systemFunctionality_failsBeforeActivation() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/ConvertibleDepositProposal.t.sol

구분: test / 정의: ConvertibleDepositProposalTest

의존 import: `./ProposalTest.sol`, `src/proposals/ConvertibleDepositProposal.sol`

- L13: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/CoolerV2DelegatesForHohmProposal.t.sol

구분: test / 정의: CoolerV2DelegatesForHohmProposalTest

의존 import: `./ProposalTest.sol`, `src/Kernel.sol`, `forge-std/console2.sol`, `src/proposals/CoolerV2Proposal.sol`, `src/proposals/CoolerV2DelegatesForHohmProposal.sol`

- L17: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/CoolerV2Proposal.t.sol

구분: test / 정의: CoolerV2ProposalTest

의존 import: `./ProposalTest.sol`, `src/Kernel.sol`, `forge-std/console2.sol`, `src/proposals/CoolerV2Proposal.sol`

- L16: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/EmissionManagerProposal.t.sol

구분: test / 정의: EmissionManagerProposalTest

의존 import: `./ProposalTest.sol`, `src/proposals/EmissionManagerProposal.sol`

- L10: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/LoanConsolidatorProposal.t.sol

구분: test / 정의: LoanConsolidatorProposalTest

의존 import: `./ProposalTest.sol`, `forge-std/console2.sol`, `src/Kernel.sol`, `src/policies/LoanConsolidator.sol`, `src/proposals/LoanConsolidatorProposal.sol`

- L16: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/MigrationProposal.t.sol

구분: test / 정의: MigrationProposalTest, MigrationProposalTestWrapper

의존 import: `./ProposalTest.sol`, `proposal-sim/addresses/Addresses.sol`, `forge-std/console2.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IgOHM.sol`, `src/Kernel.sol`, `src/policies/Burner.sol`, `src/policies/V1Migrator.sol`, `@solmate-6.2.0/tokens/ERC20.sol`, `@solmate-6.2.0/utils/SafeTransferLib.sol`, `src/interfaces/IOlympusTreasury.sol`, `src/external/OwnedERC20.sol`, `src/proposals/MigrationProposal.sol`, `src/proposals/MigrationProposalHelper.sol`

- L50: `function setUp() public virtual`
- L255: `function _verifyMigrationProposalHelperActivation() internal view`
- L280: `function test_proposalEndState() public view`
- L334: `function test_validate_passesWhenTimelockHasOHMv2() public`
- L352: `function test_validate_passesWhenTimelockHasGOHM() public`
- L369: `function test_validate_passesWhenTimelockHasOHMv1() public`
- L386: `function test_validate_passesWhenHelperHasZeroGOHM() public view`
- L401: `function test_validate_passesWhenHelperHasZeroOHMv2() public view`
- L416: `function test_validate_passesWhenHelperHasZeroOHMv1() public view`
- L433: `function validate(Addresses addresses, address caller) external view`
- L437: `function deploy(Addresses addresses, address deployer) external`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/MigrationProposalHelperFork.t.sol

구분: test / 정의: MigrationProposalHelperForkTest

의존 import: `@forge-std-1.9.6/Test.sol`, `src/interfaces/IERC20.sol`, `src/interfaces/IgOHM.sol`, `src/Kernel.sol`, `src/modules/ROLES/ROLES.v1.sol`, `src/policies/RolesAdmin.sol`, `src/policies/Burner.sol`, `src/external/OwnedERC20.sol`, `solmate/tokens/ERC20.sol`, `src/interfaces/IOlympusTreasury.sol`, `@openzeppelin-5.3.0/interfaces/draft-IERC6093.sol`, `src/proposals/MigrationProposalHelper.sol`

- L69: `function setUp() public`
- L108: `function _setupLegacyTreasuryPermissions() internal`
- L138: `function _grantBurnerAdminRole() internal`
- L143: `function _mintTempOHMToTimelock(uint256 amount) internal`
- L148: `function _approveTempOHM() internal`
- L153: `function _setupForActivation() internal`
- L161: `function _assertAllTokenBalancesAreZero() internal view`
- L175: `function test_activate_givenCallerNotTimelock_reverts(address caller_) public`
- L191: `function test_activate_givenAlreadyActivated_reverts() public`
- L213: `function test_activate_givenCategoryExists_succeeds() public`
- L252: `function test_activate_givenTempOHMNotApproved_reverts() public`
- L272: `function test_activate_givenInsufficientTempOHM_reverts() public`
- L305: `function test_activate_givenExcessOHMv1Minted() public`
- L337: `function test_activate_givenPrerequisitesMet() public`
- L378: `function test_activate_givenOHMv1ToMigrateExceedsCapacity_reverts() public`
- L407: `function test_setOHMv1ToMigrate_givenUnauthorized_reverts(address caller_) public`
- L424: `function test_setOHMv1ToMigrate_givenAdmin() public`
- L443: `function test_setOHMv1ToMigrate_givenTimelock() public`
- L466: `function test_getTempOHMToDeposit() public view`
- L482: `function test_rescue_givenOwner_transfersToOwner() public`
- L505: `function test_rescue_givenAdmin_transfersToAdmin() public`
- L529: `function test_rescue_givenUnauthorized_reverts(address caller_) public`
- L546: `function test_rescue_givenZeroToken_reverts() public`
- L558: `function test_rescue_givenZeroBalance_reverts() public`
- L571: `function test_rescue_givenOwner_emitsRescuedEvent() public`
- L589: `function test_rescue_givenActivated_stillWorks() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/OIP_166.t.sol

구분: test / 정의: OIP166Test

의존 import: `./ProposalTest.sol`, `proposal-sim/test/TestSuite.t.sol`, `policies/RolesAdmin.sol`, `src/proposals/OIP_166.sol`

- L12: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/OIP_168.t.sol

구분: test / 정의: OIP168Test

의존 import: `./ProposalTest.sol`, `src/proposals/OIP_168.sol`

- L10: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/OIP_170.t.sol

구분: test / 정의: OIP_170_OCGProposalTest

의존 import: `forge-std/Test.sol`, `proposal-sim/test/TestSuite.t.sol`, `proposal-sim/addresses/Addresses.sol`, `src/Kernel.sol`, `src/external/governance/GovernorBravoDelegator.sol`, `src/external/governance/GovernorBravoDelegate.sol`, `src/external/governance/Timelock.sol`, `src/proposals/OIP_170.sol`

- L29: `function setUp() public virtual`
- L74: `function testProposal_simulate() public pure`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/OIP_194A.t.sol

구분: test / 정의: OIP194ATest

의존 import: `./ProposalTest.sol`, `src/proposals/OIP_194A.sol`

- L10: `function setUp() public virtual`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/OIP_XXX.t.sol

구분: test / 정의: OIPXXXTest

의존 import: `./ProposalTest.sol`, `src/Kernel.sol`, `src/proposals/OIP_XXX.sol`

- L21: `function setUp() public virtual`
- L41: `function testProposal_emergencyShutdown() public`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/proposals/ProposalTest.sol

구분: test / 정의: ProposalTest

의존 import: `forge-std/Test.sol`, `forge-std/console2.sol`, `forge-std/Vm.sol`, `proposal-sim/test/TestSuite.t.sol`, `proposal-sim/addresses/Addresses.sol`, `src/test/libraries/BytesLib.sol`, `@openzeppelin-4.8.0/utils/Strings.sol`

- L33: `function _simulateProposal() internal virtual`
- L66: `function _setupSuite(address proposal_) internal`
- L72: `function _setupSuites(address[] memory proposals_) internal`
- L84: `function testProposal_simulate() public pure`
- L94: `function _logRoleEvents(Vm.Log[] memory logs_, Addresses addresses_) internal view`
- L150: `function _formatAccountDescriptor( Addresses addresses_, address account_ ) internal view returns (string memory)`
- L169: `function _lookupAddressName( Addresses addresses_, address account_ ) internal view returns (string memory)`

기존 테스트 참조 후보: 자동 탐지 없음

## src/test/sim/RangeSim.sol

구분: test / 정의: SimIO, RangeSim

의존 import: `forge-std/Vm.sol`, `forge-std/Test.sol`, `forge-std/console2.sol`, `solmate/test/utils/mocks/MockERC20.sol`, `solmate/test/utils/mocks/MockERC4626.sol`, `src/test/mocks/MockOhm.sol`, `src/test/mocks/MockStakingForZD.sol`, `src/test/lib/UserFactory.sol`, `src/test/lib/bonds/BondFixedTermSDA.sol`, `src/test/lib/bonds/BondAggregator.sol`, `src/test/lib/bonds/BondFixedTermTeller.sol`, `solmate/auth/authorities/RolesAuthority.sol`, `interfaces/IBondSDA.sol`, `interfaces/IBondAggregator.sol`, `src/test/lib/zuniswapv2/ZuniswapV2Factory.sol`, `src/test/lib/zuniswapv2/ZuniswapV2Pair.sol`, `src/test/lib/zuniswapv2/ZuniswapV2Library.sol`, `src/test/lib/zuniswapv2/ZuniswapV2Router.sol`, `src/test/lib/zuniswapv2/libraries/Math.sol`, `src/Kernel.sol`, `modules/PRICE/OlympusPrice.sol`, `modules/RANGE/OlympusRange.sol`, `modules/TRSRY/OlympusTreasury.sol`, `modules/MINTR/OlympusMinter.sol`, `modules/INSTR/OlympusInstructions.sol`, `modules/VOTES/OlympusVotes.sol`, `modules/ROLES/OlympusRoles.sol`, `policies/Operator.sol`, `policies/Heart.sol`, `policies/BondCallback.sol`, `policies/PriceConfig.sol`, `src/test/mocks/MockPriceFeed.sol`, `policies/RolesAdmin.sol`, `policies/Distributor/ZeroDistributor.sol`, `policies/YieldRepurchaseFacility.sol`, `src/test/mocks/MockReserveMigrator.sol`, `src/test/mocks/MockEmissionManager.sol`, `libraries/TransferHelper.sol`, `libraries/FullMath.sol`, `src/policies/interfaces/IReserveMigrator.sol`, `src/policies/interfaces/IOperator.sol`, `src/policies/interfaces/IYieldRepo.sol`, `src/policies/interfaces/IEmissionManager.sol`

- L58: `function _loadData( string memory script, uint32 seed, string memory path ) internal returns (bytes memory response)`
- L90: `function loadParams(uint32 seed) external returns (Params[] memory params)`
- L103: `function loadNetflows(uint32 seed) external returns (Netflow[] memory netflows)`
- L126: `function writeResults(uint32 seed, uint32 key, Result[] memory results) external`
- L241: `function SEED() internal pure virtual returns (uint32)`
- L262: `function setUp() public`
- L356: `function rangeSetup(uint32 key) public`
- L577: `function getRebasePercent() internal view returns (uint256)`
- L601: `function getRebaseAdjustment() internal view returns (uint256)`
- L630: `function rebase(bool dynamicRR) internal`
- L653: `function updatePrice() internal`
- L668: `function swap(address sender, bool reserveIn, uint256 amount) internal`
- L709: `function poolPrice() public view returns (uint256)`
- L716: `function amountToTargetPrice( ERC20 tokenIn, uint256 targetPrice ) internal view returns (uint256 amountIn)`
- L742: `function rebalanceLiquidity(uint32 key) internal`
- L780: `function marketAction(int256 netflow) internal`
- L1076: `function getResult( uint32 epoch, bool rebalanced ) internal view returns (SimIO.Result memory result)`
- L1109: `function simulate(uint32 key) internal`

기존 테스트 참조 후보: 자동 탐지 없음

## contracts/ILOV1.sol

구분: source / 정의: IGATHMintable, ISenatorNFTMintable, IMembershipReferrer, ILOV1

의존 import: `@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol`, `@openzeppelin/contracts-upgradeable/security/ReentrancyGuardUpgradeable.sol`, `@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol`, `@openzeppelin/contracts-upgradeable/token/ERC20/IERC20Upgradeable.sol`, `@openzeppelin/contracts-upgradeable/token/ERC20/utils/SafeERC20Upgradeable.sol`

- L11: `function mint(address to, uint256 amount) external`
- L15: `function mintBatch(address to, uint256 count) external`
- L19: `function referrerOf(address account) external view returns (address)`
- L62: `constructor()`
- L66: `function initialize( address usdc_, address gath_, address nft_, address membership_, address admin_ ) external initializer`
- L86: `function subscribe(uint256 amount) external nonReentrant`
- L132: `function withdraw(address treasury) external onlyRole(ADMIN_ROLE) nonReentrant`
- L139: `function _resolveReferrer(address user) internal view returns (address)`
- L149: `function getState() external view returns ( uint256 totalRaised_, uint256 hardCap_, uint256 softCap_, uint256 minPer_, uint256 maxPer_, uint256 participantCount_, bool finalized_ )`
- L165: `function getUserPosition(address user) external view returns ( uint256 contributed, uint256 gathMinted, uint256 nftCount, address referrer )`

기존 테스트 참조 후보: 자동 탐지 없음
