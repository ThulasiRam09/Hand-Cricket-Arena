package com.handcricket.arena.game;

public class InningsState {
    private int inningsNumber;
    private int totalRuns;
    private int wicketsLost;
    private int ballsFaced;
    private Integer targetRuns;
    private InningsStatus status;
    private String completionReason;

    public InningsState() {
        this.inningsNumber = 1;
        this.totalRuns = 0;
        this.wicketsLost = 0;
        this.ballsFaced = 0;
        this.targetRuns = null;
        this.status = InningsStatus.NOT_STARTED;
    }

    public InningsState(int inningsNumber, Integer targetRuns) {
        this.inningsNumber = inningsNumber;
        this.totalRuns = 0;
        this.wicketsLost = 0;
        this.ballsFaced = 0;
        this.targetRuns = targetRuns;
        this.status = InningsStatus.IN_PROGRESS;
    }

    public InningsState(int inningsNumber, int totalRuns, int wicketsLost, int ballsFaced, Integer targetRuns, InningsStatus status, String completionReason) {
        this.inningsNumber = inningsNumber;
        this.totalRuns = totalRuns;
        this.wicketsLost = wicketsLost;
        this.ballsFaced = ballsFaced;
        this.targetRuns = targetRuns;
        this.status = status;
        this.completionReason = completionReason;
    }

    public int getInningsNumber() {
        return inningsNumber;
    }

    public void setInningsNumber(int inningsNumber) {
        this.inningsNumber = inningsNumber;
    }

    public int getTotalRuns() {
        return totalRuns;
    }

    public void setTotalRuns(int totalRuns) {
        this.totalRuns = totalRuns;
    }

    public void addRuns(int runs) {
        this.totalRuns += runs;
    }

    public int getWicketsLost() {
        return wicketsLost;
    }

    public void setWicketsLost(int wicketsLost) {
        this.wicketsLost = wicketsLost;
    }

    public void incrementWickets() {
        this.wicketsLost++;
    }

    public int getBallsFaced() {
        return ballsFaced;
    }

    public void setBallsFaced(int ballsFaced) {
        this.ballsFaced = ballsFaced;
    }

    public void incrementBalls() {
        this.ballsFaced++;
    }

    public Integer getTargetRuns() {
        return targetRuns;
    }

    public void setTargetRuns(Integer targetRuns) {
        this.targetRuns = targetRuns;
    }

    public InningsStatus getStatus() {
        return status;
    }

    public void setStatus(InningsStatus status) {
        this.status = status;
    }

    public String getCompletionReason() {
        return completionReason;
    }

    public void setCompletionReason(String completionReason) {
        this.completionReason = completionReason;
    }

    public String getOversNotation() {
        return CricketNotationHelper.toOversNotation(this.ballsFaced);
    }
}
