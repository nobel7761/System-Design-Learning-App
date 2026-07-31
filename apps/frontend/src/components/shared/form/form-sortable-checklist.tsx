"use client";

import { useController, useFormContext } from "react-hook-form";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FormField } from "./form-field";
import { cn } from "./utils";

/** One entry in a FormSortableChecklist field value — order in the array IS the display order. */
export type SortableChecklistItem = {
  value: string;
  checked: boolean;
};

type FormSortableChecklistProps = {
  name: string;
  label: string;
  options: { label: string; value: string }[];
  required?: boolean;
  hint?: string;
  className?: string;
};

function SortableRow({
  id,
  label,
  checked,
  onToggle,
}: {
  id: string;
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-white/80 p-3 shadow-xs transition-colors",
        checked ? "border-slate-200" : "border-slate-100 opacity-60",
        isDragging && "z-10 shadow-md",
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none rounded p-1 text-lg leading-none text-slate-400 hover:text-slate-600 active:cursor-grabbing"
        aria-label={`Reorder ${label}`}
      >
        ⠿
      </button>
      <label className="flex flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="h-4 w-4 rounded border-slate-300 text-(--primary-main) focus:ring-(--primary-ring)"
        />
        <span className="text-sm font-medium text-slate-800">{label}</span>
      </label>
    </div>
  );
}

/**
 * Reorderable checklist: drag rows (via the ⠿ handle) to change their order,
 * check/uncheck to include/exclude. The field value's array order IS the
 * order it's saved in — consumers read that order back as the display order.
 */
export function FormSortableChecklist({
  name,
  label,
  options,
  required,
  hint,
  className,
}: FormSortableChecklistProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control });
  const items: SortableChecklistItem[] = Array.isArray(field.value)
    ? field.value
    : [];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const labelByValue = new Map(options.map((o) => [o.value, o.label]));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.value === active.id);
    const newIndex = items.findIndex((i) => i.value === over.id);
    field.onChange(arrayMove(items, oldIndex, newIndex));
  }

  function toggle(value: string) {
    field.onChange(
      items.map((i) => (i.value === value ? { ...i, checked: !i.checked } : i)),
    );
  }

  return (
    <FormField
      label={label}
      required={required}
      hint={hint}
      error={fieldState.error?.message}
      className={className}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={items.map((i) => i.value)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {items.map((item) => (
              <SortableRow
                key={item.value}
                id={item.value}
                label={labelByValue.get(item.value) ?? item.value}
                checked={item.checked}
                onToggle={() => toggle(item.value)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </FormField>
  );
}
