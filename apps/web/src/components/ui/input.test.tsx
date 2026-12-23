import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { Input } from './input.tsx';

it('shows and hides a typed password, and hides it when the form is sent (T-205)', async () => {
  const user = userEvent.setup();
  render(
    <form onSubmit={(e) => e.preventDefault()}>
      <Input type="password" aria-label="Password" />
      <button type="submit">Send</button>
    </form>,
  );
  const field = screen.getByLabelText('Password');
  await user.type(field, 'Palm-2026');
  expect(field).toHaveAttribute('type', 'password');
  await user.click(screen.getByRole('button', { name: 'Show what is typed' }));
  expect(field).toHaveAttribute('type', 'text');
  expect(field).toHaveValue('Palm-2026');
  await user.click(screen.getByRole('button', { name: 'Hide what is typed' }));
  expect(field).toHaveAttribute('type', 'password');
  await user.click(screen.getByRole('button', { name: 'Show what is typed' }));
  await user.click(screen.getByRole('button', { name: 'Send' }));
  expect(field).toHaveAttribute('type', 'password');
});
