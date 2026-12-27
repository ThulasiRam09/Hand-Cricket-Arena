import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ExitMatchModal from '../components/ExitMatchModal';

describe('ExitMatchModal', () => {
  it('displays forfeit warning, live score, and handles resume / confirm actions', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ExitMatchModal
        isOpen={true}
        onClose={onClose}
        onConfirmExit={onConfirm}
        currentScore="42/2 (3.4 ov)"
        opponentName="Arena AI"
      />
    );

    expect(screen.getByText(/Exit The Game\?/i)).toBeInTheDocument();
    expect(screen.getByText(/forfeit the match/i)).toBeInTheDocument();
    expect(screen.getByText(/42\/2 \(3.4 ov\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Stay & Resume Match/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Forfeit & Exit/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
