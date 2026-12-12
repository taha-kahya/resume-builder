import { Sheet } from '../../shared/ui/index.ts';
import { EditorTopBar } from './EditorTopBar.tsx';
import { useEditor } from './state/editor-context.ts';

/** Top bar, then the rail, the form panel and the desk with the sheet. */
export function EditorLayout() {
  const { document } = useEditor();

  return (
    <div className="flex h-screen flex-col">
      <EditorTopBar />
      <div className="grid min-h-0 flex-1 grid-cols-[14rem_minmax(20rem,28rem)_1fr]">
        <nav aria-label="Sections" className="overflow-y-auto border-r border-rule bg-paper p-3">
          <ul className="flex flex-col gap-1">
            {document.sections.map((section) => (
              <li key={section.id} className="truncate rounded-control px-3 py-1.5">
                {section.title}
              </li>
            ))}
          </ul>
        </nav>
        <section aria-label="Edit" className="overflow-y-auto border-r border-rule p-6" />
        <section aria-label="Preview" className="overflow-y-auto bg-desk p-10">
          <Sheet className="mx-auto max-w-xl" />
        </section>
      </div>
    </div>
  );
}
