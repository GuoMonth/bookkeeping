import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthPage } from './AuthPage';

describe('AuthPage', () => {
  it('renders login form by default', () => {
    render(
      <AuthPage
        mode="login"
        onSubmit={vi.fn()}
        error={null}
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: '登录' })).toBeDefined();
    expect(screen.getByLabelText('用户名')).toBeDefined();
    expect(screen.getByLabelText('密码')).toBeDefined();
    expect(screen.getByRole('button', { name: '登录' })).toBeDefined();
  });

  it('renders register form', () => {
    render(
      <AuthPage
        mode="register"
        onSubmit={vi.fn()}
        error={null}
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: '注册' })).toBeDefined();
    expect(screen.getByRole('button', { name: '注册' })).toBeDefined();
  });

  it('calls onSubmit with credentials', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <AuthPage
        mode="login"
        onSubmit={onSubmit}
        error={null}
        onSwitch={vi.fn()}
      />,
    );

    await userEvent.type(screen.getByLabelText('用户名'), 'alice');
    await userEvent.type(screen.getByLabelText('密码'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: '登录' }));

    expect(onSubmit).toHaveBeenCalledWith('alice', 'password123');
  });

  it('displays error message', () => {
    render(
      <AuthPage
        mode="login"
        onSubmit={vi.fn()}
        error="用户名或密码错误"
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.getByText('用户名或密码错误')).toBeDefined();
  });
});
