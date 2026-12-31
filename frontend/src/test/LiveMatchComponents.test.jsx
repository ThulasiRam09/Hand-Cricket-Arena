import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import DeliveryReveal from '../components/DeliveryReveal';
import AuthChoiceModal from '../components/AuthChoiceModal';
import LastBallBanner from '../components/LastBallBanner';
import MilestoneCelebration from '../components/MilestoneCelebration';
import WicketCelebration from '../components/WicketCelebration';
import OverCompletionAnimation from '../components/OverCompletionAnimation';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ continueAsGuest: vi.fn() }),
}));

vi.mock('../components/CricketLottie', () => ({
  default: () => <div data-testid="lottie-mock" />,
}));

vi.mock('canvas-confetti', () => ({
  default: vi.fn(),
}));

describe('Live Match Broadcast Components', () => {
  it('DeliveryReveal displays both Batter and Bowler numbers, wicket state, and clickable recent ball details', () => {
    const deliveries = [
      { deliveryNumber: 1, batterNumber: 7, opponentNumber: 3, runsScored: 7, isWicket: false, commentary: 'Big 7!' },
      { deliveryNumber: 2, batterNumber: 5, opponentNumber: 5, runsScored: 0, isWicket: true, commentary: 'Timber!' },
    ];
    render(
      <DeliveryReveal
        latestDelivery={deliveries[0]}
        deliveries={deliveries}
        role="BATTING"
        isMultiplayer={false}
      />
    );
    expect(screen.getAllByText('7').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/NOT OUT/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Ball 2: Wicket' }));
    expect(screen.getByText('Timber!')).toBeInTheDocument();
  });

  it('DeliveryReveal hides opponent choice while waiting in multiplayer', () => {
    render(
      <DeliveryReveal
        latestDelivery={null}
        deliveries={[]}
        role="BATTING"
        isMultiplayer
        moveLocked
        myLockedNumber={7}
      />
    );
    expect(screen.getByText('Waiting for opponent...')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('DeliveryReveal prompts player clearly when opponent has locked in a secret number', () => {
    render(
      <DeliveryReveal
        latestDelivery={null}
        deliveries={[]}
        role="BOWLING"
        isMultiplayer
        moveLocked={false}
        opponentLocked
        opponentName="Virat"
      />
    );
    expect(screen.getByText(/Virat has chosen \(bat\)!/i)).toBeInTheDocument();
    expect(screen.getByText(/Virat locked their bat number!/i)).toBeInTheDocument();
  });

  it('DeliveryReveal renders mutual live turn status pills while choosing', () => {
    render(
      <DeliveryReveal
        latestDelivery={null}
        deliveries={[]}
        role="BATTING"
        isMultiplayer
        moveLocked={false}
        opponentLocked={false}
        opponentName="Rohit"
      />
    );
    expect(screen.getByText(/Your turn — pick a number to bat/i)).toBeInTheDocument();
    expect(screen.getByText(/Rohit is choosing to bowl/i)).toBeInTheDocument();
  });

  it('AuthChoiceModal disables guest play for Friends Arena but allows it for AI Arena', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AuthChoiceModal isOpen onClose={vi.fn()} targetMode="MULTIPLAYER" />
      </MemoryRouter>
    );
    expect(screen.getByText(/Account Required for Friends Arena/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Play Now/i })).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <AuthChoiceModal isOpen onClose={vi.fn()} targetMode="COMPUTER" />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: /Play Now/i })).toBeInTheDocument();
  });

  it('LastBallBanner renders FINAL BALL OF THE INNINGS! and FINAL BALL OF THE OVER!', () => {
    const { rerender } = render(
      <LastBallBanner
        notifications={[{ type: 'LAST_BALL_OF_INNINGS', severity: 'CRITICAL', title: 'FINAL BALL OF THE INNINGS!', message: 'Make it count!' }]}
      />
    );
    expect(screen.getByText('FINAL BALL OF THE INNINGS!')).toBeInTheDocument();

    rerender(
      <LastBallBanner
        notifications={[{ type: 'LAST_BALL_OF_OVER', severity: 'HIGH', title: 'FINAL BALL OF THE OVER!', message: 'One ball left.' }]}
      />
    );
    expect(screen.getByText('FINAL BALL OF THE OVER!')).toBeInTheDocument();
  });

  it('MilestoneCelebration triggers HALF CENTURY and CENTURY once per unique key', async () => {
    const ms50 = { inningsNumber: 1, matchPlayerId: 10, playerName: 'Thulasi', milestoneRuns: 50, tier: 'HALF_CENTURY', ballsAtMilestone: 12 };
    const { rerender } = render(<MilestoneCelebration milestone={ms50} matchId={1} />);
    expect(screen.getByText('HALF CENTURY!')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close celebration' }));
    await waitFor(() => {
      expect(screen.queryByText('HALF CENTURY!')).not.toBeInTheDocument();
    });
    // Re-rendering identical milestone does NOT trigger it again
    rerender(<MilestoneCelebration milestone={{ ...ms50 }} matchId={1} />);
    expect(screen.queryByText('HALF CENTURY!')).not.toBeInTheDocument();

    const ms100 = { inningsNumber: 1, matchPlayerId: 10, playerName: 'Thulasi', milestoneRuns: 100, tier: 'CENTURY', ballsAtMilestone: 20 };
    rerender(<MilestoneCelebration milestone={ms100} matchId={1} />);
    expect(await screen.findByText('CENTURY!')).toBeInTheDocument();
  });

  it('DeliveryReveal keeps Batter status on left and Bowler status on right when user is bowling', () => {
    render(
      <DeliveryReveal
        latestDelivery={null}
        deliveries={[]}
        role="BOWLING"
        isMultiplayer
        moveLocked={false}
        opponentLocked
        myName="Bumrah"
        opponentName="Virat"
      />
    );
    expect(screen.getByTestId('batter-status-left')).toHaveTextContent(/Virat has chosen \(bat\)!/i);
    expect(screen.getByTestId('bowler-status-right')).toHaveTextContent(/Your turn — pick a number to bowl/i);
  });

  it('WicketCelebration triggers animated shattered stumps & matched number once per wicket delivery', async () => {
    const wicketDel = { deliveryNumber: 4, batterNumber: 6, opponentNumber: 6, runsScored: 0, isWicket: true, commentary: 'Clean bowled!' };
    const { rerender } = render(
      <WicketCelebration
        delivery={wicketDel}
        matchId={77}
        inningsNumber={1}
        batterName="Rohit"
        bowlerName="Starc"
      />
    );
    expect(screen.getByText('WICKET! OUT!')).toBeInTheDocument();
    expect(screen.getAllByText('MATCHED!').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close wicket overlay' }));
    await waitFor(() => {
      expect(screen.queryByText('WICKET! OUT!')).not.toBeInTheDocument();
    });

    rerender(
      <WicketCelebration
        delivery={{ ...wicketDel }}
        matchId={77}
        inningsNumber={1}
        batterName="Rohit"
        bowlerName="Starc"
      />
    );
    expect(screen.queryByText('WICKET! OUT!')).not.toBeInTheDocument();
  });

  it('OverCompletionAnimation shows over number, runs, wickets, and 6 ball chips', () => {
    const over = { overNumber: 3, runsInOver: 12, wicketsInOver: 1, ballsInOver: 6, balls: ['1', '4', 'W', '2', '3', '2'], nextOverNumber: 4 };
    render(<OverCompletionAnimation overSummary={over} onDismiss={() => {}} />);
    expect(screen.getByText('OVER 3 COMPLETED')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('W')).toBeInTheDocument();
    expect(screen.getByText(/Next: Over 4/)).toBeInTheDocument();
  });
});
