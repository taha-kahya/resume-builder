import { renderHook, waitFor } from '@testing-library/react';
import type { RenderTree } from '@resume-builder/core';
import { aDocumentContent, aSummarySection } from '@resume-builder/core/testing';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import {
  RenderingServicesContext,
  type RenderingServices,
} from '../../rendering/rendering-services.ts';
import { usePreviewPdf } from './use-preview-pdf.ts';

/** A renderer whose renders finish only when the test says so, in any order. */
function controlledServices() {
  const pending: { tree: RenderTree; finish: () => void }[] = [];
  const services: RenderingServices = {
    loadRenderer: () =>
      Promise.resolve({
        toView: () => null,
        toPdf: (tree) =>
          new Promise<Blob>((resolve) => {
            pending.push({
              tree,
              finish: () => {
                resolve(new Blob([JSON.stringify(tree)]));
              },
            });
          }),
      }),
    openPdf: () => Promise.reject(new Error('not used')),
  };
  return { services, pending };
}

const withSummary = (text: string) => aDocumentContent({ sections: [aSummarySection({ text })] });

describe('usePreviewPdf', () => {
  it('throws away a render that finishes after a newer one has started', async () => {
    const { services, pending } = controlledServices();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <RenderingServicesContext value={services}>{children}</RenderingServicesContext>
    );
    const { result, rerender } = renderHook(({ content }) => usePreviewPdf(content), {
      wrapper,
      initialProps: { content: withSummary('old') },
    });
    await waitFor(() => {
      expect(pending).toHaveLength(1);
    });

    rerender({ content: withSummary('new') });
    await waitFor(() => {
      expect(pending).toHaveLength(2);
    });
    pending[1]?.finish();
    await waitFor(() => {
      expect(result.current.updating).toBe(false);
    });
    const newest = result.current.pdf;
    pending[0]?.finish();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(result.current.pdf).toBe(newest);
    expect(await newest?.text()).toContain('new');
  });
});
