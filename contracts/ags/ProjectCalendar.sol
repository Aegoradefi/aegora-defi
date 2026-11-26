// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @dev Gregorian UTC dates. An anniversary falling outside the target month uses its last day.
library ProjectCalendar {
    function date(uint256 timestamp) private pure returns (uint256 year,uint256 month,uint256 day) {
        uint256 z = timestamp / 1 days + 719468;
        uint256 era = z / 146097;
        uint256 dayOfEra = z % 146097;
        uint256 y = (dayOfEra - dayOfEra/1460 + dayOfEra/36524 - dayOfEra/146096) / 365;
        uint256 dayOfYear = dayOfEra - (365*y + y/4 - y/100);
        uint256 marchMonth = (5*dayOfYear + 2)/153;
        day = dayOfYear - (153*marchMonth+2)/5 + 1;
        month = marchMonth < 10 ? marchMonth+3 : marchMonth-9;
        year = y + era*400 + (month <= 2 ? 1 : 0);
    }
    function addMonths(uint256 timestamp,uint256 months) internal pure returns(uint256) {
        (uint256 year,uint256 month,uint256 day)=date(timestamp);
        uint256 shifted = month-1 + months;
        year += shifted/12;
        month = shifted%12 + 1;
        bool leap = year%4 == 0 && (year%100 != 0 || year%400 == 0);
        uint256 last = month == 2 ? (leap ? 29 : 28) :
            (month == 4 || month == 6 || month == 9 || month == 11 ? 30 : 31);
        if (day > last) day = last;
        return serialDay(year,month,day)*1 days + timestamp%1 days;
    }
    function serialDay(uint256 year,uint256 month,uint256 day) private pure returns(uint256) {
        if (month <= 2) --year;
        uint256 y = year%400;
        uint256 marchMonth = month > 2 ? month-3 : month+9;
        return year/400*146097 + y*365 + y/4 - y/100 +
            (153*marchMonth+2)/5 + day - 1 - 719468;
    }
}
