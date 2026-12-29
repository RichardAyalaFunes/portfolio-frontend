export interface VisualLessons {
    /** Shows one view: 'library', 'path', 'remember' or a lesson id. Unknown ids show the library. */
    open: (id: string) => void;
    destroy: () => void;
}

export interface MountOptions {
    /** Called with an in-site path when a link inside the lessons is followed. */
    navigate: (path: string) => void;
    toTop: () => void;
}

export function mount(root: ShadowRoot, options: MountOptions): VisualLessons;
