import { VueDraggable, type UseDraggableOptions } from 'vue-draggable-plus';

type Props<T> = UseDraggableOptions<T> & {
    modelValue: T[];
    'onUpdate:modelValue'?: (list: T[]) => void;
    target?: string;
};

type Sortable = new <T>(props: Props<T>) => { $props: Props<T>; $slots: { default?: () => unknown } };

export const SortableList = VueDraggable as Sortable;
