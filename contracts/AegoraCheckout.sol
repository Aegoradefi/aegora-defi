// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

interface IDollarFeed {
    function latestRoundData() external view returns(uint80,int256,uint256,uint256,uint80);
    function getRoundData(uint80) external view returns(uint80,int256,uint256,uint256,uint80);
    function decimals() external view returns(uint8);
}

/// @notice Only accepts the quoted native equivalent of USD 0.50, plus
/// an optional BNB/Polygon gas sponsorship principal. No member deposits.
contract AegoraCheckout {
    address payable public constant revenue = payable(0x524b999661CA6b83d39c03c79Cb279aB634f9598);
    address payable public constant operator = payable(0x4697F6d7f01E04D2Ae066C3f8183415cAFe10D0C);
    uint256 private constant HALF_DOLLAR = 50_000_000 * 1 ether;
    mapping(address=>mapping(bytes32=>bool)) public used;
    event Charged(address indexed payer,bytes32 indexed referenceId,uint256 fee,uint256 principal,uint80 round);
    error InvalidRate();
    error InvalidPayment();
    error FailedTransfer();

    function feed() public view returns(IDollarFeed) {
        if(block.chainid==137)return IDollarFeed(0xAB594600376Ec9fD91F8e885dADF0CE036862dE0);
        if(block.chainid==56)return IDollarFeed(0x0567F2323251f0Aab15c8dFb1967E4e8A7D42aeE);
        revert InvalidRate();
    }
    function _rate(uint80 requested) private view returns(uint80 round,uint256 price,uint256 updated){
        IDollarFeed oracle=feed();
        if(oracle.decimals()!=8)revert InvalidRate();
        int256 answer;
        uint80 answered;
        (round,answer,,updated,answered)=requested==0?oracle.latestRoundData():oracle.getRoundData(requested);
        if(round==0 || answered<round || answer<=0 || (requested!=0 && requested!=round))revert InvalidRate();
        price=uint256(answer);
    }
    function quote(uint80 requested) public view returns(uint80 round,uint256 price,uint256 validUntil,uint256 fee){
        uint256 updated;
        (round,price,updated)=_rate(requested);
        if(updated==0 || updated>block.timestamp || price==0 || price>HALF_DOLLAR)revert InvalidRate();
        validUntil=updated+15 minutes;
        if(block.timestamp>=validUntil)revert InvalidRate();
        fee=(HALF_DOLLAR-1)/price+1;
    }
    function charge(bytes32 referenceId,uint80 round,uint256 principal,uint256 deadline) external payable {
        if(referenceId==0 || used[msg.sender][referenceId] || round==0 || block.timestamp>=deadline ||
           (principal!=0 && block.chainid!=56 && block.chainid!=137))revert InvalidPayment();
        (,,uint256 until,uint256 fee)=quote(round);
        if(deadline>until || msg.value!=principal+fee)revert InvalidPayment();
        used[msg.sender][referenceId]=true;
        if(principal!=0){
            (bool credited,)=operator.call{value:principal}("");
            if(!credited)revert FailedTransfer();
        }
        (bool paid,)=revenue.call{value:fee}("");
        if(!paid)revert FailedTransfer();
        emit Charged(msg.sender,referenceId,fee,principal,round);
    }
}
