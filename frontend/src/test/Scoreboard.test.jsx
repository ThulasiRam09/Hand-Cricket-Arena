import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Scoreboard from '../components/Scoreboard';

describe('Scoreboard', () => {
  it('displays score, overs notation, and chase target banner in innings 2', () => {
    const matchState = {
      formatType: 'OVERS',
      oversLimit: 5,
      wicketsLimit: 10,
      currentInnings: 2,
      targetRuns: 68,
      runsNeeded: 26,
      ballsRemaining: 12,
      innings: [
        {
          inningsNumber: 2,
          totalRuns: 42,
          wicketsLost: 2,
          ballsFaced: 18,
          oversNotation: '3.0',
          battingPlayerName: 'Alice',
          bowlingPlayerName: 'Bob',
        },
      ],
    };

    render(<Scoreboard matchState={matchState} deliveries={[]} />);
    expect(screen.getAllByText('42').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('3.0')).toBeInTheDocument();
    expect(screen.getByText('68')).toBeInTheDocument();
    expect(screen.getByText('26')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });
});
