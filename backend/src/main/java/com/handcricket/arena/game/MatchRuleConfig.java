package com.handcricket.arena.game;

public record MatchRuleConfig(
        FormatType formatType,
        Integer oversLimit,
        Integer wicketsLimit,
        int inningsCount
) {
    public MatchRuleConfig(FormatType formatType, Integer oversLimit, Integer wicketsLimit) {
        this(formatType, oversLimit, wicketsLimit, 2);
    }

    public MatchRuleConfig {
        if (formatType == null) {
            formatType = FormatType.OVERS;
        }
        if (inningsCount != 1 && inningsCount != 2) {
            inningsCount = 2;
        }
        if (formatType == FormatType.OVERS) {
            if (oversLimit == null || oversLimit <= 0) {
                oversLimit = 5;
            }
            if (wicketsLimit == null || wicketsLimit <= 0) {
                wicketsLimit = 10;
            }
        } else if (formatType == FormatType.WICKETS) {
            if (wicketsLimit == null || wicketsLimit <= 0) {
                wicketsLimit = 3;
            }
            oversLimit = null;
        }
    }

    public boolean isOversBased() {
        return formatType == FormatType.OVERS;
    }

    public boolean isWicketsBased() {
        return formatType == FormatType.WICKETS;
    }

    public boolean isSingleInnings() {
        return inningsCount == 1;
    }

    public int getMaxBalls() {
        if (isOversBased() && oversLimit != null) {
            return oversLimit * 6;
        }
        return Integer.MAX_VALUE;
    }

    public int getMaxWickets() {
        return (wicketsLimit != null && wicketsLimit > 0) ? wicketsLimit : 10;
    }
}
