import type { HTMLAttributes } from 'vue';

declare module 'vue' {
    interface ComponentCustomProps {
        title?: HTMLAttributes['title'];
        onFocusin?: HTMLAttributes['onFocusin'];
        onMousedown?: HTMLAttributes['onMousedown'];
        onPointerdown?: HTMLAttributes['onPointerdown'];
        onKeydown?: HTMLAttributes['onKeydown'];
        lang?: HTMLAttributes['lang'];
    }
}
