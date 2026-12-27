import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Keypad from '../components/Keypad';

describe('Keypad', () => {
  it('renders 10 buttons (1 to 10) and invokes onSelectNumber on click', () => {
    const onSelect = vi.fn();
    render(<Keypad onSelectNumber={onSelect} role="BATTING" />);

    for (let i = 1; i <= 10; i++) {
      expect(screen.getByRole('button', { name: `Select number ${i}` })).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole('button', { name: 'Select number 7' }));
    expect(onSelect).toHaveBeenCalledWith(7);
  });

  it('supports keyboard shortcuts 1-9 and 0 for 10', () => {
    const onSelect = vi.fn();
    render(<Keypad onSelectNumber={onSelect} role="BOWLING" />);
    fireEvent.keyDown(window, { key: '0' });
    expect(onSelect).toHaveBeenCalledWith(10);
  });

  it('disables all buttons when locked', () => {
    const onSelect = vi.fn();
    render(<Keypad onSelectNumber={onSelect} locked role="BATTING" />);
    const btn = screen.getByRole('button', { name: 'Select number 4' });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
