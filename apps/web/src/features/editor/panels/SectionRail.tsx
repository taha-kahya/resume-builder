import { SetSectionVisibilityCommand, type Section } from '@resume-builder/core';
import { Eye, EyeOff } from 'lucide-react';

import { cx, IconButton } from '../../../shared/ui/index.ts';
import { useEditor } from '../state/editor-context.ts';
import { useFindings } from '../validation/findings-context.ts';
import { markedParts } from '../validation/marked-parts.ts';
import type { EditorSelection } from './selection.ts';
import { SortableSectionList } from './SortableSectionList.tsx';

export interface SectionRailProps {
  selection: EditorSelection;
  onSelect: (selection: EditorSelection) => void;
}

/** The application, personal details, design, history and the sections in CV order; pick one. */
export function SectionRail({ selection, onSelect }: SectionRailProps) {
  const { document, execute } = useEditor();
  const marked = markedParts(useFindings());
  const toggle = (section: Section) => {
    execute(
      SetSectionVisibilityCommand.create(document, {
        sectionId: section.id,
        visible: !section.visible,
      }),
    );
  };

  return (
    <nav
      aria-label="Sections"
      className="flex flex-col gap-1 overflow-y-auto border-r border-rule bg-paper p-3"
    >
      <RailItem
        label="Application"
        selected={selection.kind === 'application'}
        onSelect={() => {
          onSelect({ kind: 'application' });
        }}
      />
      <RailItem
        label="Personal details"
        marked={marked.personal}
        selected={selection.kind === 'personal'}
        onSelect={() => {
          onSelect({ kind: 'personal' });
        }}
      />
      <RailItem
        label="Design"
        selected={selection.kind === 'design'}
        onSelect={() => {
          onSelect({ kind: 'design' });
        }}
      />
      <RailItem
        label="History"
        selected={selection.kind === 'history'}
        onSelect={() => {
          onSelect({ kind: 'history' });
        }}
      />
      <div className="my-2 h-px bg-rule" />
      <SortableSectionList
        renderSection={(section) => (
          <>
            <RailItem
              label={section.title || 'Untitled section'}
              muted={!section.visible}
              marked={marked.sections.has(section.id)}
              selected={selection.kind === 'section' && selection.sectionId === section.id}
              onSelect={() => {
                onSelect({ kind: 'section', sectionId: section.id });
              }}
            />
            <IconButton
              label={`${section.visible ? 'Hide' : 'Show'} ${section.title}`}
              onClick={() => {
                toggle(section);
              }}
            >
              {section.visible ? (
                <Eye size={16} strokeWidth={1.5} aria-hidden />
              ) : (
                <EyeOff size={16} strokeWidth={1.5} aria-hidden />
              )}
            </IconButton>
          </>
        )}
      />
    </nav>
  );
}

interface RailItemProps {
  label: string;
  selected: boolean;
  muted?: boolean;
  /** Has validation findings: shows a proofreader's mark. */
  marked?: boolean;
  onSelect: () => void;
}

function RailItem({ label, selected, muted = false, marked = false, onSelect }: RailItemProps) {
  return (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      onClick={onSelect}
      className={cx(
        'flex w-full min-w-0 items-center gap-2 rounded-control px-3 py-1.5 text-left transition-colors',
        selected ? 'bg-accent-soft font-medium text-accent' : 'hover:bg-ink/5',
        muted && 'text-ink-muted line-through decoration-rule',
      )}
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {/* The findings panel lists the problems; the mark only points at where they are. */}
      {marked && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-mark" />}
    </button>
  );
}
