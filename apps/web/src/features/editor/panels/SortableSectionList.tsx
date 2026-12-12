import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Section } from '@resume-builder/core';
import { GripVertical } from 'lucide-react';
import type { ReactNode } from 'react';

import { cx } from '../../../shared/ui/index.ts';
import { useEditor } from '../state/editor-context.ts';
import { sectionDropCommand } from './section-drop.ts';

export interface SortableSectionListProps {
  /** The row content for a section; the drag handle is added in front of it. */
  renderSection: (section: Section) => ReactNode;
}

/**
 * The sections, reorderable by dragging their handle, or with the keyboard: focus
 * the handle, press Space, move with the arrow keys, press Space again.
 * A drop runs a MoveSectionCommand, so it can be undone.
 */
export function SortableSectionList({ renderSection }: SortableSectionListProps) {
  const { document, execute } = useEditor();
  const sensors = useSensors(
    // A small distance, so a click on the handle doesn't start a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const titleOf = (id: string | number | undefined) =>
    document.sections.find((section) => section.id === id)?.title ?? 'section';
  const positionOf = (id: string | number) =>
    document.sections.findIndex((section) => section.id === id) + 1;

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${titleOf(active.id)} is at position ${positionOf(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} moved to position ${positionOf(over.id)}.`
        : `${titleOf(active.id)} dropped.`,
    onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const command = sectionDropCommand(document, String(active.id), over?.id.toString());
    if (command) {
      execute(command);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{ announcements }}
      onDragEnd={onDragEnd}
    >
      <SortableContext
        items={document.sections.map((section) => section.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="flex flex-col gap-1">
          {document.sections.map((section) => (
            <SortableSection key={section.id} section={section}>
              {renderSection(section)}
            </SortableSection>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableSection({ section, children }: { section: Section; children: ReactNode }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx(
        'flex items-center gap-1 rounded-control bg-paper',
        isDragging && 'relative z-10 shadow-float',
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        aria-label={`Reorder ${section.title}`}
        className="cursor-grab touch-none rounded-control p-1 text-ink-muted hover:bg-ink/5 hover:text-ink active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={16} strokeWidth={1.5} aria-hidden />
      </button>
      {children}
    </li>
  );
}
