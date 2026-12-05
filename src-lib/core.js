"use strict";
function not(bool) {
    if (bool === true) {
        return false;
    }
    if (bool === false) {
        return true;
    }
    throw core.debug.new_type_error(TypeError, 0, 'true | false', bool);
}
// if (typeof unsafeWindow !== 'undefined' && window !== unsafeWindow) {
//   console.log('Isolated mode is ACTIVE');
// } else {
//   console.log('Running in page context (NOT isolated)');
// }
// @ts-ignore
var corecache = (typeof unsafeWindow === 'object' ? unsafeWindow.corecache : globalThis.corecache) ?? {};
// @ts-ignore
if (typeof unsafeWindow === 'object') {
    /**
     *  !Warning!: Make sure not to store any GM functionality in the cache!
     */
    // @ts-ignore
    unsafeWindow.corecache = corecache;
}
else {
    globalThis.corecache = corecache;
}
var core = (function () {
    const store = {
        'core.debug': () => core_store_get_or_new(store['core.debug'].name, () => {
            return {
                send_newly_created_debug_errors_to_console_log: false,
            };
        }),
        'core.dom.await_complete_state': () => core_store_get_or_new(store['core.dom.await_complete_state'].name, () => {
            return core_promise_new_deferred();
        }),
        'core.dom.await_interactive_state': () => core_store_get_or_new(store['core.dom.await_interactive_state'].name, () => {
            return core_promise_new_deferred();
        }),
        'core.dom.get_mutation_observer': () => core_store_get_or_new(store['core.dom.get_mutation_observer'].name, () => {
            /** target -> options key -> observer */
            const observer_map = new WeakMap();
            return { observer_map };
        }),
        'core.memory': () => core_store_get_or_new(store['core.memory'].name, () => {
            const counts = {
                component: 0,
                listener: 0,
                observer: 0,
                other: 0,
            };
            /** id -> metadata */
            const metadata_map = new Map();
            /** object -> id */
            const target_weakmap = new WeakMap();
            const subscription_set = new Set();
            const registry = new FinalizationRegistry((id) => {
                const metadata = metadata_map.get(id);
                if (metadata) {
                    counts[metadata.type]--;
                    metadata.deletion_time = performance.now();
                    metadata.options.callback?.();
                    metadata_map.delete(id);
                }
                for (const callback of Array.from(subscription_set)) {
                    callback({ type: 'finalize', data: metadata }, () => {
                        subscription_set.delete(callback);
                    });
                }
            });
            return { counts, metadata_map, next_id: 0, registry, subscription_set, target_weakmap };
        }),
        'core.userscript.register_module': () => core_store_get_or_new(store['core.userscript.register_module'].name, () => {
            const disabled_module_set = new Set();
            const module_controller_map = new Map();
            const web_storage = core_web_new_local_storage(store['core.userscript.register_module'].name, (data) => {
                for (const id of data.disabled ?? []) {
                    disabled_module_set.add(id);
                }
            }, () => {
                return { disabled: Array.from(disabled_module_set) };
            });
            web_storage.load();
            core_web_on_location_change(() => {
                for (const [, controller] of module_controller_map) {
                    UserScript_Module_Controller.Clean_Module(controller);
                    UserScript_Module_Controller.Setup_Module(controller);
                }
            });
            return { disabled_module_set, module_controller_map, web_storage };
        }),
        'core.web.on_location_change': () => core_store_get_or_new(store['core.web.on_location_change'].name, () => {
            const callback_set = new Set();
            const timerid = setInterval(() => {
                const cache = store['core.web.on_location_change']();
                if (cache.href !== window.location.href) {
                    cache.href = window.location.href;
                    for (const callback of Array.from(cache.callback_set)) {
                        callback();
                    }
                }
            }, 500);
            return {
                callback_set,
                href: window.location.href,
                timerid,
            };
        }),
        '$': () => core_store_get_or_new(store['$'].name, () => { }),
    };
    class Dom_Event_Listener {
        $$;
        constructor(target, type, capture = false, passive = false) {
            this.$$ = {
                attached: false,
                capture: capture,
                handler: undefined,
                passive: passive,
                target_ref: new WeakRef(target),
                type: type,
            };
        }
        set_handler(handler) {
            this.detach();
            this.$$.handler = handler;
            return this;
        }
        attach() {
            if (this.$$.handler && this.$$.attached !== true) {
                this.$$.target_ref.deref()?.addEventListener(this.$$.type, this.$$.handler, { capture: this.$$.capture, passive: this.$$.passive });
                this.$$.attached = true;
            }
            return this;
        }
        detach() {
            if (this.$$.handler && this.$$.attached === true) {
                this.$$.target_ref.deref()?.removeEventListener(this.$$.type, this.$$.handler, { capture: this.$$.capture, passive: this.$$.passive });
                this.$$.attached = false;
            }
            return this;
        }
    }
    class Dom_Event_PubSub {
        $$;
        constructor(target, type, capture = false, passive = false) {
            this.$$ = {
                listener: core_dom_new_event_listener(target, type, capture, passive) //
                    .set_handler((event) => {
                    for (const callback of Array.from(this.$$.subscription_set)) {
                        callback(event, () => {
                            this.$$.subscription_set.delete(callback);
                        });
                    }
                }),
                subscription_set: new Set(),
            };
        }
        attach() {
            this.$$.listener.attach();
            return this;
        }
        detach() {
            this.$$.listener.detach();
            return this;
        }
        subscribe(callback) {
            this.$$.subscription_set.add(callback);
            return () => {
                this.$$.subscription_set.delete(callback);
            };
        }
    }
    class Dom_MutationObserver {
        static Get_Observer(target, options) {
            const init = core_dom_validate_mutation_observer_options(options);
            const init_key = JSON.stringify([
                init.attributeFilter, //
                init.attributeOldValue ? 1 : 0,
                init.attributes ? 1 : 0,
                init.characterData ? 1 : 0,
                init.characterDataOldValue ? 1 : 0,
                init.childList ? 1 : 0,
                init.subtree ? 1 : 0,
            ]);
            const init_map = core_map_get_or_new(store['core.dom.get_mutation_observer']().observer_map, target, () => {
                return new Map();
            });
            return core_map_get_or_new(init_map, init_key, () => {
                return new Dom_MutationObserver(target, init);
            });
        }
        $$;
        constructor(target, options) {
            this.$$ = {
                callback_set: new Set(),
                is_connected: false,
                observer: new MutationObserver((mutations) => {
                    for (const callback of Array.from(this.$$.callback_set)) {
                        callback.call(this, mutations, () => {
                            this.unsubscribe(callback);
                        });
                    }
                }),
                options: core_dom_validate_mutation_observer_options(options),
                target: new WeakRef(target),
            };
            core_memory_register('observer', this.$$.observer, { tag: JSON.stringify(this.$$.options) }); // track for memory leaks
        }
        connect() {
            if (this.$$.is_connected !== true) {
                core_utility_deref(this.$$.target, (target) => {
                    this.$$.observer.observe(target, this.$$.options);
                    this.$$.is_connected = true;
                });
            }
            return this;
        }
        disconnect() {
            if (this.$$.is_connected === true) {
                this.$$.observer.disconnect();
                this.$$.is_connected = false;
            }
            return this;
        }
        invoke() {
            core_utility_deref(this.$$.target, (target) => {
                const mock_mutations = core_dom_mock_MutationRecords(target, this.$$.options);
                for (const callback of Array.from(this.$$.callback_set)) {
                    callback.call(this, mock_mutations, () => {
                        this.unsubscribe(callback);
                    });
                }
            });
            return this;
        }
        release() {
            this.$$.callback_set.clear();
            this.disconnect();
            return this;
        }
        subscribe(callback, auto_connect = true) {
            this.$$.callback_set.add(callback);
            if (auto_connect) {
                this.connect();
            }
            return () => {
                this.unsubscribe(callback);
            };
        }
        unsubscribe(callback, auto_disconnect = true) {
            this.$$.callback_set.delete(callback);
            if (auto_disconnect && this.$$.callback_set.size === 0) {
                this.disconnect();
            }
            return this;
        }
    }
    class Oem_Props {
        observer_set = new Set();
        release() {
            for (const observer of this.observer_set) {
                observer.release();
            }
        }
    }
    class Oem_Node_Props {
        callback_set = new Set();
        children;
        element_set = new Set();
        element_weakset = new WeakSet();
        name = '';
        node_constructor;
        node_selector;
        observer_set = new Set();
        oem = {};
        parent;
        path = '';
        constructor(node_selector, node_constructor, children) {
            this.children = children;
            this.node_constructor = node_constructor;
            this.node_selector = node_selector;
        }
        release() {
            for (const observer of this.observer_set) {
                observer.release();
            }
            this.callback_set.clear();
            this.observer_set.clear();
        }
        subscribe(callback) {
            if (not(this.callback_set.has(callback))) {
                this.callback_set.add(callback);
                for (const element of Array.from(this.element_set)) {
                    callback(element, () => {
                        this.callback_set.delete(callback);
                    });
                }
            }
            return () => {
                this.callback_set.delete(callback);
            };
        }
    }
    class UserScript_MetadataBlock {
        next_id = 0;
        property_map = new Map();
        constructor(text) {
            /**
             *  | Flag | Meaning                                                                                   |
             *  | ---- | ----------------------------------------------------------------------------------------- |
             *  | d    | Generate indices for substring matches.                                                   |
             *  | i    | Case-insensitive search.                                                                  |
             *  | m    | Makes ^ and $ match the start and end of each line instead of those of the entire string. |
             *  | s    | Allows . to match newline characters.                                                     |
             */
            const match = text.match(/^\s*\/\/\s*==UserScript==\s*$(?<block>.*)^\s*\/\/\s*==\/UserScript==\s*$/dims);
            if (match?.groups?.['block']) {
                const lines = match.groups['block'].trim().split('\n');
                for (const line of lines) {
                    const match = line.match(/^\s*\/\/\s*(?<key>@\S*)\s*(?<value>.*?)\s*$/dim);
                    if (match?.groups?.['key'] && match?.groups?.['value']) {
                        this.property_map.set(this.next_id, { id: this.next_id, key: match.groups['key'], value: match.groups['value'] });
                        this.next_id++;
                    }
                }
            }
        }
        add(new_key, new_value) {
            const new_property = { id: this.next_id, key: new_key, value: new_value };
            this.property_map.set(this.next_id, new_property);
            this.next_id++;
            return new_property;
        }
        add_missing(key, value) {
            const existing = Array.from(this.property_map.values()).find((p) => key === p.key && value === p.value);
            if (existing) {
                return existing;
            }
            return this.add(key, value);
        }
        delete(id) {
            const property = this.property_map.get(id);
            this.property_map.delete(id);
            return property;
        }
        /**
         *  @param index leave undefined to delete all
         */
        delete_by_key(key, index) {
            const properties = this.get_by_key(key);
            if (index && properties[index]) {
                return this.delete(properties[index].id);
            }
            for (const p of properties) {
                this.delete(p.id);
            }
            return properties;
        }
        get(id) {
            return this.property_map.get(id);
        }
        get_by_key(key) {
            return Array.from(this.property_map.values()).filter((p) => key === p.key);
        }
        set(id, new_value) {
            const property = this.property_map.get(id);
            if (property) {
                property.value = new_value;
            }
            return property;
        }
        /**
         *  @param index [default: `0`]
         */
        set_by_key(key, new_value, index = 0) {
            const property = this.get_by_key(key)[index ?? 0];
            if (property) {
                return this.set(property.id, new_value);
            }
            return property;
        }
        toString() {
            const properties = Array.from(this.property_map.values());
            const max_key_length = properties.reduce((length, { key }) => (key.length > length ? key.length : length), 0);
            const map = new Map();
            for (const p of Array.from(this.property_map.values())) {
                if (map.has(p.key)) {
                    map.get(p.key)?.push(p);
                }
                else {
                    map.set(p.key, [p]);
                }
            }
            const lines = [];
            lines.push('// ==UserScript==');
            for (const ps of Array.from(map.values())) {
                for (const p of ps) {
                    lines.push(`// ${p.key.padEnd(max_key_length, ' ')} ${p.value}`);
                }
            }
            lines.push('// ==/UserScript==');
            return lines.join('\n');
        }
    }
    class UserScript_Module {
        id;
        observer_set = new Set();
        script_set = new Set();
        stylesheet_set = new Set();
        subscription_set = new Set();
        constructor(id) {
            this.id = id;
        }
        add_observer(observer) {
            this.observer_set.add(observer);
        }
        add_script(script) {
            this.script_set.add(script);
        }
        add_stylesheet(stylesheet) {
            this.stylesheet_set.add(stylesheet);
        }
        add_subscription(callback) {
            this.subscription_set.add(callback);
        }
        log(...args) {
            core_console_log(`[Module ${this.id}]:`, ...args);
        }
    }
    class UserScript_Module_Controller {
        static Clean_Module(controller) {
            if (controller.clean) {
                const cache = store['core.userscript.register_module']();
                if (not(cache.disabled_module_set.has(controller.instance.id))) {
                    console['log']('UserScript Module Clean:', controller.instance.id);
                    controller.clean();
                    for (const observer of Array.from(controller.instance.observer_set)) {
                        observer.release();
                    }
                    for (const script of Array.from(controller.instance.script_set)) {
                        script.ref.remove();
                    }
                    for (const stylesheet of Array.from(controller.instance.stylesheet_set)) {
                        stylesheet.ref.remove();
                    }
                    for (const callback of Array.from(controller.instance.subscription_set)) {
                        callback();
                    }
                    controller.instance.script_set.clear();
                    controller.instance.stylesheet_set.clear();
                    controller.instance.subscription_set.clear();
                }
            }
        }
        static Setup_Module(controller) {
            const cache = store['core.userscript.register_module']();
            if (not(cache.disabled_module_set.has(controller.instance.id)) && (controller.match?.() ?? true)) {
                console['log']('UserScript Module Setup:', controller.instance.id);
                controller.clean = controller.setup(controller.instance);
            }
        }
        instance;
        clean;
        match;
        setup;
        constructor(instance, match, setup) {
            this.instance = instance;
            this.match = match;
            this.setup = setup;
        }
    }
    class Utility_PubSub {
        subscription_map = new Map();
        constructor(events) { }
        publish(event) {
            const callback_set = core_map_get_or_new(this.subscription_map, event.type, () => new Set());
            for (const callback of Array.from(callback_set)) {
                callback(event, () => {
                    callback_set.delete(callback);
                });
            }
        }
        subscribe(type, callback) {
            const callback_set = core_map_get_or_new(this.subscription_map, type, () => new Set());
            callback_set.add(callback);
            return () => {
                callback_set.delete(callback);
            };
        }
    }
    class Utility_TaskList {
        tasks = [];
        add(task) {
            this.tasks.push(task);
        }
        async_await_all_settled() {
            return Promise.allSettled(this.tasks);
        }
    }
    class Utility_Toggle {
        callback_set = new Set();
        value;
        constructor(init, callback) {
            this.value = init === true ? true : false;
            if (callback) {
                this.callback_set.add(callback);
            }
        }
        set(new_value) {
            this.value = new_value === true ? true : false;
            for (const callback of Array.from(this.callback_set)) {
                callback(new_value, () => {
                    this.callback_set.delete(callback);
                });
            }
        }
        subscribe(callback) {
            this.callback_set.add(callback);
            return () => {
                this.callback_set.delete(callback);
            };
        }
        toggle() {
            this.set(this.value === false ? true : false);
        }
    }
    const Web_Component_FloatingPanel_CSS = /* CSS */ `
    #container {
      background-color: white;
      /* border-radius: 8px; */
      display: flex;
      /* filter: drop-shadow(black 1px 1px 1px); */
      box-shadow: rgb(200, 200, 200) 0 0 0 2px;
      flex-direction: column;
      font-family: sans-serif;
      font-size: 14px;
      overflow: hidden;
      padding: 2px;
    }

    #titlebar {
      cursor: move;
      display: flex;
      flex-direction: row;
      gap: 1px;
      user-select: none;

      & > button {
        background-color: transparent;
        border: none;
        cursor: pointer;
        font-size: 16px;
        image-rendering: crisp-edges;
        image-rendering: pixelated;
        margin: 0;
        padding: 0;
        background-position: center;
        background-repeat: no-repeat;
        width: 20px;
        height: 20px;
      }

      & > button:hover {
        background-color: #909090;
      }

      & > #title {
        /* color: white; */
        /* text-decoration: underline; */
        margin: 0 16px 0 2px;
      }

      & > #lock {
        background-image: url('./unlocked.svg');
        margin-left: auto;
      }

      & > #minimize {
        background-image: url('./minimize.svg');
      }

      & > #close {
        background-image: url('./close.svg');
      }
    }

    #content {
      margin: 2px;
    }

    .locked {
      & > #titlebar {
        cursor: initial;

        & > #lock {
          background-image: url('./locked.svg');
        }
      }
    }

    .minimized {
      & > #titlebar {
        border-bottom: none;

        & > #minimize {
          background-image: url('./maximize.svg');
        }
      }

      & > #content {
        display: none;
      }
    }
  `;
    const Web_Component_FloatingPanel_HTML = /* HTML */ `
    <style>
      ${Web_Component_FloatingPanel_CSS}
    </style>
    <div id="container">
      <div id="titlebar">
        <span id="title"></span>
        <button id="lock"></button>
        <button id="minimize"></button>
        <button id="close"></button>
      </div>
      <div id="content">
        <slot id="slot"></slot>
      </div>
    </div>
  `;
    class Web_Component_FloatingPanel {
        static Events = core_utility_new_pubsub({
            create: { data: {} },
            attach: { data: {} },
            detach: { data: {} },
        });
        static On_Resize = core_dom_new_event_listener(window, 'resize')
            .set_handler(function () {
            for (const [_, panel] of Array.from(Web_Component_FloatingPanel.Panel_Map)) {
                core_utility_deref([panel.nodes.host._ref], ([host]) => {
                    panel.update_position(host);
                });
            }
        })
            .attach();
        static Normalize_Z_Index() {
            let z_next = Web_Component_FloatingPanel.Z_Index.Min;
            const sorted_panels = Array.from(Web_Component_FloatingPanel.Panel_Map.values()).sort((a, b) => a.bounds.z - b.bounds.z);
            for (const panel of sorted_panels) {
                panel.bounds.z = z_next++;
                core_utility_deref([panel.nodes.host._ref], ([host]) => {
                    host.style.zIndex = panel.bounds.z.toString(10);
                });
                panel.storage.save();
            }
            Web_Component_FloatingPanel.Z_Index.Next = z_next;
        }
        /** unique_id -> panel */
        static Panel_Map = new Map();
        static get Top() {
            let top_panel;
            let top_z = 0;
            for (const [_, panel] of Array.from(Web_Component_FloatingPanel.Panel_Map)) {
                if (panel.bounds.z > top_z) {
                    top_panel = panel;
                    top_z = panel.bounds.z;
                }
            }
            return top_panel;
        }
        static set Top(panel) {
            if (panel && panel.bounds.z !== Web_Component_FloatingPanel.Z_Index.Next - 1) {
                panel.bounds.z = Web_Component_FloatingPanel.Z_Index.Next++;
                if (Web_Component_FloatingPanel.Z_Index.Next > Web_Component_FloatingPanel.Z_Index.Max) {
                    Web_Component_FloatingPanel.Normalize_Z_Index();
                }
                else {
                    core_utility_deref([panel.nodes.host._ref], ([host]) => {
                        host.style.zIndex = panel.bounds.z.toString(10);
                    });
                    panel.storage.save();
                }
            }
        }
        static Z_Index = { Min: 10000, Max: 20000, Next: 10000 };
        static Is_Top_Panel(panel) {
            if (panel.bounds.z === Web_Component_FloatingPanel.Z_Index.Next - 1) {
                panel.bounds.z = Web_Component_FloatingPanel.Z_Index.Next++;
            }
        }
        id;
        storage;
        nodes = {
            host: {
                _ref: undefined,
                shadowroot: {
                    _ref: undefined,
                    container: {
                        _ref: undefined,
                        titlebar: {
                            _ref: undefined,
                            title: {
                                _ref: undefined,
                            },
                            lock: {
                                _ref: undefined,
                            },
                            minimize: {
                                _ref: undefined,
                            },
                            close: {
                                _ref: undefined,
                            },
                        },
                        content: {
                            _ref: undefined,
                            slot: {
                                _ref: undefined,
                            },
                        },
                    },
                },
            },
            parent: {
                _ref: undefined,
            },
        };
        /**
         *  A temporary strong reference to the host node for use in the pointermove handler.
         */
        temp_host;
        bounds = {
            w: 0,
            h: 0,
            x: 0,
            y: 0,
            z: 0,
        };
        offset = {
            x: 0,
            xmax: window.innerWidth,
            y: 0,
            ymax: window.innerHeight,
        };
        /**
         *  @param parent_node node to append to
         */
        constructor(unique_id, parent_node) {
            Web_Component_FloatingPanel.Panel_Map.set(unique_id, this);
            if (Web_Component_FloatingPanel.Panel_Map.size > Web_Component_FloatingPanel.Z_Index.Max - Web_Component_FloatingPanel.Z_Index.Min) {
                Web_Component_FloatingPanel.Z_Index.Max += 1000;
            }
            this.id = unique_id;
            if (parent_node) {
                this.nodes.parent._ref = new WeakRef(parent_node);
            }
            this.storage = core_web_new_local_storage(`component.${Web_Component_FloatingPanel.name}#${this.id}`, (data) => {
                this.is_hidden.value = data.is_hidden ?? false;
                this.is_locked.value = data.is_locked ?? false;
                this.is_minimized.value = data.is_minimized ?? false;
                this.bounds = data.bounds ?? this.bounds;
                Web_Component_FloatingPanel.Z_Index.Next = 1 + Math.max(Web_Component_FloatingPanel.Z_Index.Next, this.bounds.z);
            }, () => {
                return {
                    is_hidden: this.is_hidden.value,
                    is_locked: this.is_locked.value,
                    is_minimized: this.is_minimized.value,
                    bounds: this.bounds,
                };
            });
            this.storage.load();
            Web_Component_FloatingPanel.Events.publish({ data: this, type: 'create' });
            if (not(this.is_hidden.value)) {
                this.show();
            }
        }
        /**
         *  @param parent_node node to append to
         */
        show(parent_node) {
            let create = false;
            if (this.is_hidden.value !== false) {
                create = true;
            }
            if (this.nodes.host._ref?.deref() === undefined) {
                create = true;
            }
            if (create) {
                core_memory_unregister(this.nodes.host._ref?.deref());
                const component = core_dom_new_shadow_component(document.createElement('div'), Web_Component_FloatingPanel_HTML);
                component.onHostGC(() => {
                    this.nodes.host._ref = undefined;
                    this.nodes.host.shadowroot._ref = undefined;
                    this.nodes.host.shadowroot.container._ref = undefined;
                    this.nodes.host.shadowroot.container.content._ref = undefined;
                    this.nodes.host.shadowroot.container.content.slot._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.close._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.lock._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.minimize._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.title._ref = undefined;
                    this.temp_host = undefined;
                    this.on_pointermove.detach();
                    this.on_pointerup.detach();
                });
                // host styles
                {
                    component.host.style.padding = '4px';
                    component.host.style.position = 'fixed';
                    component.host.style.zIndex = this.bounds.z.toString(10);
                }
                // get references
                {
                    this.nodes.host._ref = new WeakRef(component.host);
                    this.nodes.host.shadowroot._ref = new WeakRef(component.root);
                    this.nodes.host.shadowroot.container._ref = new WeakRef(core_object_as(component.root.getElementById('container'), HTMLDivElement));
                    this.nodes.host.shadowroot.container.content._ref = new WeakRef(core_object_as(component.root.getElementById('content'), HTMLDivElement));
                    this.nodes.host.shadowroot.container.content.slot._ref = new WeakRef(core_object_as(component.root.getElementById('slot'), HTMLSlotElement));
                    this.nodes.host.shadowroot.container.titlebar._ref = new WeakRef(core_object_as(component.root.getElementById('titlebar'), HTMLDivElement));
                    this.nodes.host.shadowroot.container.titlebar.close._ref = new WeakRef(core_object_as(component.root.getElementById('close'), HTMLButtonElement));
                    this.nodes.host.shadowroot.container.titlebar.lock._ref = new WeakRef(core_object_as(component.root.getElementById('lock'), HTMLButtonElement));
                    this.nodes.host.shadowroot.container.titlebar.minimize._ref = new WeakRef(core_object_as(component.root.getElementById('minimize'), HTMLButtonElement));
                    this.nodes.host.shadowroot.container.titlebar.title._ref = new WeakRef(core_object_as(component.root.getElementById('title'), HTMLSpanElement));
                }
                core_utility_deref([
                    //
                    this.nodes.host.shadowroot.container._ref,
                    this.nodes.host.shadowroot.container.titlebar.close._ref,
                    this.nodes.host.shadowroot.container.titlebar.lock._ref,
                    this.nodes.host.shadowroot.container.titlebar.minimize._ref,
                ], ([container, close, lock, minimize]) => {
                    container.onpointerdown = (event) => this.on_pointerdown(event);
                    close.onclick = () => this.hide();
                    lock.onclick = () => this.is_locked.toggle();
                    minimize.onclick = () => this.is_minimized.toggle();
                });
                this.is_locked.set(this.is_locked.value);
                this.is_minimized.set(this.is_minimized.value);
                this.update_position(component.host);
            }
            if (parent_node && parent_node !== this.nodes.parent._ref?.deref()) {
                this.nodes.parent._ref = new WeakRef(parent_node);
            }
            core_utility_deref([this.nodes.host._ref, this.nodes.parent._ref], ([host, parent]) => {
                if (parent !== host.parentNode) {
                    parent.appendChild(host);
                    this.is_hidden.set(false);
                    Web_Component_FloatingPanel.Events.publish({ data: this, type: 'attach' });
                }
            });
        }
        hide() {
            if (this.is_hidden.value !== true) {
                this.is_hidden.set(true);
                core_utility_deref([this.nodes.host._ref], ([host]) => {
                    host.remove();
                    this.nodes.host._ref = undefined;
                    this.nodes.host.shadowroot._ref = undefined;
                    this.nodes.host.shadowroot.container._ref = undefined;
                    this.nodes.host.shadowroot.container.content._ref = undefined;
                    this.nodes.host.shadowroot.container.content.slot._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.close._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.lock._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.minimize._ref = undefined;
                    this.nodes.host.shadowroot.container.titlebar.title._ref = undefined;
                    this.temp_host = undefined;
                    this.on_pointermove.detach();
                    this.on_pointerup.detach();
                    Web_Component_FloatingPanel.Events.publish({ data: this, type: 'detach' });
                });
            }
        }
        /**
         *  Optimization Note: You must dereference the host node yourself.
         */
        update_position(host, onlyclamp = false) {
            if (not(onlyclamp)) {
                host.style.transform = `translate3d(0, 0, 0)`;
                const rect = host.getBoundingClientRect();
                this.offset.x = rect.x;
                this.offset.y = rect.y;
                this.bounds.w = rect.width;
                this.bounds.h = rect.height;
            }
            if (this.bounds.x < 0) {
                this.bounds.x = 0;
            }
            else if (this.bounds.x + this.bounds.w > window.innerWidth) {
                this.bounds.x = window.innerWidth - this.bounds.w;
            }
            if (this.bounds.y < 0) {
                this.bounds.y = 0;
            }
            else if (this.bounds.y + this.bounds.h > window.innerHeight) {
                this.bounds.y = window.innerHeight - this.bounds.h;
            }
            host.style.transform = `translate3d(${this.bounds.x - this.offset.x}px, ${this.bounds.y - this.offset.y}px, 0)`;
        }
        is_dragging = core_utility_new_toggle(false, (value) => {
            core_utility_deref([this.nodes.host._ref, this.nodes.host.shadowroot._ref, this.nodes.host.shadowroot.container._ref], ([host, root, container]) => {
                if (value) {
                    document.documentElement.style.cursor = 'move';
                    host.style.userSelect = 'none';
                    container.style.pointerEvents = 'none';
                }
                else {
                    document.documentElement.style.removeProperty('cursor');
                    host.style.removeProperty('user-select');
                    container.style.removeProperty('pointer-events');
                }
            });
        });
        is_hidden = core_utility_new_toggle(false, () => {
            this.storage.save();
        });
        is_locked = core_utility_new_toggle(false, (value) => {
            this.storage.save();
            core_utility_deref([this.nodes.host.shadowroot.container._ref], ([container]) => {
                if (value) {
                    container.classList.add('locked');
                }
                else {
                    container.classList.remove('locked');
                }
            });
        });
        is_minimized = core_utility_new_toggle(false, (value) => {
            this.storage.save();
            core_utility_deref([this.nodes.host.shadowroot.container._ref], ([container]) => {
                if (value) {
                    container.classList.add('minimized');
                }
                else {
                    container.classList.remove('minimized');
                }
            });
        });
        on_pointerdown(event) {
            Web_Component_FloatingPanel.Top = this;
            if (not(this.is_locked.value)) {
                core_utility_deref([
                    //
                    this.nodes.host._ref,
                    this.nodes.host.shadowroot.container.titlebar._ref,
                    this.nodes.host.shadowroot.container.titlebar.title._ref,
                ], ([host, titlebar, title]) => {
                    if (event.target === titlebar || event.target === title) {
                        event.preventDefault();
                        event.stopPropagation();
                        this.is_dragging.set(true);
                        this.on_pointermove.attach();
                        this.on_pointerup.attach();
                        this.temp_host = host;
                        this.update_position(host);
                    }
                });
            }
        }
        on_pointermove = core_dom_new_event_listener(window, 'pointermove', false) //
            .set_handler((event) => {
            event.preventDefault();
            event.stopPropagation();
            if (this.temp_host) {
                this.bounds.x += event.movementX;
                this.bounds.y += event.movementY;
                this.update_position(this.temp_host, true);
            }
        });
        on_pointerup = core_dom_new_event_listener(window, 'pointerup', false) //
            .set_handler((event) => {
            event.preventDefault();
            event.stopPropagation();
            this.is_dragging.set(false);
            this.on_pointermove.detach();
            this.on_pointerup.detach();
            this.temp_host = undefined;
            this.storage.save();
        });
    }
    /**
     *  Returns an object with type `{ index: number; exact: boolean; }`. `index` refers
     *  to the index in `array` where the target being compared inside `compare_function`
     *  would be expected to exist. Whether the target does exist at that index is
     *  determined by the value of `exact`. If `exact` is `true`, then the target exists
     *  at `index`; otherwise, `index` is equivalent to the `start` parameter of
     *  {@link Array.prototype.splice()}. You could use `index` directly for inserting
     *  into the correct position in `array`.
     *  Read more [here](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/splice).
     *
     *  @param array
     *  Array to search. Items in `array` must maintain a total preorder.
     *
     *  @param compare
     *  A function that determines the order of your target item and the current `item`
     *  being compared. The return value should be a negative number if your target item
     *  would come before the current `item` in the array, a positive number if your
     *  target item would come after the current `item` in the array, or `0` if your
     *  target item and the current `item` would occupy the same position in the array.
     *  Note that you can compare `item` to anything you want.
     */
    function core_array_binary_search(array, compare) {
        let start = 0; // inclusive
        let end = array.length; // exclusive
        let index = -1;
        let order = 1;
        while (start < end) {
            // index = core_math_get_midpoint(start, end);
            index = (end - start) % 2 === 0 ? (start + end) / 2 : (start + end - 1) / 2;
            order = compare(array[index], index);
            if (order < 0) {
                end = index;
            }
            else if (order > 0) {
                start = index + 1;
            }
            else {
                break;
            }
        }
        if (order < 0) {
            return { index, exact: false };
        }
        if (order > 0) {
            return { index: index + 1, exact: false };
        }
        return { index, exact: true };
    }
    function* core_array_get_chunks(array, count) {
        if (count > array.length) {
            yield { begin: 0, end: array.length, slice: array.slice() };
        }
        else if (count > 0) {
            let i = count;
            for (; i < array.length; i += count) {
                yield { begin: i - count, end: i, slice: array.slice(i - count, i) };
            }
            yield { begin: i - count, end: array.length, slice: array.slice(i - count) };
        }
        else {
            yield { begin: 0, end: 0, slice: [] };
        }
    }
    function* core_array_get_sliding_window(array, count) {
        if (count > 0) {
            if (count < array.length) {
                let i = count;
                for (; i < array.length; i++) {
                    yield { begin: i - count, end: i, slice: array.slice(i - count, i) };
                }
                yield { begin: i - count, end: array.length, slice: array.slice(i - count) };
            }
            else {
                yield { begin: 0, end: array.length, slice: array.slice() };
            }
        }
    }
    function core_array_split(array, count) {
        return Array.from(core_array_get_chunks(array, count)) //
            .map((chunk) => chunk.slice);
    }
    function core_array_zip(...arrays) {
        const zipped = [];
        const length = Math.max(...arrays.map(({ length }) => length));
        for (let i = 0; i < length; i++) {
            // @ts-ignore
            zipped.push(arrays.map((a) => a[i]));
        }
        return zipped;
    }
    function core_console_error(...args) {
        console['error'](...args);
    }
    function core_console_log(...args) {
        console['log'](...args);
    }
    function core_debug_new_error(prototype_constructor, message, ...args_for_console) {
        const error = new prototype_constructor(message);
        if (store['core.debug']().send_newly_created_debug_errors_to_console_log === true) {
            core_console_error(error);
            core_console_log(...args_for_console);
        }
        return error;
    }
    function core_debug_new_type_error(prototype_constructor, parameter_index, expected, received, ...args_for_console) {
        const error = new prototype_constructor(`Expected parameter[${parameter_index}] to be of type {${expected}}. Received {${received}}.`);
        if (store['core.debug']().send_newly_created_debug_errors_to_console_log === true) {
            core_console_error(error);
            core_console_log(...args_for_console);
        }
        return error;
    }
    /**
     *  Returns a deferred promise that will be resolved when the document enters the
     *  [Document.readyState](https://developer.mozilla.org/en-US/docs/Web/API/Document/readyState)
     *  `complete` state.
     *
     *  AKA: The [Window.load](https://developer.mozilla.org/en-US/docs/Web/API/Window/load_event)
     *  event.
     *
     *  Ready State Order:
     *  - `loading` - the HTML parser is still working
     *  - `interactive` - sub-resources are still loading
     *  - `complete` - the document and all sub-resources have finished loading
     */
    function async_core_dom_await_complete_state() {
        if (core_store_has(store['core.dom.await_complete_state'].name)) {
            return store['core.dom.await_complete_state']().promise;
        }
        const deferred = store['core.dom.await_complete_state']();
        switch (document.readyState) {
            case 'loading':
            case 'interactive':
                document.addEventListener('readystatechange', function self() {
                    switch (document.readyState) {
                        case 'complete':
                            document.removeEventListener('readystatechange', self);
                            deferred.resolve();
                            break;
                    }
                });
                break;
            case 'complete':
                deferred.resolve();
                break;
        }
        return deferred.promise;
    }
    /**
     *  Returns a deferred promise that will be resolved when the document enters the
     *  [Document.readyState](https://developer.mozilla.org/en-US/docs/Web/API/Document/readyState)
     *  `interactive` state.
     *
     *  AKA: The [Document.DOMContentLoaded](https://developer.mozilla.org/en-US/docs/Web/API/Document/DOMContentLoaded_event)
     *  event.
     *
     *  Ready State Order:
     *  - `loading` - the HTML parser is still working
     *  - `interactive` - sub-resources are still loading
     *  - `complete` - the document and all sub-resources have finished loading
     */
    function async_core_dom_await_interactive_state() {
        if (core_store_has(store['core.dom.await_interactive_state'].name)) {
            return store['core.dom.await_interactive_state']().promise;
        }
        const deferred = store['core.dom.await_interactive_state']();
        switch (document.readyState) {
            case 'loading':
                document.addEventListener('readystatechange', function self() {
                    switch (document.readyState) {
                        case 'interactive':
                        case 'complete':
                            document.removeEventListener('readystatechange', self);
                            deferred.resolve();
                            break;
                    }
                });
                break;
            case 'interactive':
            case 'complete':
                deferred.resolve();
                break;
        }
        return deferred.promise;
    }
    /**
     *  Returns a list of all ancestor [Element](https://developer.mozilla.org/en-US/docs/Web/API/Element)s
     *  starting with the direct parent of `node` itself.
     */
    function core_dom_get_ancestor_elements(node) {
        const ancestors = [];
        for (let it = node.parentElement; it; it = it.parentElement) {
            ancestors.push(it);
        }
        return ancestors;
    }
    /**
     *  Returns a list of all ancestor [Node](https://developer.mozilla.org/en-US/docs/Web/API/Node)s
     *  starting with the direct parent of `node` itself.
     */
    function core_dom_get_ancestor_nodes(node) {
        const ancestors = [];
        for (let it = node.parentNode; it; it = it.parentNode) {
            ancestors.push(it);
        }
        return ancestors;
    }
    /**
     *  Returns the closest [Element](https://developer.mozilla.org/en-US/docs/Web/API/Node)
     *  that is a common ancestor between `nodes`.
     */
    function core_dom_get_common_ancestor_element(...nodes) {
        const reverse_ancestor_lists = nodes.map((node) => core_dom_get_ancestor_elements(node).reverse());
        const zipped_lists = core_array_zip(...reverse_ancestor_lists);
        let common_ancestor = undefined;
        outer: for (const list of zipped_lists) {
            let head = list[0];
            for (let i = 1; i < list.length; i++) {
                if (head !== list[i]) {
                    break outer;
                }
            }
            common_ancestor = head;
        }
        return common_ancestor;
    }
    /**
     *  Returns the closest [Node](https://developer.mozilla.org/en-US/docs/Web/API/Node)
     *  that is a common ancestor between `nodes`.
     */
    function core_dom_get_common_ancestor_node(...nodes) {
        const reverse_ancestor_lists = nodes.map((node) => core_dom_get_ancestor_nodes(node).reverse());
        const zipped_lists = core_array_zip(...reverse_ancestor_lists);
        let common_ancestor = undefined;
        outer: for (const list of zipped_lists) {
            let head = list[0];
            for (let i = 1; i < list.length; i++) {
                if (head !== list[i]) {
                    break outer;
                }
            }
            common_ancestor = head;
        }
        return common_ancestor;
    }
    function core_dom_get_or_new_mutation_observer(target, options) {
        return Dom_MutationObserver.Get_Observer(target, options);
    }
    function core_dom_inject_script(text) {
        const ref = document.createElement('script');
        ref.textContent = text;
        document.head.appendChild(ref);
        return { ref };
    }
    function core_dom_inject_stylesheet(text) {
        const ref = document.createElement('style');
        ref.textContent = text;
        document.head.appendChild(ref);
        return { ref };
    }
    /**
     *  To wait for script to completely load, `await` the returned `promise`.
     */
    function core_dom_load_script(url) {
        const ref = document.createElement('script');
        const { promise, reject, resolve } = core_promise_new_deferred();
        ref.onerror = () => {
            reject();
        };
        ref.onload = () => {
            resolve();
        };
        ref.setAttribute('src', url);
        document.head.appendChild(ref);
        return { promise, ref };
    }
    /**
     *  To wait for stylesheet to completely load, `await` the returned `promise`.
     */
    function core_dom_load_stylesheet(url) {
        const ref = document.createElement('link');
        const { promise, reject, resolve } = core_promise_new_deferred();
        ref.onerror = () => {
            reject();
        };
        ref.onload = () => {
            resolve();
        };
        ref.href = url;
        ref.rel = 'stylesheet';
        ref.type = 'text/css';
        document.head.appendChild(ref);
        return { promise, ref };
    }
    function core_dom_mock_MutationRecord(props) {
        return Object.create(MutationRecord.prototype, {
            addedNodes: {
                configurable: true,
                enumerable: true,
                value: core_dom_mock_NodeList(props.addedNodes ?? []),
                writable: false,
            },
            attributeName: {
                configurable: true,
                enumerable: true,
                value: props.attributeName ?? null,
                writable: false,
            },
            attributeNamespace: {
                configurable: true,
                enumerable: true,
                value: props.attributeNamespace ?? null,
                writable: false,
            },
            nextSibling: {
                configurable: true,
                enumerable: true,
                value: props.nextSibling ?? null,
                writable: false,
            },
            oldValue: {
                configurable: true,
                enumerable: true,
                value: props.oldValue ?? null,
                writable: false,
            },
            previousSibling: {
                configurable: true,
                enumerable: true,
                value: props.previousSibling ?? null,
                writable: false,
            },
            removedNodes: {
                configurable: true,
                enumerable: true,
                value: core_dom_mock_NodeList(props.removedNodes ?? []),
                writable: false,
            },
            target: {
                configurable: true,
                enumerable: true,
                value: props.target,
                writable: false,
            },
            type: {
                configurable: true,
                enumerable: true,
                value: props.type,
                writable: false,
            },
        });
    }
    function core_dom_mock_MutationRecords(target, options) {
        const init = core_dom_validate_mutation_observer_options(options);
        const mutations = [];
        if (init.attributes) {
            if (target instanceof Element) {
                if (init.attributeFilter) {
                    const filter_set = new Set(init.attributeFilter);
                    for (const attr of target.attributes) {
                        if (filter_set.has(attr.localName)) {
                            mutations.push(core_dom_mock_MutationRecord({
                                attributeName: attr.localName,
                                attributeNamespace: attr.namespaceURI,
                                target,
                                type: 'attributes',
                            }));
                        }
                    }
                }
                else {
                    for (const attr of target.attributes) {
                        mutations.push(core_dom_mock_MutationRecord({
                            attributeName: attr.localName,
                            attributeNamespace: attr.namespaceURI,
                            target,
                            type: 'attributes',
                        }));
                    }
                }
            }
        }
        if (init.characterData) {
            switch (target.nodeType) {
                case Node.COMMENT_NODE:
                case Node.PROCESSING_INSTRUCTION_NODE:
                case Node.TEXT_NODE:
                    mutations.push(core_dom_mock_MutationRecord({
                        target,
                        type: 'characterData',
                    }));
                    break;
            }
        }
        if (init.childList) {
            mutations.push(core_dom_mock_MutationRecord({
                addedNodes: Array.from(target.childNodes),
                nextSibling: target.lastChild?.nextSibling,
                previousSibling: target.firstChild?.previousSibling,
                target,
                type: 'childList',
            }));
        }
        return mutations;
    }
    function core_dom_mock_NodeList(nodes) {
        return Object.create(NodeList.prototype, {
            item: {
                configurable: true,
                enumerable: false,
                value: function item(index) {
                    return index in nodes ? nodes[index] : null;
                },
                writable: true,
            },
            length: {
                configurable: true,
                enumerable: true,
                get: function length() {
                    return nodes.length;
                },
            },
            ...nodes.reduce((descriptors, value, index) => {
                descriptors[index] = {
                    configurable: true,
                    enumerable: true,
                    value: value,
                    writable: false,
                };
                return descriptors;
            }, {}),
        });
    }
    /**
     *  @param target
     *  The EventTarget to add the listener to.
     *
     *  @param type
     *  A case-sensitive string representing the event type to listen for.
     *
     *  @param capture [default: `false`]
     *  A boolean value indicating that events of this type will be dispatched to
     *  the registered listener before being dispatched to any EventTarget beneath
     *  it in the DOM tree.
     *
     *  @param passive [default: `false`]
     *  A boolean value that, if true, indicates that the function specified by
     *  listener will never call preventDefault(). If a passive listener calls
     *  preventDefault(), nothing will happen and a console warning may be generated.
     *
     *  If this option is not specified, it defaults to false -- except that it
     *  defaults to true for wheel, mousewheel, touchstart, and touchmove events on
     *  Window, Document, Document.documentElement, and Document.body.
     *  See [Using passive listeners](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener#using_passive_listeners)
     *  to learn more.
     */
    function core_dom_new_event_listener(target, type, capture = false, passive = false) {
        return new Dom_Event_Listener(target, type, capture, passive);
    }
    /**
     *  A wrapper around `core.dom.new_event_listener` that adds a publisher subscriber
     *  pattern for ease of use. The listener component's `set` function is primed with a
     *  basic publication handler. When the event is triggered, all callbacks will be
     *  called with the raw event object. Remember to call listener component's attach
     *  and detach functions as needed.
     *
     *  @param target
     *  The EventTarget to add the listener to.
     *
     *  @param type
     *  A case-sensitive string representing the event type to listen for.
     *
     *  @param capture [default: `false`]
     *  A boolean value indicating that events of this type will be dispatched to
     *  the registered listener before being dispatched to any EventTarget beneath
     *  it in the DOM tree.
     *
     *  @param passive [default: `false`]
     *  A boolean value that, if true, indicates that the function specified by
     *  listener will never call preventDefault(). If a passive listener calls
     *  preventDefault(), nothing will happen and a console warning may be generated.
     *
     *  If this option is not specified, it defaults to false -- except that it
     *  defaults to true for wheel, mousewheel, touchstart, and touchmove events on
     *  Window, Document, Document.documentElement, and Document.body.
     *  See [Using passive listeners](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener#using_passive_listeners)
     *  to learn more.
     */
    function core_dom_new_event_pubsub(target, type, capture = false, passive = false) {
        return new Dom_Event_PubSub(target, type, capture, passive);
    }
    function core_dom_new_fragment(html) {
        const fragment = document.createDocumentFragment();
        const dom = new DOMParser().parseFromString(html, 'text/html');
        while (dom.head.childNodes.length > 0) {
            fragment.appendChild(dom.head.childNodes[0]);
        }
        while (dom.body.childNodes.length > 0) {
            fragment.appendChild(dom.body.childNodes[0]);
        }
        return fragment;
    }
    function core_dom_new_shadow_component(host, html) {
        host.attachShadow({ mode: 'open' });
        if (host.shadowRoot) {
            const dom = new DOMParser().parseFromString(html, 'text/html');
            while (dom.head.childNodes.length > 0) {
                host.shadowRoot.appendChild(dom.head.childNodes[0]);
            }
            while (dom.body.childNodes.length > 0) {
                host.shadowRoot.appendChild(dom.body.childNodes[0]);
            }
            const callback_set = new Set();
            core_memory_register('component', host, {
                callback: () => {
                    for (const callback of Array.from(callback_set)) {
                        callback();
                    }
                    callback_set.clear();
                },
                tag: 'Shadow Component',
            });
            return {
                host,
                root: host.shadowRoot,
                /**
                 *  @param callback
                 *  Add a function to be called when the `host` node is garbage collected from
                 *  the page. Garbage collection is unpredictable and will not run if your code
                 *  holds a strong reference to the host element, the shadowRoot, or any of
                 *  their children.
                 */
                onHostGC(callback) {
                    callback_set.add(callback);
                },
            };
        }
        throw core_debug_new_error(Error, 'Failed to create shadow root.', host);
    }
    function core_dom_on_element_created(selector, prototype_constructor, target, callback) {
        const element_weakset = new WeakSet();
        const observer = core_dom_get_or_new_mutation_observer(target, { childList: true, subtree: true });
        observer.subscribe((mutations, unsubscribe) => {
            const target_set = new Set();
            for (const record of mutations) {
                if (record.target instanceof Element) {
                    target_set.add(record.target);
                }
            }
            if (target_set.size > 0) {
                const element_set = new Set();
                for (const target of target_set) {
                    for (const element of target.querySelectorAll(selector)) {
                        if (element instanceof prototype_constructor) {
                            element_set.add(element);
                        }
                    }
                }
                for (const element of element_set) {
                    if (element_weakset.has(element)) {
                        element_set.delete(element);
                    }
                    else {
                        element_weakset.add(element);
                    }
                }
                if (element_set.size > 0) {
                    callback(Array.from(element_set), unsubscribe);
                }
            }
        });
        return observer;
    }
    function core_dom_query_selector(selector, root) {
        if (arguments.length > 1) {
            return root?.querySelector(selector);
        }
        return document.querySelector(selector);
    }
    function core_dom_query_selector_all(selector, root) {
        if (arguments.length > 1) {
            return root ? Array.from(root.querySelectorAll(selector)) : [];
        }
        return Array.from(document.querySelectorAll(selector));
    }
    function core_dom_query_selector_as(selector, prototype_constructor, root) {
        // API inspired by NOOB (https://github.com/NOOB2868)
        if (arguments.length > 2) {
            return core_object_as(root?.querySelector(selector), prototype_constructor);
        }
        return core_object_as(document.querySelector(selector), prototype_constructor);
    }
    function core_dom_query_selector_all_as(selector, prototype_constructor, root) {
        if (arguments.length > 2) {
            return core_dom_query_selector_all(selector, root).filter((node) => node instanceof prototype_constructor);
        }
        return Array.from(document.querySelectorAll(selector)).filter((node) => node instanceof prototype_constructor);
    }
    function core_dom_set_style_property(element, property, value, priority) {
        element?.style.setProperty(property, value, priority);
    }
    function core_dom_validate_mutation_observer_options(options) {
        const init = { ...options };
        /**
         *  attributeFilter
         */
        if (Array.isArray(init.attributeFilter)) {
            if (init.attributeFilter.length === 0) {
                delete init.attributeFilter;
            }
        }
        else {
            delete init.attributeFilter;
        }
        /**
         *  attributeOldValue
         *  - The default value is `false`.
         */
        if (typeof init.attributeOldValue !== 'boolean') {
            delete init.attributeOldValue;
        }
        /**
         *  attributes
         *  - The default value is `true` if either of `attributeFilter` or
         *  `attributeOldValue` is specified, otherwise the default value is `false`.
         */
        if (init.attributeFilter !== undefined || init.attributeOldValue !== undefined) {
            init.attributes = true;
        }
        if (typeof init.attributes !== 'boolean') {
            delete init.attributes;
        }
        /**
         *  characterDataOldValue
         *  - The default value is `false`.
         */
        if (typeof init.characterDataOldValue !== 'boolean') {
            delete init.characterDataOldValue;
        }
        /**
         *  characterData
         *  - The default value is `true` if `characterDataOldValue` is specified, otherwise
         *  the default value is `false`.
         */
        if (init.characterDataOldValue !== undefined) {
            init.characterData = true;
        }
        if (typeof init.characterData !== 'boolean') {
            delete init.characterData;
        }
        /**
         *  childList
         *  - The default value is `false`.
         */
        if (typeof init.childList !== 'boolean') {
            delete init.childList;
        }
        /**
         *  subtree
         *  - The default value is `false`.
         */
        if (typeof init.childList !== 'boolean') {
            delete init.childList;
        }
        return init;
    }
    function core_enum_get_key(enum_instance, value) {
        for (const key in enum_instance) {
            if (enum_instance[key] === value) {
                return key;
            }
        }
    }
    function core_enum_new(keys) {
        const enum_instance = {};
        let i = 0;
        for (const key in keys) {
            enum_instance[key] = i++;
        }
        return Object.freeze(enum_instance);
    }
    /**
     *  On every call, starts or resets a timeout. The callback executes once the timeout
     *  completes an uninterrupted cycle. The callback receives the {@link args} from the
     *  latest call.
     *
     *  @param delay in milliseconds
     */
    function core_function_debounce(callback, delay) {
        let deferred = core_promise_new_deferred();
        let timeout;
        async function wrapper(...args) {
            try {
                await callback(...args);
                deferred.resolve();
            }
            catch (error) {
                deferred.reject(error);
            }
            finally {
                deferred = core_promise_new_deferred();
            }
        }
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => wrapper(...args), delay);
            return deferred.promise;
        };
    }
    /**
     *  Starts a timeout and executes the callback once the timeout completes. The timeout
     *  is not reset on consecutive calls while the timeout is set. The callback receives
     *  the {@link args} from the latest call.
     *
     *  @param delay in milliseconds
     */
    function core_function_throttle(callback, delay) {
        let cached_args = [];
        let cached_deferred = core_promise_new_deferred();
        let timeout;
        async function wrapper() {
            const args = cached_args;
            const deferred = cached_deferred;
            cached_deferred = core_promise_new_deferred();
            timeout = undefined;
            try {
                await callback(...args);
                deferred.resolve();
            }
            catch (error) {
                deferred.reject(error);
            }
        }
        return (...args) => {
            cached_args = args;
            if (timeout === undefined) {
                timeout = setTimeout(() => wrapper(), delay);
            }
            return cached_deferred.promise;
        };
    }
    function core_map_get_or_new(map, key, create) {
        if (not(map.has(key))) {
            map.set(key, create());
        }
        return map.get(key);
    }
    function core_map_use(map, key, callback) {
        if (key) {
            const value = map.get(key);
            if (value) {
                callback(value);
            }
        }
    }
    function core_math_get_midpoint(a, b) {
        return (b - a) % 2 === 0 ? (a + b) / 2 : (a + b - 1) / 2;
    }
    function core_memory_register(type, target, options) {
        const cache = store['core.memory']();
        const metadata = {
            id: cache.next_id,
            type,
            creation_time: performance.now(),
            deletion_time: 0,
            options,
        };
        cache.next_id++;
        cache.counts[type]++;
        cache.metadata_map.set(metadata.id, metadata);
        cache.registry.register(target, metadata.id);
        for (const callback of Array.from(cache.subscription_set)) {
            callback({ type: 'register', data: metadata }, () => {
                cache.subscription_set.delete(callback);
            });
        }
        return metadata;
    }
    function core_memory_subscribe(callback) {
        const cache = store['core.memory']();
        cache.subscription_set.add(callback);
    }
    function core_memory_unregister(target) {
        if (target) {
            const cache = store['core.memory']();
            const id = cache.target_weakmap.get(target);
            if (id) {
                cache.metadata_map.delete(id);
            }
            cache.registry.unregister(target);
        }
    }
    function core_miscellaneous_timestamp_get_distances(timestamps) {
        const distances = [];
        if (timestamps.length > 1) {
            for (const { slice } of core_array_get_sliding_window(timestamps, 2)) {
                const a = slice[0];
                const b = slice[1];
                const c = { h: 0, m: 0, s: 0 };
                if (b.s > a.s) {
                    c.s = b.s - a.s;
                }
                else if (b.s < a.s) {
                    b.m--;
                    c.s = b.s + 60 - a.s;
                }
                if (b.m > a.m) {
                    c.m = b.m - a.m;
                }
                else if (b.m < a.m) {
                    b.h--;
                    c.m = b.m + 60 - a.m;
                }
                if (b.h > a.h) {
                    c.h = b.h - a.h;
                }
                else if (b.h < a.h) {
                    c.h = b.h - a.h;
                }
                distances.push(c);
            }
        }
        return distances;
    }
    function core_miscellaneous_timestamp_parse(_) {
        const timestamps = [];
        for (const timestamp_string of Array.from(arguments).flat(1)) {
            if (typeof timestamp_string === 'string') {
                const parts = timestamp_string.split(':').reverse();
                const s = parts[0] ? Number.parseFloat(parts[0]) : 0;
                const m = parts[1] ? Number.parseFloat(parts[1]) : 0;
                const h = parts[2] ? Number.parseFloat(parts[2]) : 0;
                if (Number.isNaN(s) || Number.isNaN(m) || Number.isNaN(h)) {
                    throw new Error(`invalid timestamp string: "${timestamp_string}"`);
                }
                timestamps.push({ h, m, s });
            }
        }
        return arguments.length === 1 && Array.isArray(arguments[0]) === false ? timestamps[0] : timestamps;
    }
    function core_miscellaneous_timestamp_stringify(_) {
        const timestamp_strings = [];
        for (const timestamp of Array.from(arguments).flat(1)) {
            if (timestamp) {
                timestamp_strings.push(`${timestamp.h.toString().padStart(2, '0')}:${timestamp.m.toString().padStart(2, '0')}:${timestamp.s.toFixed(3).padStart(6, '0')}`);
            }
        }
        return arguments.length === 1 && Array.isArray(arguments[0]) === false ? timestamp_strings[0] : timestamp_strings;
    }
    function core_object_as(target, constructor_or_primitive_type) {
        /**
         *  Note: @overload and @template must not appear inside the same jsdoc comment!
         *  ```
         *  @overload
         *  @template {} T
         *  ```
         *  If @template comes after @overload, the parser will immediately mark that block
         *  as an error. However...
         *  ```
         *  @template {} T
         *  @overload
         *  ```
         *  If @template comes before @overload, this will cause a silent state misalignment
         *  that may break completely unrelated doc comments later in the code base. The
         *  @template declaration must only be used within a doc comment directly attached to
         *  the function signature, otherwise it be left dangling somewhere in the parser's
         *  memory.
         *
         *  Unfortunately, this results in the @overload block to have no type declaration
         *  for any generics used inside that block. I have not found a valid solution, yet.
         *
         *  / **
         *  *  @overload
         *  *  @param {unknown} object
         *  *  @param {T} constructor
         *  *  @returns {InstanceType<T>}
         *  * /
         *
         *  / **
         *  *  @overload
         *  *  @param {unknown} object
         *  *  @param {T} primitive_type
         *  *  @returns {PrimitiveMap[T]}
         *  * /
         *
         *  / **
         *  *  @template {Constructor | keyof PrimitiveMap} T
         *  *  @param {unknown} object
         *  *  @param {T} constructor_or_primitive_type
         *  * /
         */
        switch (typeof constructor_or_primitive_type) {
            case 'function':
                if (target instanceof constructor_or_primitive_type) {
                    return target;
                }
                throw core_debug_new_type_error(TypeError, 0, constructor_or_primitive_type.name, target?.constructor?.name ?? typeof target, target);
            case 'string':
                if (typeof target === constructor_or_primitive_type) {
                    return target;
                }
                throw core_debug_new_type_error(TypeError, 0, constructor_or_primitive_type, target?.constructor?.name ?? typeof target, target);
            default:
                throw core_debug_new_type_error(TypeError, 1, 'constructor | "bigint" | "boolean" | "function" | "null" | "number" | "object" | "string" | "symbol" | "undefined"', typeof constructor_or_primitive_type, target);
        }
    }
    function core_object_has(target, key, constructor_or_primitive_type) {
        if (target && typeof target === 'object') {
            switch (typeof constructor_or_primitive_type) {
                case 'function':
                    if (target[key] instanceof constructor_or_primitive_type) {
                        return true;
                    }
                    break;
                case 'string':
                    if (typeof target[key] === constructor_or_primitive_type) {
                        return true;
                    }
                    break;
            }
        }
        return false;
    }
    function core_object_has_method(target, key) {
        return target && typeof target === 'object' && target[key] && typeof target[key] === 'function';
    }
    /**
     *  Creates an Observable Element Model.
     */
    function core_oem_new(callback) {
        /**
         *  We use `any` in `Core.OEM.Node<any, {}>` because it is a type argument. It does
         *  not function as a constraint here. Even though `T` within `Core.OEM.Node` is
         *  constrained to `Element`, using `Element` here would supply it as an argument,
         *  not constraint, which isn't what we want. The `any` preserves our ambient type
         *  inference.
         */
        const node_tree = callback(core_oem_new_node);
        const oem = {
            $$: new Oem_Props(),
            ...node_tree,
        };
        if (node_tree) {
            // connect name, parent, connect path
            for (const [root_name, root] of Array.from(Object.entries(node_tree))) {
                root.$$.name = root_name;
                root.$$.oem = oem;
                root.$$.path = root_name;
                const stack = [root];
                while (stack.length > 0) {
                    const parent = stack.pop();
                    for (const [child_name, child] of Array.from(Object.entries(parent.$$.children ?? {}))) {
                        child.$$.name = child_name;
                        child.$$.oem = oem;
                        child.$$.parent = parent;
                        child.$$.path = parent.$$.path + '.' + child_name;
                        stack.push(child);
                    }
                }
            }
            // create root observers
            for (const root of Array.from(Object.values(node_tree))) {
                core_oem_setup_observer(root, new WeakRef(document));
            }
        }
        return oem;
    }
    function core_oem_new_node(selector, prototype_constructor, children) {
        /**
         *  Same as before:
         *
         *  We use `any` in `Core.OEM.Node<any, {}>` because it is a type argument. It does
         *  not function as a constraint here. Even though `T` within `Core.OEM.Node` is
         *  constrained to `Element`, using `Element` here would supply it as an argument,
         *  not constraint, which isn't what we want. The `any` preserves our ambient type
         *  inference.
         */
        return {
            $$: new Oem_Node_Props(selector, prototype_constructor, children),
            ...children,
        };
    }
    function core_oem_setup_observer(oe, target_ref) {
        core_utility_deref(target_ref, (target) => {
            const selector = oe.$$.parent ? `& ${oe.$$.node_selector}` : oe.$$.node_selector;
            const observer = core_dom_get_or_new_mutation_observer(target, { childList: true, subtree: true });
            observer.subscribe((mutations) => {
                const target_set = new Set();
                for (const record of mutations) {
                    if (record.target instanceof Element) {
                        target_set.add(record.target);
                    }
                }
                if (target_set.size > 0) {
                    const element_set = new Set();
                    for (const target of Array.from(target_set)) {
                        for (const element of target.querySelectorAll(selector)) {
                            if (element instanceof oe.$$.node_constructor) {
                                element_set.add(element);
                            }
                        }
                    }
                    if (element_set.size > 0) {
                        for (const element of Array.from(element_set)) {
                            if (oe.$$.element_weakset.has(element)) {
                                element_set.delete(element);
                            }
                            else {
                                const ref = new WeakRef(element);
                                oe.$$.element_set.add(ref);
                                oe.$$.element_weakset.add(element);
                                for (const callback of Array.from(oe.$$.callback_set)) {
                                    callback(ref, () => {
                                        oe.$$.callback_set.delete(callback);
                                    });
                                }
                            }
                        }
                        if (element_set.size > 0 && oe.$$.children) {
                            for (const child of Array.from(Object.values(oe.$$.children))) {
                                for (const element of Array.from(element_set)) {
                                    core_oem_setup_observer(child, new WeakRef(element));
                                }
                            }
                        }
                    }
                }
            });
            observer.connect();
            observer.invoke();
            oe.$$.observer_set.add(observer);
            oe.$$.oem.$$.observer_set.add(observer);
        });
    }
    function core_oem_use(oe, callback) {
        callback(oe.$$);
    }
    function core_oem_use_elements(oe, callback) {
        core.utility.deref(Array.from(oe.$$.element_set), (elements) => {
            for (const element of elements) {
                callback(element, oe.$$);
            }
        });
    }
    /**
     *  A promise that can be resolved or rejected outside of the callback used to create
     *  it. In essence, the promise has been deferred.
     */
    function core_promise_new_deferred() {
        const deferred = {};
        deferred.promise = new Promise((resolve, reject) => {
            deferred.resolve = resolve;
            deferred.reject = reject;
        });
        return deferred;
    }
    /**
     *  Deletes `key` and its associated value from the store cache if a property with
     *  the name `key` exists.
     *
     *  @param key
     *  A name (also called a key), which is either a string or a symbol.
     *  (See [property](https://developer.mozilla.org/en-US/docs/Glossary/Property/JavaScript).)
     */
    function core_store_delete(key) {
        delete corecache[key];
    }
    /**
     *  Retrieves and returns the value associated with `key` from the store cache if a
     *  property with the name `key` exists; otherwise, returns `undefined`. Call
     *  {@link cls_core.store.has} first to check if such a property exists.
     *
     *  @template T
     *  Declare the expected type using JSDocs.
     *  @param key
     *  A name (also called a key), which is either a string or a symbol.
     *  (See [property](https://developer.mozilla.org/en-US/docs/Glossary/Property/JavaScript).)
     *  @returns
     *  The retrieved value or `undefined`.
     */
    function core_store_get(key) {
        return corecache[key];
    }
    /**
     *  Creates and stores a key:value pair that associates `key` with the returned value
     *  from `create_value` if a property with the name `key` does not exist in the store
     *  cache; otherwise, retrieves and returns the value associated with `key`.
     *
     *  !Warning! Do not put any references to any GM functionality into the store.
     *
     *  @param key
     *  A name (also called a key), which is either a string or a symbol.
     *  (See [property](https://developer.mozilla.org/en-US/docs/Glossary/Property/JavaScript).)
     *  @param create
     *  A constructor function that creates and returns the value to be stored. It will
     *  only be called if a property with the name `key` does not exist in the store
     *  cache. The returned value can be any JavaScript value.
     *  (See [property](https://developer.mozilla.org/en-US/docs/Glossary/Property/JavaScript).)
     *  @returns
     *  The existing or newly created value.
     */
    function core_store_get_or_new(key, create) {
        if (not(key in corecache)) {
            corecache[key] = create();
        }
        return corecache[key];
    }
    /**
     *  Checks if a property with the name `key` exists in the store cache.
     *
     *  @param key
     *  A name (also called a key), which is either a string or a symbol.
     *  (See [property](https://developer.mozilla.org/en-US/docs/Glossary/Property/JavaScript).)
     */
    function core_store_has(key) {
        return key in corecache;
    }
    /**
     *  Creates and stores a key:value pair that associates `key` with `value` if a
     *  property with the name `key` does not exist in the store cache; otherwise,
     *  overwrites the value associated with `key`.
     *
     *  @param key
     *  A name (also called a key), which is either a string or a symbol.
     *  (See [property](https://developer.mozilla.org/en-US/docs/Glossary/Property/JavaScript).)
     *  @param value
     *  A value, which can be any JavaScript value.
     *  (See [property](https://developer.mozilla.org/en-US/docs/Glossary/Property/JavaScript).)
     */
    function core_store_set(key, value) {
        corecache[key] = value;
    }
    /**
     *  A wrapper around {@link GM_getValue}, {@link GM_setValue}, and {@link GM_listValues}
     *  for ease of use. It works similarly to {@link core.store.get_or_new}.
     *
     *  @param key
     *  The unique name for `value` within this script.
     *
     *  @param create_value
     *  A constructor function that creates and returns the value to be stored. It will
     *  only be called the name `key` has not yet been registered with a call to {@link GM_setValue}.
     *  The returned value must be JSON serializable (string, number, boolean, null, or
     *  an array/object consisting of these types) so for example you can't store DOM
     *  elements or objects with cyclic dependencies.
     *
     *  @returns
     *  The existing or newly created value.
     */
    function core_userscript_GM_getOrCreateValue(key, create_value) {
        if (not(GM_listValues().includes(key))) {
            GM_setValue(key, create_value());
        }
        return GM_getValue(key, undefined);
    }
    /**
     *  @requires {@link GM_xmlhttpRequest}
     */
    async function async_core_userscript_replace_module(script_urls) {
        const cache = store['core.userscript.register_module']();
        const tasklist = core_utility_new_tasklist();
        for (const url of script_urls) {
            const match = url.match(/\/(?<id>[^\/]*)\.user\.js$/);
            core_map_use(cache.module_controller_map, match?.groups?.['id'], (controller) => {
                UserScript_Module_Controller.Clean_Module(controller);
            });
            tasklist.add(new Promise((resolve, reject) => {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url,
                    onload(response) {
                        try {
                            eval(response.responseText);
                            resolve();
                        }
                        catch (error) {
                            console['error']('Failed to execute inner userscript:', error);
                            reject();
                        }
                    },
                    onerror() {
                        console['error']('Failed to load script:', url);
                        reject();
                    },
                });
            }));
        }
        await tasklist.async_await_all_settled();
    }
    /**
     *  @requires {@link GM_xmlhttpRequest}
     */
    async function async_core_userscript_setup_hot_module_replacement(script_urls, reload_interval_ms) {
        await (async function self() {
            await async_core_userscript_replace_module(script_urls);
            setTimeout(() => self(), reload_interval_ms);
        })();
    }
    function core_userscript_parse_metadata(text) {
        return new UserScript_MetadataBlock(text);
    }
    /**
     *  If a module with the same `id` has been previously registered, the `clean`
     *  function associated with it will be called first.
     *
     *  @param args.match
     *  A function whose return value determines when the module should be applied. The
     *  function is called on module registration and whenever window.location changes.
     *  If the returned value is `true`, the `clean` and `setup` functions will be called
     *  in that order.
     *
     *  @param args.setup
     *  The `setup` function mentioned above that returns the `clean` function if needed.
     */
    function core_userscript_register_module(args) {
        const cache = store['core.userscript.register_module']();
        const controller = core_map_get_or_new(cache.module_controller_map, args.id, () => {
            return new UserScript_Module_Controller(new UserScript_Module(args.id), args.match, args.setup);
        });
        UserScript_Module_Controller.Clean_Module(controller);
        // if (not(args.id in cache.scripts)) {
        //   cache.scripts[args.id] = {
        //     disable() {
        //       if (cache.enabled_set.has(args.id)) {
        //         cache.UserScriptModuleManager.Clean(args.id);
        //         cache.enabled_set.delete(args.id);
        //       }
        //     },
        //     enable() {
        //       if (not(cache.enabled_set.has(args.id))) {
        //         cache.enabled_set.add(args.id);
        //         cache.UserScriptModuleManager.Clean(args.id);
        //         cache.UserScriptModuleManager.Setup(args.id);
        //       }
        //     },
        //   };
        // }
        UserScript_Module_Controller.Setup_Module(controller);
        return controller.instance;
    }
    function async_core_utility_sleep(duration_ms) {
        const deferred = core_promise_new_deferred();
        setTimeout(() => deferred.resolve(), duration_ms);
        return deferred.promise;
    }
    function core_utility_deref(refs, callback) {
        if (Array.isArray(refs)) {
            const derefs = refs.map((ref) => ref?.deref());
            if (not(derefs.includes(undefined))) {
                callback(derefs);
            }
        }
        else {
            const deref = refs?.deref();
            if (deref !== undefined) {
                callback(deref);
            }
        }
    }
    function core_utility_new_pubsub(events) {
        return new Utility_PubSub(events);
    }
    function core_utility_new_tasklist() {
        return new Utility_TaskList();
    }
    function core_utility_new_toggle(init, callback) {
        return new Utility_Toggle(init, callback);
    }
    function core_web_new_local_storage(unique_id, load_callback, save_callback) {
        let transacting = false;
        return {
            load() {
                if (not(transacting)) {
                    transacting = true;
                    load_callback(JSON.parse(localStorage.getItem(unique_id) ?? '{}'));
                    transacting = false;
                }
            },
            save() {
                if (not(transacting)) {
                    transacting = true;
                    localStorage.setItem(unique_id, JSON.stringify(save_callback()));
                    transacting = false;
                }
            },
        };
    }
    function core_web_on_location_change(callback) {
        const cache = store['core.web.on_location_change']();
        cache.callback_set.add(callback);
    }
    return {
        array: {
            binary_search: core_array_binary_search,
            get_chunks: core_array_get_chunks,
            get_sliding_window: core_array_get_sliding_window,
            split: core_array_split,
            zip: core_array_zip,
        },
        debug: {
            new_error: core_debug_new_error,
            new_type_error: core_debug_new_type_error,
            settings: store['core.debug'](),
        },
        dom: {
            async_await_complete_state: async_core_dom_await_complete_state,
            async_await_interactive_state: async_core_dom_await_interactive_state,
            get_ancestor_elements: core_dom_get_ancestor_elements,
            get_ancestor_nodes: core_dom_get_ancestor_nodes,
            get_common_ancestor_element: core_dom_get_common_ancestor_element,
            get_common_ancestor_node: core_dom_get_common_ancestor_node,
            get_or_new_mutation_observer: core_dom_get_or_new_mutation_observer,
            inject_script: core_dom_inject_script,
            inject_stylesheet: core_dom_inject_stylesheet,
            load_script: core_dom_load_script,
            load_stylesheet: core_dom_load_stylesheet,
            mock_MutationRecord: core_dom_mock_MutationRecord,
            mock_MutationRecords: core_dom_mock_MutationRecords,
            mock_NodeList: core_dom_mock_NodeList,
            new_event_listener: core_dom_new_event_listener,
            new_event_pubsub: core_dom_new_event_pubsub,
            new_fragment: core_dom_new_fragment,
            new_shadow_component: core_dom_new_shadow_component,
            on_element_created: core_dom_on_element_created,
            query_selector: core_dom_query_selector,
            query_selector_all: core_dom_query_selector_all,
            query_selector_all_as: core_dom_query_selector_all_as,
            set_style_property: core_dom_set_style_property,
            query_selector_as: core_dom_query_selector_as,
            validate_mutation_observer_options: core_dom_validate_mutation_observer_options,
        },
        enum: {
            get_key: core_enum_get_key,
            new: core_enum_new,
        },
        function: {
            debounce: core_function_debounce,
            throttle: core_function_throttle,
        },
        map: {
            get_or_new: core_map_get_or_new,
            use: core_map_use,
        },
        math: {
            get_midpoint: core_math_get_midpoint,
        },
        memory: {
            register: core_memory_register,
            subscribe: core_memory_subscribe,
            unregister: core_memory_unregister,
        },
        miscellaneous: {
            timestamp: {
                get_distances: core_miscellaneous_timestamp_get_distances,
                parse: core_miscellaneous_timestamp_parse,
                stringify: core_miscellaneous_timestamp_stringify,
            },
        },
        object: {
            as: core_object_as,
            has: core_object_has,
            has_method: core_object_has_method,
        },
        oem: {
            new: core_oem_new,
            use: core_oem_use,
            use_elements: core_oem_use_elements,
        },
        promise: {
            new_deferred: core_promise_new_deferred,
        },
        store: {
            delete: core_store_delete,
            get: core_store_get,
            get_or_new: core_store_get_or_new,
            has: core_store_has,
            set: core_store_set,
        },
        userscript: {
            GM_getOrCreateValue: core_userscript_GM_getOrCreateValue,
            async_setup_hot_module_replacement: async_core_userscript_setup_hot_module_replacement,
            parse_metadata: core_userscript_parse_metadata,
            register_module: core_userscript_register_module,
        },
        utility: {
            async_sleep: async_core_utility_sleep,
            deref: core_utility_deref,
            new_pubsub: core_utility_new_pubsub,
            new_tasklist: core_utility_new_tasklist,
            new_toggle: core_utility_new_toggle,
        },
        web: {
            component: {
                FloatingPanel: Web_Component_FloatingPanel,
            },
            new_local_storage: core_web_new_local_storage,
            on_location_change: core_web_on_location_change,
        },
    };
})();
globalThis.core = core;
//# sourceMappingURL=core.js.map