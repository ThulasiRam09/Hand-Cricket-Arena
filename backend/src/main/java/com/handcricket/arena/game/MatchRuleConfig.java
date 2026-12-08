package com.handcricket.arena.game;

public record MatchRuleConfig(
        FormatType formatType,
        Integer oversLimit,
        Integer wicketsLimit
) {
    public MatchRuleConfig {
        if (formatType == null) {
            formatType = FormatType.OVERS;
        }
        if (formatType == FormatType.OVERS) {
            if (oversLimit == null || oversLimit <= 0) {
                oversLimit = 5; // Default 5 overs
            }
            if (wicketsLimit == null || wicketsLimit <= 0) {
                wicketsLimit = 10; // Default 10 wickets for overs mode
            }
        } else if (formatType == FormatType.WICKETS) {
            if (wicketsLimit == null || wicketsLimit <= 0) {
                wicketsLimit = 3; // Default 3 wickets
            }
            oversLimit = null; // No over limit in wickets-based mode
        }
    }

    public boolean isOversBased() {
        return formatType == FormatType.OVERS;
    }

    public boolean isWicketsBased() {
        return formatType == FormatType.WICKETS;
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
