import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import type { ReactNode } from 'react';
import ToolClient from '@/app/tool-client';
import ToolClientWrapper from '@/app/tool-client-wrapper';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="dynamic-tool-client">dynamic-tool-client</div>,
}));

const mockSetData = vi.fn();
const mockToast = vi.fn();
const mockHandleExport = vi.fn();
const mockImport = vi.fn();
const mockToolbarActions = { canUndo: true, canRedo: true, onUndo: vi.fn(), onRedo: vi.fn() };

const MOCK_STATE = {
  json: '{"a":1}',
  rootName: 'Root',
  rootKind: 'interface',
  readonlyMode: 'none',
  nullable: false,
  history: [],
};

vi.mock('@itsjust/core', () => ({
  ToolShell: ({ toolbar, sidebar, canvas, statusBar }: Record<string, unknown>) => (
    <div>
      <div>{toolbar as ReactNode}</div>
      <div>{sidebar as ReactNode}</div>
      <div>{canvas as ReactNode}</div>
      <div>{statusBar as ReactNode}</div>
    </div>
  ),
  ImportExport: ({ onShare }: { onShare?: () => void }) => (
    <button type="button" onClick={onShare}>
      trigger-share
    </button>
  ),
  useTool: () => ({
    state: {
      data: { ...MOCK_STATE },
      setData: mockSetData,
      isDirty: false,
      lastSaved: 'just now',
    },
    toast: mockToast,
    supportedFormats: ['json'],
    handleExport: mockHandleExport,
    importFromFile: mockImport,
    isImporting: false,
    toolbarActions: mockToolbarActions,
  }),
}));

vi.mock('@/tool', () => ({
  toolConfig: {
    id: 'json-to-typescript-interface',
    name: 'JSON to TypeScript Interface',
    version: '1.0.0',
    features: { sidebar: true },
    theme: { brand: 'JSON to TypeScript Interface' },
  },
  templateBaseVersion: '1.4.0',
  Canvas: ({ state }: { state: Record<string, unknown> }) => (
    <div>canvas:{String(state.rootKind)}</div>
  ),
  Toolbar: () => <div>toolbar</div>,
  Sidebar: () => <div>sidebar</div>,
  summaryText: () => 'summary',
}));

vi.mock('@/tool/summary', () => ({
  generatedCode: () => 'export interface Root {\n  a: number;\n}\n',
  summaryText: () => 'summary',
}));

vi.mock('@/tool/tool-definition', () => ({
  jsonToTypeScriptInterfaceTool: {
    serialize: (state: unknown) => JSON.stringify(state),
    deserialize: () => ({ success: true, data: { ...MOCK_STATE } }),
  },
}));

describe('app client and help page', () => {
  beforeEach(() => {
    cleanup();
    mockSetData.mockReset();
    mockToast.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    Object.defineProperty(navigator, 'share', {
      writable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    window.history.replaceState(null, '', 'http://localhost:3000/');
  });

  it('renders dynamic tool client wrapper', () => {
    render(<ToolClientWrapper />);
    expect(screen.getByTestId('dynamic-tool-client')).toBeInTheDocument();
  });

  it('handles share flow in tool client', async () => {
    render(<ToolClient />);

    expect(screen.getByText('toolbar')).toBeInTheDocument();
    fireEvent.click(screen.getByText('trigger-share'));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockToast).toHaveBeenCalled();
  });

  it('toggles root kind with the I shortcut', () => {
    render(<ToolClient />);

    fireEvent.keyDown(window, { key: 'i' });

    expect(mockSetData).toHaveBeenCalledWith({ ...MOCK_STATE, rootKind: 'type' });
    expect(mockToast).toHaveBeenCalledWith('Root style: type', 'success');
  });

  it('toggles readonly with the R shortcut', () => {
    render(<ToolClient />);

    fireEvent.keyDown(window, { key: 'r' });

    expect(mockSetData).toHaveBeenCalledWith({ ...MOCK_STATE, readonlyMode: 'all' });
    expect(mockToast).toHaveBeenCalledWith('Readonly: on', 'success');
  });

  it('copies the generated code with the C shortcut', async () => {
    render(<ToolClient />);

    fireEvent.keyDown(window, { key: 'c' });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      'export interface Root {\n  a: number;\n}\n'
    );
    expect(mockToast).toHaveBeenCalledWith('TypeScript copied to clipboard', 'success');
  });

  it('ignores shortcuts while typing in a text field', () => {
    render(<ToolClient />);
    const input = document.createElement('input');
    document.body.appendChild(input);

    fireEvent.keyDown(input, { key: 'i' });

    expect(mockSetData).not.toHaveBeenCalled();
    input.remove();
  });
});
