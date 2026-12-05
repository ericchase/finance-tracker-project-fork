type ArrayMaybe<T> = T[] | globalThis.ArrayLike<T> | T;
type CamelCaseToKebabCase<S extends string> = S extends `${infer T}${infer U}` ? `${T extends Capitalize<T> ? '-' : ''}${Uncapitalize<T>}${CamelCaseToKebabCase<U>}` : S;
type Constructor<T> = abstract new (...args: any) => globalThis.NonNullable<T>;
type Maybe<T> = (any extends T ? never : T) | undefined | null;
type Optional<T> = (any extends T ? never : T) | undefined;
type PromiseMaybe<T> = globalThis.Promise<T> | globalThis.PromiseLike<T> | T;
type Recursive<K extends string | symbol, V> = {
    [P in K]?: V | Recursive<K, V>;
};
declare namespace Core {
    namespace DOM {
        type EventMapTable = [
            [
                Window,
                WindowEventMap
            ],
            [
                Window & typeof globalThis,
                WindowEventMap
            ],
            [
                Window & typeof globalThis,
                WindowEventMap
            ],
            [
                Document,
                DocumentEventMap
            ],
            [
                Document & typeof globalThis,
                DocumentEventMap
            ],
            [
                Document,
                DocumentEventMap
            ],
            [
                MediaQueryList,
                MediaQueryListEventMap
            ]
        ];
        type EventMapHelperLookUp<T> = Extract<EventMapTable[number], [T, any]>[1];
        type EventMapHelperLookUpOrDefault<T> = [T] extends [never] ? HTMLElementEventMap : T;
        type EventMapLookUp<T> = EventMapHelperLookUpOrDefault<EventMapHelperLookUp<T>>;
        type EventListenerCallback<T extends {
            addEventListener: Function;
            removeEventListener: Function;
        }, K extends keyof EventMapLookUp<T>> = (event: EventMapLookUp<T>[K]) => void;
        type EventPubSubCallback<T extends {
            addEventListener: Function;
            removeEventListener: Function;
        }, K extends keyof EventMapLookUp<T>> = (event: EventMapLookUp<T>[K], unsubscribe: () => void) => void;
        interface EventListener<T extends {
            addEventListener: Function;
            removeEventListener: Function;
        }, K extends keyof Core.DOM.EventMapLookUp<T>> {
            $$: {
                attached: boolean;
                capture: boolean;
                handler: Optional<Core.DOM.EventListenerCallback<T, K>>;
                passive: boolean;
                target_ref: WeakRef<T>;
                type: K;
            };
            /**
             *  Calls {@link detach}, then sets the managed {@link handler} to the new one
             *  provided.
             *
             *  Remember to call {@link attach} afterwards, as the new handler will not be
             *  attached automatically.
             */
            set_handler: (handler: Optional<Core.DOM.EventListenerCallback<T, K>>) => Core.DOM.EventListener<T, K>;
            /**
             *  Adds the managed {@link handler} to the event {@link target_ref} via
             *  {@link addEventListener} if {@link attached} is `false`, then sets
             *  {@link attached} to `true`.
             *
             *  Does nothing if {@link attached} is already `true`.
             */
            attach: () => Core.DOM.EventListener<T, K>;
            /**
             *  Removes the managed {@link handler} from the event {@link target_ref} via
             *  {@link removeEventListener} if {@link attached} is `true`, then sets
             *  {@link attached} to `false`.
             *
             *  Does nothing if {@link attached} is already `false`.
             */
            detach: () => Core.DOM.EventListener<T, K>;
        }
        interface EventPubSub<T extends {
            addEventListener: Function;
            removeEventListener: Function;
        }, K extends keyof Core.DOM.EventMapLookUp<T>> {
            $$: {
                listener: Core.DOM.EventListener<T, K>;
                subscription_set: Set<Core.DOM.EventPubSubCallback<T, K>>;
            };
            /**
             *  Calls the {@link attach} method of the managed {@link Core.DOM.EventListener}
             */
            attach: () => Core.DOM.EventPubSub<T, K>;
            /**
             *  Calls the {@link detach} method of the managed {@link Core.DOM.EventListener}
             */
            detach: () => Core.DOM.EventPubSub<T, K>;
            /**
             *  Adds {@link callback} to `this.$$.subscription_set`
             */
            subscribe: (callback: Core.DOM.EventPubSubCallback<T, K>) => () => void;
        }
        type MutationObserverCallback = (mutations: globalThis.MutationRecord[], unsubscribe: () => void) => void;
        interface MutationObserver {
            $$: {
                callback_set: Set<Core.DOM.MutationObserverCallback>;
                is_connected: boolean;
                observer: globalThis.MutationObserver;
                options: globalThis.MutationObserverInit;
                target: WeakRef<Node>;
            };
            connect: () => this;
            disconnect: () => this;
            /**
             *  A situational utility method that calls each subscribed callback with a mocked
             *  {@link MutationRecord} appropriate for the supplied observer options.
             */
            invoke: () => this;
            /**
             *  Unsubscribe all subscriptions and disconnect the observer.
             */
            release: () => this;
            /**
             *  @param auto_connect [default: `true`]
             *  Connect the observer if not yet connected.
             */
            subscribe: (callback: Core.DOM.MutationObserverCallback, auto_connect?: boolean) => () => void;
            /**
             *  @param auto_disconnect [default: `true`]
             *  Disconnect the observer if this is the last subscription being removed.
             */
            unsubscribe: (callback: Core.DOM.MutationObserverCallback, auto_disconnect?: boolean) => this;
        }
    }
    namespace Memory {
        interface RegistryMetaData {
            creation_time: number;
            deletion_time: number;
            id: number;
            options: {
                callback?: () => void;
                tag?: string;
            };
            type: Core.Memory.RegistryType;
        }
        type RegistryType = 'component' | 'listener' | 'observer' | 'other';
    }
    namespace OEM {
        type Model<U extends Record<string, Core.OEM.Node<any, {}>>> = {
            $$: Core.OEM.ModelProps;
        } & U;
        type Node<T extends Element, U extends Optional<Record<string, Core.OEM.Node<any, {}>>>> = keyof U extends undefined ? {
            $$: Core.OEM.NodeProps<T>;
        } : {
            $$: Core.OEM.NodeProps<T>;
        } & U;
        interface ModelProps {
            observer_set: Set<Core.DOM.MutationObserver>;
            release: () => void;
        }
        interface NodeProps<T extends Element> {
            callback_set: Set<(ref: WeakRef<T>, unsubscribe: () => void) => void>;
            children: Optional<Record<string, Core.OEM.Node<Element, {}>>>;
            element_set: Set<WeakRef<T>>;
            element_weakset: WeakSet<T>;
            name: string;
            node_constructor: Constructor<T>;
            node_selector: string;
            observer_set: Set<Core.DOM.MutationObserver>;
            oem: Core.OEM.Model<Record<string, Core.OEM.Node<Element, {}>>>;
            parent: Optional<Core.OEM.Node<Element, {}>>;
            path: string;
            release: () => void;
            subscribe: (callback: (ref: WeakRef<T>, unsubscribe: () => void) => void) => () => void;
        }
    }
    namespace Promise {
        interface Deferred<T> {
            promise: globalThis.Promise<T>;
            reject: (reason?: any) => void;
            resolve: (value: T | globalThis.PromiseLike<T>) => void;
        }
    }
    namespace Utility {
        type PrimitiveMap = {
            bigint: bigint;
            boolean: boolean;
            function: Function;
            number: number;
            object: object | null;
            string: string;
            symbol: symbol;
            undefined: undefined;
        };
        type PubSubCallback<T extends Record<string, {
            data?: any;
        }>> = (event: {
            type: keyof T;
            data?: any;
        }, unsubscribe: () => void) => void;
        interface PubSub<T extends Record<string, {
            data?: any;
        }>> {
            subscription_map: Map<keyof T, Set<PubSubCallback<T>>>;
            publish: <K extends keyof T>(event: {
                type: K;
                data?: T[K]['data'];
            }) => void;
            subscribe: <K extends keyof T>(type: K, callback: (event: {
                type: K;
                data: T[K]['data'];
            }, unsubscribe: () => void) => void) => () => void;
        }
    }
}
declare function not(bool: boolean): boolean;
declare var corecache: Record<string | symbol, any>;
declare var core: {
    array: {
        binary_search: <T>(array: T[], compare: (item: T, index: number) => number) => {
            index: number;
            exact: boolean;
        };
        get_chunks: <T>(array: T[], count: number) => Generator<{
            begin: number;
            end: number;
            slice: T[];
        }>;
        get_sliding_window: <T>(array: T[], count: number) => Generator<{
            begin: number;
            end: number;
            slice: T[];
        }>;
        split: <T>(array: T[], count: number) => T[][];
        zip: <T extends any[][]>(...arrays: T) => { [K in keyof T]: T[K] extends (infer U)[] ? Optional<U> : undefined; }[];
    };
    debug: {
        new_error: (prototype_constructor: ErrorConstructor, message: string, ...args_for_console: any[]) => Error;
        new_type_error: (prototype_constructor: ErrorConstructor, parameter_index: number, expected: any, received: any, ...args_for_console: any[]) => Error;
        settings: {
            send_newly_created_debug_errors_to_console_log: boolean;
        };
    };
    dom: {
        async_await_complete_state: () => Promise<void>;
        async_await_interactive_state: () => Promise<void>;
        get_ancestor_elements: (node: Node) => HTMLElement[];
        get_ancestor_nodes: (node: Node) => ParentNode[];
        get_common_ancestor_element: (...nodes: Node[]) => Optional<HTMLElement>;
        get_common_ancestor_node: (...nodes: Node[]) => Optional<ParentNode>;
        get_or_new_mutation_observer: (target: Node, options: MutationObserverInit) => Core.DOM.MutationObserver;
        inject_script: (text: string) => {
            ref: HTMLScriptElement;
        };
        inject_stylesheet: (text: string) => {
            ref: HTMLStyleElement;
        };
        load_script: (url: string) => {
            promise: Promise<void>;
            ref: HTMLScriptElement;
        };
        load_stylesheet: (url: string) => {
            promise: Promise<void>;
            ref: HTMLLinkElement;
        };
        mock_MutationRecord: (props: {
            addedNodes?: Node[] | null;
            attributeName?: string | null;
            attributeNamespace?: string | null;
            nextSibling?: Node | null;
            oldValue?: string | null;
            previousSibling?: Node | null;
            removedNodes?: Node[] | null;
            target: Node;
            type: 'attributes' | 'characterData' | 'childList';
        }) => MutationRecord;
        mock_MutationRecords: (target: Node, options: MutationObserverInit) => MutationRecord[];
        mock_NodeList: (nodes: Node[]) => NodeList;
        new_event_listener: <T extends {
            addEventListener: Function;
            removeEventListener: Function;
        }, K extends keyof Core.DOM.EventMapLookUp<T>>(target: T, type: K, capture?: boolean, passive?: boolean) => Core.DOM.EventListener<T, K>;
        new_event_pubsub: <T extends {
            addEventListener: Function;
            removeEventListener: Function;
        }, K extends keyof Core.DOM.EventMapLookUp<T>>(target: T, type: K, capture?: boolean, passive?: boolean) => Core.DOM.EventPubSub<T, K>;
        new_fragment: (html: string) => DocumentFragment;
        new_shadow_component: <T extends Element>(host: T, html: string) => {
            host: T;
            root: ShadowRoot;
            /**
             *  @param callback
             *  Add a function to be called when the `host` node is garbage collected from
             *  the page. Garbage collection is unpredictable and will not run if your code
             *  holds a strong reference to the host element, the shadowRoot, or any of
             *  their children.
             */
            onHostGC(callback: () => void): void;
        };
        on_element_created: <T extends Node>(selector: string, prototype_constructor: Constructor<T>, target: Node, callback: (elements: T[], unsubscribe: () => void) => void) => Core.DOM.MutationObserver;
        query_selector: (selector: string, root?: {
            querySelector: Function;
        } | null) => Element | null;
        query_selector_all: (selector: string, root?: {
            querySelectorAll: Function;
        } | null) => Element[];
        query_selector_all_as: <T extends object>(selector: string, prototype_constructor: Constructor<T>, root?: {
            querySelectorAll: Function;
        } | null) => T[];
        set_style_property: <K extends "accent-color" | "align-content" | "align-items" | "align-self" | "alignment-baseline" | "all" | "anchor-name" | "anchor-scope" | "animation" | "animation-composition" | "animation-delay" | "animation-direction" | "animation-duration" | "animation-fill-mode" | "animation-iteration-count" | "animation-name" | "animation-play-state" | "animation-range" | "animation-range-end" | "animation-range-start" | "animation-timeline" | "animation-timing-function" | "appearance" | "aspect-ratio" | "backdrop-filter" | "backface-visibility" | "background" | "background-attachment" | "background-blend-mode" | "background-clip" | "background-color" | "background-image" | "background-origin" | "background-position" | "background-position-x" | "background-position-y" | "background-repeat" | "background-size" | "baseline-shift" | "baseline-source" | "block-size" | "border" | "border-block" | "border-block-color" | "border-block-end" | "border-block-end-color" | "border-block-end-style" | "border-block-end-width" | "border-block-start" | "border-block-start-color" | "border-block-start-style" | "border-block-start-width" | "border-block-style" | "border-block-width" | "border-bottom" | "border-bottom-color" | "border-bottom-left-radius" | "border-bottom-right-radius" | "border-bottom-style" | "border-bottom-width" | "border-collapse" | "border-color" | "border-end-end-radius" | "border-end-start-radius" | "border-image" | "border-image-outset" | "border-image-repeat" | "border-image-slice" | "border-image-source" | "border-image-width" | "border-inline" | "border-inline-color" | "border-inline-end" | "border-inline-end-color" | "border-inline-end-style" | "border-inline-end-width" | "border-inline-start" | "border-inline-start-color" | "border-inline-start-style" | "border-inline-start-width" | "border-inline-style" | "border-inline-width" | "border-left" | "border-left-color" | "border-left-style" | "border-left-width" | "border-radius" | "border-right" | "border-right-color" | "border-right-style" | "border-right-width" | "border-spacing" | "border-start-end-radius" | "border-start-start-radius" | "border-style" | "border-top" | "border-top-color" | "border-top-left-radius" | "border-top-right-radius" | "border-top-style" | "border-top-width" | "border-width" | "bottom" | "box-decoration-break" | "box-shadow" | "box-sizing" | "break-after" | "break-before" | "break-inside" | "caption-side" | "caret-color" | "clear" | "clip" | "clip-path" | "clip-rule" | "color" | "color-interpolation" | "color-interpolation-filters" | "color-scheme" | "column-count" | "column-fill" | "column-gap" | "column-rule" | "column-rule-color" | "column-rule-style" | "column-rule-width" | "column-span" | "column-width" | "columns" | "contain" | "contain-intrinsic-block-size" | "contain-intrinsic-height" | "contain-intrinsic-inline-size" | "contain-intrinsic-size" | "contain-intrinsic-width" | "container" | "container-name" | "container-type" | "content" | "content-visibility" | "counter-increment" | "counter-reset" | "counter-set" | "css-float" | "cursor" | "cx" | "cy" | "d" | "direction" | "display" | "dominant-baseline" | "dynamic-range-limit" | "empty-cells" | "field-sizing" | "fill" | "fill-opacity" | "fill-rule" | "filter" | "flex" | "flex-basis" | "flex-direction" | "flex-flow" | "flex-grow" | "flex-shrink" | "flex-wrap" | "float" | "flood-color" | "flood-opacity" | "font" | "font-family" | "font-feature-settings" | "font-kerning" | "font-language-override" | "font-optical-sizing" | "font-palette" | "font-size" | "font-size-adjust" | "font-stretch" | "font-style" | "font-synthesis" | "font-synthesis-small-caps" | "font-synthesis-style" | "font-synthesis-weight" | "font-variant" | "font-variant-alternates" | "font-variant-caps" | "font-variant-east-asian" | "font-variant-emoji" | "font-variant-ligatures" | "font-variant-numeric" | "font-variant-position" | "font-variation-settings" | "font-weight" | "forced-color-adjust" | "gap" | "grid" | "grid-area" | "grid-auto-columns" | "grid-auto-flow" | "grid-auto-rows" | "grid-column" | "grid-column-end" | "grid-column-gap" | "grid-column-start" | "grid-gap" | "grid-row" | "grid-row-end" | "grid-row-gap" | "grid-row-start" | "grid-template" | "grid-template-areas" | "grid-template-columns" | "grid-template-rows" | "height" | "hyphenate-character" | "hyphenate-limit-chars" | "hyphens" | "image-orientation" | "image-rendering" | "inline-size" | "inset" | "inset-block" | "inset-block-end" | "inset-block-start" | "inset-inline" | "inset-inline-end" | "inset-inline-start" | "isolation" | "justify-content" | "justify-items" | "justify-self" | "left" | "letter-spacing" | "lighting-color" | "line-break" | "line-height" | "list-style" | "list-style-image" | "list-style-position" | "list-style-type" | "margin" | "margin-block" | "margin-block-end" | "margin-block-start" | "margin-bottom" | "margin-inline" | "margin-inline-end" | "margin-inline-start" | "margin-left" | "margin-right" | "margin-top" | "marker" | "marker-end" | "marker-mid" | "marker-start" | "mask" | "mask-clip" | "mask-composite" | "mask-image" | "mask-mode" | "mask-origin" | "mask-position" | "mask-repeat" | "mask-size" | "mask-type" | "math-depth" | "math-shift" | "math-style" | "max-block-size" | "max-height" | "max-inline-size" | "max-width" | "min-block-size" | "min-height" | "min-inline-size" | "min-width" | "mix-blend-mode" | "object-fit" | "object-position" | "offset" | "offset-anchor" | "offset-distance" | "offset-path" | "offset-position" | "offset-rotate" | "opacity" | "order" | "orphans" | "outline" | "outline-color" | "outline-offset" | "outline-style" | "outline-width" | "overflow" | "overflow-anchor" | "overflow-block" | "overflow-clip-margin" | "overflow-inline" | "overflow-wrap" | "overflow-x" | "overflow-y" | "overscroll-behavior" | "overscroll-behavior-block" | "overscroll-behavior-inline" | "overscroll-behavior-x" | "overscroll-behavior-y" | "padding" | "padding-block" | "padding-block-end" | "padding-block-start" | "padding-bottom" | "padding-inline" | "padding-inline-end" | "padding-inline-start" | "padding-left" | "padding-right" | "padding-top" | "page" | "page-break-after" | "page-break-before" | "page-break-inside" | "paint-order" | "perspective" | "perspective-origin" | "place-content" | "place-items" | "place-self" | "pointer-events" | "position" | "position-anchor" | "position-area" | "position-try" | "position-try-fallbacks" | "position-try-order" | "position-visibility" | "print-color-adjust" | "quotes" | "r" | "resize" | "right" | "rotate" | "row-gap" | "ruby-align" | "ruby-position" | "rx" | "ry" | "scale" | "scroll-behavior" | "scroll-margin" | "scroll-margin-block" | "scroll-margin-block-end" | "scroll-margin-block-start" | "scroll-margin-bottom" | "scroll-margin-inline" | "scroll-margin-inline-end" | "scroll-margin-inline-start" | "scroll-margin-left" | "scroll-margin-right" | "scroll-margin-top" | "scroll-padding" | "scroll-padding-block" | "scroll-padding-block-end" | "scroll-padding-block-start" | "scroll-padding-bottom" | "scroll-padding-inline" | "scroll-padding-inline-end" | "scroll-padding-inline-start" | "scroll-padding-left" | "scroll-padding-right" | "scroll-padding-top" | "scroll-snap-align" | "scroll-snap-stop" | "scroll-snap-type" | "scroll-timeline" | "scroll-timeline-axis" | "scroll-timeline-name" | "scrollbar-color" | "scrollbar-gutter" | "scrollbar-width" | "shape-image-threshold" | "shape-margin" | "shape-outside" | "shape-rendering" | "stop-color" | "stop-opacity" | "stroke" | "stroke-dasharray" | "stroke-dashoffset" | "stroke-linecap" | "stroke-linejoin" | "stroke-miterlimit" | "stroke-opacity" | "stroke-width" | "tab-size" | "table-layout" | "text-align" | "text-align-last" | "text-anchor" | "text-autospace" | "text-box" | "text-box-edge" | "text-box-trim" | "text-combine-upright" | "text-decoration" | "text-decoration-color" | "text-decoration-line" | "text-decoration-skip-ink" | "text-decoration-style" | "text-decoration-thickness" | "text-emphasis" | "text-emphasis-color" | "text-emphasis-position" | "text-emphasis-style" | "text-indent" | "text-justify" | "text-orientation" | "text-overflow" | "text-rendering" | "text-shadow" | "text-transform" | "text-underline-offset" | "text-underline-position" | "text-wrap" | "text-wrap-mode" | "text-wrap-style" | "timeline-scope" | "top" | "touch-action" | "transform" | "transform-box" | "transform-origin" | "transform-style" | "transition" | "transition-behavior" | "transition-delay" | "transition-duration" | "transition-property" | "transition-timing-function" | "translate" | "unicode-bidi" | "user-select" | "vector-effect" | "vertical-align" | "view-timeline" | "view-timeline-axis" | "view-timeline-inset" | "view-timeline-name" | "view-transition-class" | "view-transition-name" | "visibility" | "webkit-align-content" | "webkit-align-items" | "webkit-align-self" | "webkit-animation" | "webkit-animation-delay" | "webkit-animation-direction" | "webkit-animation-duration" | "webkit-animation-fill-mode" | "webkit-animation-iteration-count" | "webkit-animation-name" | "webkit-animation-play-state" | "webkit-animation-timing-function" | "webkit-appearance" | "webkit-backface-visibility" | "webkit-background-clip" | "webkit-background-origin" | "webkit-background-size" | "webkit-border-bottom-left-radius" | "webkit-border-bottom-right-radius" | "webkit-border-radius" | "webkit-border-top-left-radius" | "webkit-border-top-right-radius" | "webkit-box-align" | "webkit-box-flex" | "webkit-box-ordinal-group" | "webkit-box-orient" | "webkit-box-pack" | "webkit-box-shadow" | "webkit-box-sizing" | "webkit-filter" | "webkit-flex" | "webkit-flex-basis" | "webkit-flex-direction" | "webkit-flex-flow" | "webkit-flex-grow" | "webkit-flex-shrink" | "webkit-flex-wrap" | "webkit-justify-content" | "webkit-line-clamp" | "webkit-mask" | "webkit-mask-box-image" | "webkit-mask-box-image-outset" | "webkit-mask-box-image-repeat" | "webkit-mask-box-image-slice" | "webkit-mask-box-image-source" | "webkit-mask-box-image-width" | "webkit-mask-clip" | "webkit-mask-composite" | "webkit-mask-image" | "webkit-mask-origin" | "webkit-mask-position" | "webkit-mask-repeat" | "webkit-mask-size" | "webkit-order" | "webkit-perspective" | "webkit-perspective-origin" | "webkit-text-fill-color" | "webkit-text-size-adjust" | "webkit-text-stroke" | "webkit-text-stroke-color" | "webkit-text-stroke-width" | "webkit-transform" | "webkit-transform-origin" | "webkit-transform-style" | "webkit-transition" | "webkit-transition-delay" | "webkit-transition-duration" | "webkit-transition-property" | "webkit-transition-timing-function" | "webkit-user-select" | "white-space" | "white-space-collapse" | "widows" | "width" | "will-change" | "word-break" | "word-spacing" | "word-wrap" | "writing-mode" | "x" | "y" | "z-index" | "zoom">(element: Maybe<HTMLElement>, property: K, value: {
            "accent-color": string;
            "align-content": string;
            "align-items": string;
            "align-self": string;
            "alignment-baseline": string;
            all: string;
            "anchor-name": string;
            "anchor-scope": string;
            animation: string;
            "animation-composition": string;
            "animation-delay": string;
            "animation-direction": string;
            "animation-duration": string;
            "animation-fill-mode": string;
            "animation-iteration-count": string;
            "animation-name": string;
            "animation-play-state": string;
            "animation-range": string;
            "animation-range-end": string;
            "animation-range-start": string;
            "animation-timeline": string;
            "animation-timing-function": string;
            appearance: string;
            "aspect-ratio": string;
            "backdrop-filter": string;
            "backface-visibility": string;
            background: string;
            "background-attachment": string;
            "background-blend-mode": string;
            "background-clip": string;
            "background-color": string;
            "background-image": string;
            "background-origin": string;
            "background-position": string;
            "background-position-x": string;
            "background-position-y": string;
            "background-repeat": string;
            "background-size": string;
            "baseline-shift": string;
            "baseline-source": string;
            "block-size": string;
            border: string;
            "border-block": string;
            "border-block-color": string;
            "border-block-end": string;
            "border-block-end-color": string;
            "border-block-end-style": string;
            "border-block-end-width": string;
            "border-block-start": string;
            "border-block-start-color": string;
            "border-block-start-style": string;
            "border-block-start-width": string;
            "border-block-style": string;
            "border-block-width": string;
            "border-bottom": string;
            "border-bottom-color": string;
            "border-bottom-left-radius": string;
            "border-bottom-right-radius": string;
            "border-bottom-style": string;
            "border-bottom-width": string;
            "border-collapse": string;
            "border-color": string;
            "border-end-end-radius": string;
            "border-end-start-radius": string;
            "border-image": string;
            "border-image-outset": string;
            "border-image-repeat": string;
            "border-image-slice": string;
            "border-image-source": string;
            "border-image-width": string;
            "border-inline": string;
            "border-inline-color": string;
            "border-inline-end": string;
            "border-inline-end-color": string;
            "border-inline-end-style": string;
            "border-inline-end-width": string;
            "border-inline-start": string;
            "border-inline-start-color": string;
            "border-inline-start-style": string;
            "border-inline-start-width": string;
            "border-inline-style": string;
            "border-inline-width": string;
            "border-left": string;
            "border-left-color": string;
            "border-left-style": string;
            "border-left-width": string;
            "border-radius": string;
            "border-right": string;
            "border-right-color": string;
            "border-right-style": string;
            "border-right-width": string;
            "border-spacing": string;
            "border-start-end-radius": string;
            "border-start-start-radius": string;
            "border-style": string;
            "border-top": string;
            "border-top-color": string;
            "border-top-left-radius": string;
            "border-top-right-radius": string;
            "border-top-style": string;
            "border-top-width": string;
            "border-width": string;
            bottom: string;
            "box-decoration-break": string;
            "box-shadow": string;
            "box-sizing": string;
            "break-after": string;
            "break-before": string;
            "break-inside": string;
            "caption-side": string;
            "caret-color": string;
            clear: string;
            clip: string;
            "clip-path": string;
            "clip-rule": string;
            color: string;
            "color-interpolation": string;
            "color-interpolation-filters": string;
            "color-scheme": string;
            "column-count": string;
            "column-fill": string;
            "column-gap": string;
            "column-rule": string;
            "column-rule-color": string;
            "column-rule-style": string;
            "column-rule-width": string;
            "column-span": string;
            "column-width": string;
            columns: string;
            contain: string;
            "contain-intrinsic-block-size": string;
            "contain-intrinsic-height": string;
            "contain-intrinsic-inline-size": string;
            "contain-intrinsic-size": string;
            "contain-intrinsic-width": string;
            container: string;
            "container-name": string;
            "container-type": string;
            content: string;
            "content-visibility": string;
            "counter-increment": string;
            "counter-reset": string;
            "counter-set": string;
            "css-float": string;
            cursor: string;
            cx: string;
            cy: string;
            d: string;
            direction: string;
            display: string;
            "dominant-baseline": string;
            "dynamic-range-limit": string;
            "empty-cells": string;
            "field-sizing": string;
            fill: string;
            "fill-opacity": string;
            "fill-rule": string;
            filter: string;
            flex: string;
            "flex-basis": string;
            "flex-direction": string;
            "flex-flow": string;
            "flex-grow": string;
            "flex-shrink": string;
            "flex-wrap": string;
            float: string;
            "flood-color": string;
            "flood-opacity": string;
            font: string;
            "font-family": string;
            "font-feature-settings": string;
            "font-kerning": string;
            "font-language-override": string;
            "font-optical-sizing": string;
            "font-palette": string;
            "font-size": string;
            "font-size-adjust": string;
            "font-stretch": string;
            "font-style": string;
            "font-synthesis": string;
            "font-synthesis-small-caps": string;
            "font-synthesis-style": string;
            "font-synthesis-weight": string;
            "font-variant": string;
            "font-variant-alternates": string;
            "font-variant-caps": string;
            "font-variant-east-asian": string;
            "font-variant-emoji": string;
            "font-variant-ligatures": string;
            "font-variant-numeric": string;
            "font-variant-position": string;
            "font-variation-settings": string;
            "font-weight": string;
            "forced-color-adjust": string;
            gap: string;
            grid: string;
            "grid-area": string;
            "grid-auto-columns": string;
            "grid-auto-flow": string;
            "grid-auto-rows": string;
            "grid-column": string;
            "grid-column-end": string;
            "grid-column-gap": string;
            "grid-column-start": string;
            "grid-gap": string;
            "grid-row": string;
            "grid-row-end": string;
            "grid-row-gap": string;
            "grid-row-start": string;
            "grid-template": string;
            "grid-template-areas": string;
            "grid-template-columns": string;
            "grid-template-rows": string;
            height: string;
            "hyphenate-character": string;
            "hyphenate-limit-chars": string;
            hyphens: string;
            "image-orientation": string;
            "image-rendering": string;
            "inline-size": string;
            inset: string;
            "inset-block": string;
            "inset-block-end": string;
            "inset-block-start": string;
            "inset-inline": string;
            "inset-inline-end": string;
            "inset-inline-start": string;
            isolation: string;
            "justify-content": string;
            "justify-items": string;
            "justify-self": string;
            left: string;
            "letter-spacing": string;
            "lighting-color": string;
            "line-break": string;
            "line-height": string;
            "list-style": string;
            "list-style-image": string;
            "list-style-position": string;
            "list-style-type": string;
            margin: string;
            "margin-block": string;
            "margin-block-end": string;
            "margin-block-start": string;
            "margin-bottom": string;
            "margin-inline": string;
            "margin-inline-end": string;
            "margin-inline-start": string;
            "margin-left": string;
            "margin-right": string;
            "margin-top": string;
            marker: string;
            "marker-end": string;
            "marker-mid": string;
            "marker-start": string;
            mask: string;
            "mask-clip": string;
            "mask-composite": string;
            "mask-image": string;
            "mask-mode": string;
            "mask-origin": string;
            "mask-position": string;
            "mask-repeat": string;
            "mask-size": string;
            "mask-type": string;
            "math-depth": string;
            "math-shift": string;
            "math-style": string;
            "max-block-size": string;
            "max-height": string;
            "max-inline-size": string;
            "max-width": string;
            "min-block-size": string;
            "min-height": string;
            "min-inline-size": string;
            "min-width": string;
            "mix-blend-mode": string;
            "object-fit": string;
            "object-position": string;
            offset: string;
            "offset-anchor": string;
            "offset-distance": string;
            "offset-path": string;
            "offset-position": string;
            "offset-rotate": string;
            opacity: string;
            order: string;
            orphans: string;
            outline: string;
            "outline-color": string;
            "outline-offset": string;
            "outline-style": string;
            "outline-width": string;
            overflow: string;
            "overflow-anchor": string;
            "overflow-block": string;
            "overflow-clip-margin": string;
            "overflow-inline": string;
            "overflow-wrap": string;
            "overflow-x": string;
            "overflow-y": string;
            "overscroll-behavior": string;
            "overscroll-behavior-block": string;
            "overscroll-behavior-inline": string;
            "overscroll-behavior-x": string;
            "overscroll-behavior-y": string;
            padding: string;
            "padding-block": string;
            "padding-block-end": string;
            "padding-block-start": string;
            "padding-bottom": string;
            "padding-inline": string;
            "padding-inline-end": string;
            "padding-inline-start": string;
            "padding-left": string;
            "padding-right": string;
            "padding-top": string;
            page: string;
            "page-break-after": string;
            "page-break-before": string;
            "page-break-inside": string;
            "paint-order": string;
            perspective: string;
            "perspective-origin": string;
            "place-content": string;
            "place-items": string;
            "place-self": string;
            "pointer-events": string;
            position: string;
            "position-anchor": string;
            "position-area": string;
            "position-try": string;
            "position-try-fallbacks": string;
            "position-try-order": string;
            "position-visibility": string;
            "print-color-adjust": string;
            quotes: string;
            r: string;
            resize: string;
            right: string;
            rotate: string;
            "row-gap": string;
            "ruby-align": string;
            "ruby-position": string;
            rx: string;
            ry: string;
            scale: string;
            "scroll-behavior": string;
            "scroll-margin": string;
            "scroll-margin-block": string;
            "scroll-margin-block-end": string;
            "scroll-margin-block-start": string;
            "scroll-margin-bottom": string;
            "scroll-margin-inline": string;
            "scroll-margin-inline-end": string;
            "scroll-margin-inline-start": string;
            "scroll-margin-left": string;
            "scroll-margin-right": string;
            "scroll-margin-top": string;
            "scroll-padding": string;
            "scroll-padding-block": string;
            "scroll-padding-block-end": string;
            "scroll-padding-block-start": string;
            "scroll-padding-bottom": string;
            "scroll-padding-inline": string;
            "scroll-padding-inline-end": string;
            "scroll-padding-inline-start": string;
            "scroll-padding-left": string;
            "scroll-padding-right": string;
            "scroll-padding-top": string;
            "scroll-snap-align": string;
            "scroll-snap-stop": string;
            "scroll-snap-type": string;
            "scroll-timeline": string;
            "scroll-timeline-axis": string;
            "scroll-timeline-name": string;
            "scrollbar-color": string;
            "scrollbar-gutter": string;
            "scrollbar-width": string;
            "shape-image-threshold": string;
            "shape-margin": string;
            "shape-outside": string;
            "shape-rendering": string;
            "stop-color": string;
            "stop-opacity": string;
            stroke: string;
            "stroke-dasharray": string;
            "stroke-dashoffset": string;
            "stroke-linecap": string;
            "stroke-linejoin": string;
            "stroke-miterlimit": string;
            "stroke-opacity": string;
            "stroke-width": string;
            "tab-size": string;
            "table-layout": string;
            "text-align": string;
            "text-align-last": string;
            "text-anchor": string;
            "text-autospace": string;
            "text-box": string;
            "text-box-edge": string;
            "text-box-trim": string;
            "text-combine-upright": string;
            "text-decoration": string;
            "text-decoration-color": string;
            "text-decoration-line": string;
            "text-decoration-skip-ink": string;
            "text-decoration-style": string;
            "text-decoration-thickness": string;
            "text-emphasis": string;
            "text-emphasis-color": string;
            "text-emphasis-position": string;
            "text-emphasis-style": string;
            "text-indent": string;
            "text-justify": string;
            "text-orientation": string;
            "text-overflow": string;
            "text-rendering": string;
            "text-shadow": string;
            "text-transform": string;
            "text-underline-offset": string;
            "text-underline-position": string;
            "text-wrap": string;
            "text-wrap-mode": string;
            "text-wrap-style": string;
            "timeline-scope": string;
            top: string;
            "touch-action": string;
            transform: string;
            "transform-box": string;
            "transform-origin": string;
            "transform-style": string;
            transition: string;
            "transition-behavior": string;
            "transition-delay": string;
            "transition-duration": string;
            "transition-property": string;
            "transition-timing-function": string;
            translate: string;
            "unicode-bidi": string;
            "user-select": string;
            "vector-effect": string;
            "vertical-align": string;
            "view-timeline": string;
            "view-timeline-axis": string;
            "view-timeline-inset": string;
            "view-timeline-name": string;
            "view-transition-class": string;
            "view-transition-name": string;
            visibility: string;
            "webkit-align-content": string;
            "webkit-align-items": string;
            "webkit-align-self": string;
            "webkit-animation": string;
            "webkit-animation-delay": string;
            "webkit-animation-direction": string;
            "webkit-animation-duration": string;
            "webkit-animation-fill-mode": string;
            "webkit-animation-iteration-count": string;
            "webkit-animation-name": string;
            "webkit-animation-play-state": string;
            "webkit-animation-timing-function": string;
            "webkit-appearance": string;
            "webkit-backface-visibility": string;
            "webkit-background-clip": string;
            "webkit-background-origin": string;
            "webkit-background-size": string;
            "webkit-border-bottom-left-radius": string;
            "webkit-border-bottom-right-radius": string;
            "webkit-border-radius": string;
            "webkit-border-top-left-radius": string;
            "webkit-border-top-right-radius": string;
            "webkit-box-align": string;
            "webkit-box-flex": string;
            "webkit-box-ordinal-group": string;
            "webkit-box-orient": string;
            "webkit-box-pack": string;
            "webkit-box-shadow": string;
            "webkit-box-sizing": string;
            "webkit-filter": string;
            "webkit-flex": string;
            "webkit-flex-basis": string;
            "webkit-flex-direction": string;
            "webkit-flex-flow": string;
            "webkit-flex-grow": string;
            "webkit-flex-shrink": string;
            "webkit-flex-wrap": string;
            "webkit-justify-content": string;
            "webkit-line-clamp": string;
            "webkit-mask": string;
            "webkit-mask-box-image": string;
            "webkit-mask-box-image-outset": string;
            "webkit-mask-box-image-repeat": string;
            "webkit-mask-box-image-slice": string;
            "webkit-mask-box-image-source": string;
            "webkit-mask-box-image-width": string;
            "webkit-mask-clip": string;
            "webkit-mask-composite": string;
            "webkit-mask-image": string;
            "webkit-mask-origin": string;
            "webkit-mask-position": string;
            "webkit-mask-repeat": string;
            "webkit-mask-size": string;
            "webkit-order": string;
            "webkit-perspective": string;
            "webkit-perspective-origin": string;
            "webkit-text-fill-color": string;
            "webkit-text-size-adjust": string;
            "webkit-text-stroke": string;
            "webkit-text-stroke-color": string;
            "webkit-text-stroke-width": string;
            "webkit-transform": string;
            "webkit-transform-origin": string;
            "webkit-transform-style": string;
            "webkit-transition": string;
            "webkit-transition-delay": string;
            "webkit-transition-duration": string;
            "webkit-transition-property": string;
            "webkit-transition-timing-function": string;
            "webkit-user-select": string;
            "white-space": string;
            "white-space-collapse": string;
            widows: string;
            width: string;
            "will-change": string;
            "word-break": string;
            "word-spacing": string;
            "word-wrap": string;
            "writing-mode": string;
            x: string;
            y: string;
            "z-index": string;
            zoom: string;
        }[K], priority?: 'important' | '') => void;
        query_selector_as: <T extends object>(selector: string, prototype_constructor: Constructor<T>, root?: {
            querySelector: Function;
        } | null) => T;
        validate_mutation_observer_options: (options: MutationObserverInit) => MutationObserverInit;
    };
    enum: {
        get_key: (enum_instance: { readonly [K in string]: number; }, value: number) => string | undefined;
        new: <T extends object>(keys: T) => { readonly [K in keyof T]: number; };
    };
    function: {
        debounce: <T extends (...args: any[]) => PromiseMaybe<void>>(callback: T, delay: number) => (...args: Parameters<T>) => Promise<void>;
        throttle: <T extends (...args: any[]) => PromiseMaybe<void>>(callback: T, delay: number) => (...args: Parameters<T>) => Promise<void>;
    };
    map: {
        get_or_new: <M extends Map<any, any> | WeakMap<any, any>, K extends (M extends Map<infer U, any> ? U : M extends WeakMap<infer U, any> ? U : never), V extends (M extends Map<any, infer U> ? U : M extends WeakMap<any, infer U> ? U : never)>(map: M, key: K, create: () => V) => V;
        use: <M extends Map<any, any> | WeakMap<any, any>, K extends (M extends Map<infer U, any> ? U : M extends WeakMap<infer U, any> ? U : never), V extends (M extends Map<any, infer U> ? U : M extends WeakMap<any, infer U> ? U : never)>(map: M, key: Optional<K> | null, callback: (value: V) => void) => void;
    };
    math: {
        get_midpoint: (a: number, b: number) => number;
    };
    memory: {
        register: (type: Core.Memory.RegistryType, target: object, options: Core.Memory.RegistryMetaData['options']) => {
            id: number;
            type: Core.Memory.RegistryType;
            creation_time: number;
            deletion_time: number;
            options: {
                callback?: () => void;
                tag?: string;
            };
        };
        subscribe: (callback: (event: {
            type: 'register' | 'finalize';
            data?: Core.Memory.RegistryMetaData | undefined;
        }, unsubscribe: () => void) => void) => void;
        unregister: (target: Optional<object>) => void;
    };
    miscellaneous: {
        timestamp: {
            get_distances: (timestamps: {
                h: number;
                m: number;
                s: number;
            }[]) => {
                h: number;
                m: number;
                s: number;
            }[];
            parse: {
                (timestamp_string: string): {
                    h: number;
                    m: number;
                    s: number;
                };
                (timestamp_strings: string[]): {
                    h: number;
                    m: number;
                    s: number;
                }[];
                (...timestamp_strings: string[]): {
                    h: number;
                    m: number;
                    s: number;
                }[];
            };
            stringify: {
                (timestamp: {
                    h: number;
                    m: number;
                    s: number;
                }): string;
                (timestamps: {
                    h: number;
                    m: number;
                    s: number;
                }[]): string[];
                (...timestamps: {
                    h: number;
                    m: number;
                    s: number;
                }[]): string[];
            };
        };
    };
    object: {
        as: <C extends Constructor<any> | keyof Core.Utility.PrimitiveMap, T extends (C extends Constructor<infer U> ? U : C extends keyof Core.Utility.PrimitiveMap ? Core.Utility.PrimitiveMap[C] : never)>(target: any, constructor_or_primitive_type: C) => T;
        has: <K extends string, C extends Constructor<any> | keyof Core.Utility.PrimitiveMap, T extends (C extends Constructor<infer U> ? U : C extends keyof Core.Utility.PrimitiveMap ? Core.Utility.PrimitiveMap[C] : never)>(target: any, key: K, constructor_or_primitive_type: C) => target is { [Key in K]: T; };
        has_method: <K extends string>(target: any, key: K) => target is { [Key in K]: Function; };
    };
    oem: {
        new: <U extends Record<string, Core.OEM.Node<any, {}>>>(callback: (oe: <T extends Element, U_1 extends Optional<Record<string, Core.OEM.Node<any, {}>>>>(selector: string, prototype_constructor: Constructor<T>, children: U_1) => Core.OEM.Node<T, U_1>) => U) => Core.OEM.Model<U>;
        use: <T extends Element>(oe: {
            $$: Core.OEM.NodeProps<T>;
        }, callback: (oe_props: Core.OEM.NodeProps<T>) => void) => void;
        use_elements: <T extends Element>(oe: {
            $$: Core.OEM.NodeProps<T>;
        }, callback: (oe_element: T, oe_props: Core.OEM.NodeProps<T>) => void) => void;
    };
    promise: {
        new_deferred: <T = void>() => Core.Promise.Deferred<T>;
    };
    store: {
        delete: (key: string | symbol) => void;
        get: <T>(key: string | symbol) => Optional<T>;
        get_or_new: <T>(key: string | symbol, create: () => T) => T;
        has: (key: string | symbol) => boolean;
        set: <T>(key: string | symbol, value: T) => void;
    };
    userscript: {
        GM_getOrCreateValue: <T>(key: string, create_value: () => T) => T;
        async_setup_hot_module_replacement: (script_urls: string[], reload_interval_ms: number) => Promise<void>;
        parse_metadata: (text: string) => {
            next_id: number;
            property_map: Map<number, {
                id: number;
                key: string;
                value: string;
            }>;
            add(new_key: string, new_value: string): {
                id: number;
                key: string;
                value: string;
            };
            add_missing(key: string, value: string): {
                id: number;
                key: string;
                value: string;
            };
            delete(id: number): {
                id: number;
                key: string;
                value: string;
            } | undefined;
            /**
             *  @param index leave undefined to delete all
             */
            delete_by_key(key: string, index?: number): {
                id: number;
                key: string;
                value: string;
            }[] | {
                id: number;
                key: string;
                value: string;
            } | undefined;
            get(id: number): {
                id: number;
                key: string;
                value: string;
            } | undefined;
            get_by_key(key: string): {
                id: number;
                key: string;
                value: string;
            }[];
            set(id: number, new_value: string): {
                id: number;
                key: string;
                value: string;
            } | undefined;
            /**
             *  @param index [default: `0`]
             */
            set_by_key(key: string, new_value: string, index?: number): {
                id: number;
                key: string;
                value: string;
            } | undefined;
            toString(): string;
        };
        register_module: (args: {
            id: string;
            match?: Optional<() => boolean>;
            setup: (instance: {
                id: string;
                observer_set: Set<Core.DOM.MutationObserver>;
                script_set: Set<{
                    ref: HTMLScriptElement;
                }>;
                stylesheet_set: Set<{
                    ref: HTMLStyleElement;
                }>;
                subscription_set: Set<() => void>;
                add_observer(observer: Core.DOM.MutationObserver): void;
                add_script(script: {
                    ref: HTMLScriptElement;
                }): void;
                add_stylesheet(stylesheet: {
                    ref: HTMLStyleElement;
                }): void;
                add_subscription(callback: () => void): void;
                log(...args: any[]): void;
            }) => Optional<() => void>;
        }) => {
            id: string;
            observer_set: Set<Core.DOM.MutationObserver>;
            script_set: Set<{
                ref: HTMLScriptElement;
            }>;
            stylesheet_set: Set<{
                ref: HTMLStyleElement;
            }>;
            subscription_set: Set<() => void>;
            add_observer(observer: Core.DOM.MutationObserver): void;
            add_script(script: {
                ref: HTMLScriptElement;
            }): void;
            add_stylesheet(stylesheet: {
                ref: HTMLStyleElement;
            }): void;
            add_subscription(callback: () => void): void;
            log(...args: any[]): void;
        };
    };
    utility: {
        async_sleep: (duration_ms: number) => Promise<void>;
        deref: {
            <T extends WeakKey>(ref: Optional<WeakRef<T>>, callback: (deref: T) => void): void;
            <T extends WeakKey[]>(refs: { [K in keyof T]: Optional<WeakRef<T[K]>>; }, callback: (derefs: T) => void): void;
        };
        new_pubsub: <T extends Record<string, {
            data?: any;
        }>>(events: T) => Core.Utility.PubSub<T>;
        new_tasklist: <T = void>() => {
            tasks: PromiseMaybe<T>[];
            add(task: PromiseMaybe<T>): void;
            async_await_all_settled(): Promise<PromiseSettledResult<Awaited<T>>[]>;
        };
        new_toggle: (init: boolean, callback?: (value: boolean, unsubscribe: () => void) => void) => {
            callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
            value: boolean;
            set(new_value: boolean): void;
            subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
            toggle(): void;
        };
    };
    web: {
        component: {
            FloatingPanel: {
                new (unique_id: string, parent_node: ParentNode): {
                    id: string;
                    storage: {
                        load(): void;
                        save(): void;
                    };
                    nodes: {
                        host: {
                            _ref: Optional<WeakRef<HTMLDivElement>>;
                            shadowroot: {
                                _ref: Optional<WeakRef<ShadowRoot>>;
                                container: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    titlebar: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        title: {
                                            _ref: Optional<WeakRef<HTMLSpanElement>>;
                                        };
                                        lock: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        minimize: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        close: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                    };
                                    content: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        slot: {
                                            _ref: Optional<WeakRef<HTMLSlotElement>>;
                                        };
                                    };
                                };
                            };
                        };
                        parent: {
                            _ref: Optional<WeakRef<ParentNode>>;
                        };
                    };
                    /**
                     *  A temporary strong reference to the host node for use in the pointermove handler.
                     */
                    temp_host: Optional<HTMLDivElement>;
                    bounds: {
                        w: number;
                        h: number;
                        x: number;
                        y: number;
                        z: number;
                    };
                    offset: {
                        x: number;
                        xmax: number;
                        y: number;
                        ymax: number;
                    };
                    /**
                     *  @param parent_node node to append to
                     */
                    show(parent_node?: ParentNode): void;
                    hide(): void;
                    /**
                     *  Optimization Note: You must dereference the host node yourself.
                     */
                    update_position(host: HTMLElement, onlyclamp?: boolean): void;
                    is_dragging: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_hidden: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_locked: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_minimized: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    on_pointerdown(event: PointerEvent): void;
                    on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                    on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                };
                Events: Core.Utility.PubSub<{
                    create: {
                        data: {
                            id: string;
                            storage: {
                                load(): void;
                                save(): void;
                            };
                            nodes: {
                                host: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    shadowroot: {
                                        _ref: Optional<WeakRef<ShadowRoot>>;
                                        container: {
                                            _ref: Optional<WeakRef<HTMLDivElement>>;
                                            titlebar: {
                                                _ref: Optional<WeakRef<HTMLDivElement>>;
                                                title: {
                                                    _ref: Optional<WeakRef<HTMLSpanElement>>;
                                                };
                                                lock: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                                minimize: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                                close: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                            };
                                            content: {
                                                _ref: Optional<WeakRef<HTMLDivElement>>;
                                                slot: {
                                                    _ref: Optional<WeakRef<HTMLSlotElement>>;
                                                };
                                            };
                                        };
                                    };
                                };
                                parent: {
                                    _ref: Optional<WeakRef<ParentNode>>;
                                };
                            };
                            /**
                             *  A temporary strong reference to the host node for use in the pointermove handler.
                             */
                            temp_host: Optional<HTMLDivElement>;
                            bounds: {
                                w: number;
                                h: number;
                                x: number;
                                y: number;
                                z: number;
                            };
                            offset: {
                                x: number;
                                xmax: number;
                                y: number;
                                ymax: number;
                            };
                            /**
                             *  @param parent_node node to append to
                             */
                            show(parent_node?: ParentNode): void;
                            hide(): void;
                            /**
                             *  Optimization Note: You must dereference the host node yourself.
                             */
                            update_position(host: HTMLElement, onlyclamp?: boolean): void;
                            is_dragging: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_hidden: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_locked: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_minimized: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            on_pointerdown(event: PointerEvent): void;
                            on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                            on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                        };
                    };
                    attach: {
                        data: {
                            id: string;
                            storage: {
                                load(): void;
                                save(): void;
                            };
                            nodes: {
                                host: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    shadowroot: {
                                        _ref: Optional<WeakRef<ShadowRoot>>;
                                        container: {
                                            _ref: Optional<WeakRef<HTMLDivElement>>;
                                            titlebar: {
                                                _ref: Optional<WeakRef<HTMLDivElement>>;
                                                title: {
                                                    _ref: Optional<WeakRef<HTMLSpanElement>>;
                                                };
                                                lock: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                                minimize: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                                close: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                            };
                                            content: {
                                                _ref: Optional<WeakRef<HTMLDivElement>>;
                                                slot: {
                                                    _ref: Optional<WeakRef<HTMLSlotElement>>;
                                                };
                                            };
                                        };
                                    };
                                };
                                parent: {
                                    _ref: Optional<WeakRef<ParentNode>>;
                                };
                            };
                            /**
                             *  A temporary strong reference to the host node for use in the pointermove handler.
                             */
                            temp_host: Optional<HTMLDivElement>;
                            bounds: {
                                w: number;
                                h: number;
                                x: number;
                                y: number;
                                z: number;
                            };
                            offset: {
                                x: number;
                                xmax: number;
                                y: number;
                                ymax: number;
                            };
                            /**
                             *  @param parent_node node to append to
                             */
                            show(parent_node?: ParentNode): void;
                            hide(): void;
                            /**
                             *  Optimization Note: You must dereference the host node yourself.
                             */
                            update_position(host: HTMLElement, onlyclamp?: boolean): void;
                            is_dragging: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_hidden: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_locked: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_minimized: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            on_pointerdown(event: PointerEvent): void;
                            on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                            on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                        };
                    };
                    detach: {
                        data: {
                            id: string;
                            storage: {
                                load(): void;
                                save(): void;
                            };
                            nodes: {
                                host: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    shadowroot: {
                                        _ref: Optional<WeakRef<ShadowRoot>>;
                                        container: {
                                            _ref: Optional<WeakRef<HTMLDivElement>>;
                                            titlebar: {
                                                _ref: Optional<WeakRef<HTMLDivElement>>;
                                                title: {
                                                    _ref: Optional<WeakRef<HTMLSpanElement>>;
                                                };
                                                lock: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                                minimize: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                                close: {
                                                    _ref: Optional<WeakRef<HTMLButtonElement>>;
                                                };
                                            };
                                            content: {
                                                _ref: Optional<WeakRef<HTMLDivElement>>;
                                                slot: {
                                                    _ref: Optional<WeakRef<HTMLSlotElement>>;
                                                };
                                            };
                                        };
                                    };
                                };
                                parent: {
                                    _ref: Optional<WeakRef<ParentNode>>;
                                };
                            };
                            /**
                             *  A temporary strong reference to the host node for use in the pointermove handler.
                             */
                            temp_host: Optional<HTMLDivElement>;
                            bounds: {
                                w: number;
                                h: number;
                                x: number;
                                y: number;
                                z: number;
                            };
                            offset: {
                                x: number;
                                xmax: number;
                                y: number;
                                ymax: number;
                            };
                            /**
                             *  @param parent_node node to append to
                             */
                            show(parent_node?: ParentNode): void;
                            hide(): void;
                            /**
                             *  Optimization Note: You must dereference the host node yourself.
                             */
                            update_position(host: HTMLElement, onlyclamp?: boolean): void;
                            is_dragging: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_hidden: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_locked: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            is_minimized: {
                                callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                                value: boolean;
                                set(new_value: boolean): void;
                                subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                                toggle(): void;
                            };
                            on_pointerdown(event: PointerEvent): void;
                            on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                            on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                        };
                    };
                }>;
                On_Resize: Core.DOM.EventListener<Window & typeof globalThis, "resize">;
                Normalize_Z_Index(): void;
                /** unique_id -> panel */
                Panel_Map: Map<string, {
                    id: string;
                    storage: {
                        load(): void;
                        save(): void;
                    };
                    nodes: {
                        host: {
                            _ref: Optional<WeakRef<HTMLDivElement>>;
                            shadowroot: {
                                _ref: Optional<WeakRef<ShadowRoot>>;
                                container: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    titlebar: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        title: {
                                            _ref: Optional<WeakRef<HTMLSpanElement>>;
                                        };
                                        lock: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        minimize: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        close: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                    };
                                    content: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        slot: {
                                            _ref: Optional<WeakRef<HTMLSlotElement>>;
                                        };
                                    };
                                };
                            };
                        };
                        parent: {
                            _ref: Optional<WeakRef<ParentNode>>;
                        };
                    };
                    /**
                     *  A temporary strong reference to the host node for use in the pointermove handler.
                     */
                    temp_host: Optional<HTMLDivElement>;
                    bounds: {
                        w: number;
                        h: number;
                        x: number;
                        y: number;
                        z: number;
                    };
                    offset: {
                        x: number;
                        xmax: number;
                        y: number;
                        ymax: number;
                    };
                    /**
                     *  @param parent_node node to append to
                     */
                    show(parent_node?: ParentNode): void;
                    hide(): void;
                    /**
                     *  Optimization Note: You must dereference the host node yourself.
                     */
                    update_position(host: HTMLElement, onlyclamp?: boolean): void;
                    is_dragging: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_hidden: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_locked: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_minimized: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    on_pointerdown(event: PointerEvent): void;
                    on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                    on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                }>;
                get Top(): Optional<{
                    id: string;
                    storage: {
                        load(): void;
                        save(): void;
                    };
                    nodes: {
                        host: {
                            _ref: Optional<WeakRef<HTMLDivElement>>;
                            shadowroot: {
                                _ref: Optional<WeakRef<ShadowRoot>>;
                                container: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    titlebar: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        title: {
                                            _ref: Optional<WeakRef<HTMLSpanElement>>;
                                        };
                                        lock: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        minimize: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        close: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                    };
                                    content: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        slot: {
                                            _ref: Optional<WeakRef<HTMLSlotElement>>;
                                        };
                                    };
                                };
                            };
                        };
                        parent: {
                            _ref: Optional<WeakRef<ParentNode>>;
                        };
                    };
                    /**
                     *  A temporary strong reference to the host node for use in the pointermove handler.
                     */
                    temp_host: Optional<HTMLDivElement>;
                    bounds: {
                        w: number;
                        h: number;
                        x: number;
                        y: number;
                        z: number;
                    };
                    offset: {
                        x: number;
                        xmax: number;
                        y: number;
                        ymax: number;
                    };
                    /**
                     *  @param parent_node node to append to
                     */
                    show(parent_node?: ParentNode): void;
                    hide(): void;
                    /**
                     *  Optimization Note: You must dereference the host node yourself.
                     */
                    update_position(host: HTMLElement, onlyclamp?: boolean): void;
                    is_dragging: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_hidden: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_locked: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_minimized: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    on_pointerdown(event: PointerEvent): void;
                    on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                    on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                }>;
                set Top(panel: Optional<{
                    id: string;
                    storage: {
                        load(): void;
                        save(): void;
                    };
                    nodes: {
                        host: {
                            _ref: Optional<WeakRef<HTMLDivElement>>;
                            shadowroot: {
                                _ref: Optional<WeakRef<ShadowRoot>>;
                                container: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    titlebar: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        title: {
                                            _ref: Optional<WeakRef<HTMLSpanElement>>;
                                        };
                                        lock: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        minimize: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        close: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                    };
                                    content: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        slot: {
                                            _ref: Optional<WeakRef<HTMLSlotElement>>;
                                        };
                                    };
                                };
                            };
                        };
                        parent: {
                            _ref: Optional<WeakRef<ParentNode>>;
                        };
                    };
                    /**
                     *  A temporary strong reference to the host node for use in the pointermove handler.
                     */
                    temp_host: Optional<HTMLDivElement>;
                    bounds: {
                        w: number;
                        h: number;
                        x: number;
                        y: number;
                        z: number;
                    };
                    offset: {
                        x: number;
                        xmax: number;
                        y: number;
                        ymax: number;
                    };
                    /**
                     *  @param parent_node node to append to
                     */
                    show(parent_node?: ParentNode): void;
                    hide(): void;
                    /**
                     *  Optimization Note: You must dereference the host node yourself.
                     */
                    update_position(host: HTMLElement, onlyclamp?: boolean): void;
                    is_dragging: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_hidden: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_locked: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_minimized: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    on_pointerdown(event: PointerEvent): void;
                    on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                    on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                }>);
                Z_Index: {
                    Min: number;
                    Max: number;
                    Next: number;
                };
                Is_Top_Panel(panel: {
                    id: string;
                    storage: {
                        load(): void;
                        save(): void;
                    };
                    nodes: {
                        host: {
                            _ref: Optional<WeakRef<HTMLDivElement>>;
                            shadowroot: {
                                _ref: Optional<WeakRef<ShadowRoot>>;
                                container: {
                                    _ref: Optional<WeakRef<HTMLDivElement>>;
                                    titlebar: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        title: {
                                            _ref: Optional<WeakRef<HTMLSpanElement>>;
                                        };
                                        lock: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        minimize: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                        close: {
                                            _ref: Optional<WeakRef<HTMLButtonElement>>;
                                        };
                                    };
                                    content: {
                                        _ref: Optional<WeakRef<HTMLDivElement>>;
                                        slot: {
                                            _ref: Optional<WeakRef<HTMLSlotElement>>;
                                        };
                                    };
                                };
                            };
                        };
                        parent: {
                            _ref: Optional<WeakRef<ParentNode>>;
                        };
                    };
                    /**
                     *  A temporary strong reference to the host node for use in the pointermove handler.
                     */
                    temp_host: Optional<HTMLDivElement>;
                    bounds: {
                        w: number;
                        h: number;
                        x: number;
                        y: number;
                        z: number;
                    };
                    offset: {
                        x: number;
                        xmax: number;
                        y: number;
                        ymax: number;
                    };
                    /**
                     *  @param parent_node node to append to
                     */
                    show(parent_node?: ParentNode): void;
                    hide(): void;
                    /**
                     *  Optimization Note: You must dereference the host node yourself.
                     */
                    update_position(host: HTMLElement, onlyclamp?: boolean): void;
                    is_dragging: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_hidden: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_locked: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    is_minimized: {
                        callback_set: Set<(value: boolean, unsubscribe: () => void) => void>;
                        value: boolean;
                        set(new_value: boolean): void;
                        subscribe(callback: (value: boolean, unsubscribe: () => void) => void): () => void;
                        toggle(): void;
                    };
                    on_pointerdown(event: PointerEvent): void;
                    on_pointermove: Core.DOM.EventListener<Window & typeof globalThis, "pointermove">;
                    on_pointerup: Core.DOM.EventListener<Window & typeof globalThis, "pointerup">;
                }): void;
            };
        };
        new_local_storage: <T extends object>(unique_id: string, load_callback: (data: Partial<T>) => void, save_callback: () => T) => {
            load(): void;
            save(): void;
        };
        on_location_change: (callback: () => void) => void;
    };
};
//# sourceMappingURL=core.d.ts.map