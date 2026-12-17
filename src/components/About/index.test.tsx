import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import About from '.';

vi.mock('@/containers/Layout', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('About', () => {
  it('explains the app and links to the start page', () => {
    render(
      <MemoryRouter>
        <About />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Why it exists' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Create a table' }).getAttribute('href')).toBe('/');
  });
});
