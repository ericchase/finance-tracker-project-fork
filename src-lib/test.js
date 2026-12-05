const TEST_SUITE = (function () {
  class CLASS_SUITE {
    static count = 0;

    constructor() {
      this.id = CLASS_SUITE.count++;
    }

    /** @type {string} */
    // @ts-ignore
    name;

    /** @type {Map<Recursive<string, any>, string>} api -> path*/
    api_map = new Map();

    /** @type {Map<any, string>} context -> path*/
    missing_api_map = new Map();

    duration = 0;

    queued = false;

    /** @type {CLASS_TEST[]} */
    test_queue = [];
    test_queue_index = 0;
    test_pass_count = 0;
    test_fail_count = 0;

    assertion_pass_count = 0;
    assertion_fail_count = 0;
  }

  class CLASS_TEST {
    /** @type {string} */
    // @ts-ignore
    name;

    /** @type {() => Optional<PromiseLike<void>>} */
    // @ts-ignore
    callback;

    /** @type {Error} */
    // @ts-ignore
    error;

    /** @type {"pending" | "pass" | "fail"} */
    status = 'pending';

    duration = 0;

    /** @type {{ type: string; fail?: FAIL; }[]} */
    assertion_results = [];
  }

  class FAIL {}
  class FAIL_ASSERT extends FAIL {
    message = 'Received !== Expected';
    /** @type {any} */
    // @ts-ignore
    received;
    /** @type {any} */
    // @ts-ignore
    expected;
  }
  class FAIL_ASSERT_NOT extends FAIL {
    message = 'Received === Unwanted';
    /** @type {any} */
    // @ts-ignore
    received;
    /** @type {any} */
    // @ts-ignore
    unwanted;
  }
  class FAIL_ASSERT_DEEP extends FAIL {
    message = 'Received !== Expected';
    /** @type {{ type: string; differences: string[]; }} */
    // @ts-ignore
    received;
    /** @type {{ type: string; differences: string[]; }} */
    // @ts-ignore
    expected;
  }
  class FAIL_TO_THROW extends FAIL {
    message = 'Did not throw.';
  }
  class FAIL_TO_NOT_THROW extends FAIL {
    message = 'Did throw.';
    /** @type {any} */
    exception;
  }
  class FAIL_CONTAINS extends FAIL {
    /** @type {any[]} */
    // @ts-ignore
    array = [];
    /** @type {any} */
    // @ts-ignore
    item = {};
  }

  /**
   *  @param {CLASS_SUITE} instance
   *  @param {string} type
   */
  function pass_assertion(instance, type) {
    const test = instance.test_queue[instance.test_queue_index];
    instance.assertion_pass_count++;
    test.assertion_results.push({ type: type });
  }

  /**
   *  @template {new (...args: any[]) => any} T
   *  @param {CLASS_SUITE} instance
   *  @param {string} type
   *  @param {T} fail_constructor
   *  @param {Partial<InstanceType<T>>} properties
   */
  function fail_assertion(instance, type, fail_constructor, properties) {
    const test = instance.test_queue[instance.test_queue_index];
    instance.assertion_fail_count++;
    test.assertion_results.push({ type: type, fail: Object.assign(new fail_constructor(), properties) });
    test.status = 'fail';
  }

  /**
   *  @param {CLASS_SUITE} instance
   */
  async function run_test(instance) {
    const starttime = performance.now();
    for (; instance.test_queue_index < instance.test_queue.length; instance.test_queue_index++) {
      const test = instance.test_queue[instance.test_queue_index];
      const starttime = performance.now();
      try {
        await test.callback();
        switch (test.status) {
          case 'pending':
            test.status = 'pass';
          case 'pass':
            instance.test_pass_count++;
            break;
          case 'fail':
            instance.test_fail_count++;
            break;
        }
      } catch (ex) {
        test.status = 'fail';
        instance.test_fail_count++;
        console['error'](`Unexpected Exception During Test (${test.name}):`, ex);
      }
      test.duration = performance.now() - starttime;
    }
    instance.duration += performance.now() - starttime;

    queueMicrotask(() => {
      if (instance.test_queue_index < instance.test_queue.length) {
        queueMicrotask(() => run_test(instance));
      } else {
        console['log']();
        console['log'](`Test Suite (${instance.id}) [${instance.name}]`);
        /** @type {CLASS_TEST[]} */
        let fail_list = [];
        for (let i_test = 0; i_test < instance.test_queue_index; i_test++) {
          const test = instance.test_queue[i_test];
          switch (test.status) {
            case 'pass':
              console['log']('%c✓', 'color: green;', `(${i_test}) ${test.name} [${test.duration}ms]`);
              break;
            case 'fail':
              console['log']('%c✗', 'color: red;', `(${i_test}) ${test.name} [${test.duration}ms]`);
              console['log'](test.error);
              for (let i_result = 0; i_result < test.assertion_results.length; i_result++) {
                const result = test.assertion_results[i_result];
                if (result.fail instanceof FAIL_ASSERT) {
                  console['log']('%cFail', 'color: red;', `[${i_test}:${i_result}] ${result.type} (${result.fail.message})`);
                  console['log']('      - %cReceived', 'color: red;', decorate_value(result.fail.received));
                  console['log']('      - %cExpected', 'color: green;', decorate_value(result.fail.expected));
                } else if (result.fail instanceof FAIL_ASSERT_DEEP) {
                  console['log']('%cFail', 'color: red;', `(${i_test}:${i_result}) ${result.type} (${result.fail.message})`);
                  console['log']('      - %cReceived', 'color: red;', `[${result.fail.received.type}]`);
                  for (const line of result.fail.received.differences) {
                    console['log']('          ', line);
                  }
                  console['log']('      - %cExpected', 'color: green;', `[${result.fail.expected.type}]`);
                  for (const line of result.fail.expected.differences) {
                    console['log']('          ', line);
                  }
                } else if (result.fail instanceof FAIL_ASSERT_NOT) {
                  console['log']('%cFail', 'color: red;', `[${i_test}:${i_result}] ${result.type} (${result.fail.message})`);
                  console['log']('      - %cReceived', 'color: red;', decorate_value(result.fail.received));
                  console['log']('      - %cUnwanted', 'color: green;', decorate_value(result.fail.unwanted));
                } else if (result.fail instanceof FAIL_TO_THROW) {
                  console['log']('%cFail', 'color: red;', `[${i_test}:${i_result}] ${result.type} (${result.fail.message})`);
                } else if (result.fail instanceof FAIL_TO_NOT_THROW) {
                  console['log']('%cFail', 'color: red;', `[${i_test}:${i_result}] ${result.type} (${result.fail.message})`);
                }
              }
              fail_list.push(test);
              break;
          }
        }
        console['log']();
        console['log']('Ran', instance.assertion_pass_count + instance.assertion_fail_count, 'assertions.', `(${instance.assertion_pass_count} pass, ${instance.assertion_fail_count} fail)`);
        console['log']('Ran', instance.test_pass_count + instance.test_fail_count, 'tests.', `[${instance.duration}ms]`);
        console['log']('  %c%d pass', 'color: green;', instance.test_pass_count);
        console['log']('  %c%d fail', 'color: red;', instance.test_fail_count);
        for (let i_test = 0; i_test < instance.test_queue_index; i_test++) {
          const test = instance.test_queue[i_test];
          if (test.status === 'fail') {
            console['log']('    %c✗', 'color: red;', `(${i_test}) ${test.name} [${test.duration}ms]`);
          }
        }
        console['log']();
        if (instance.missing_api_map.size > 0) {
          console['log']('== Broken Public API Contracts ==');
          for (const [context, full_path] of instance.missing_api_map) {
            console['warn'](`"${full_path}" in`, context);
          }
          console['log']('==');
        }
      }
    });
  }

  /**
   *  @param {any} value
   */
  function decorate_value(value) {
    switch (typeof value) {
      case 'string':
        return `"${value}"`;
      case 'number':
        return `${value}`;
      case 'bigint':
        return `BigInt(${value})`;
      default:
        return value;
    }
  }

  /**
   *  @param {Recursive<string, any>} a
   *  @param {Recursive<string, any>} b
   */
  function deep_compare(a, b) {
    /** @type {[string, any][]} */
    const lines = [];
    /** @type {[string, any][]} */
    const diffs = [];
    const anc_a = new Set([a]);
    const anc_b = new Set([b]);
    const paths = [''];
    const key_i = [0];
    const key_s = [Array.from(new Set(Object.keys(a).concat(Object.keys(b))))];
    const obj_a = [a];
    const obj_b = [b];
    let length = 1;
    outer: while (length > 0) {
      const i = length - 1;
      anc_a.add(obj_a[i]);
      anc_b.add(obj_b[i]);
      while (key_i[i] < key_s[i].length) {
        const key = key_s[i][key_i[i]];
        key_i[i]++;
        lines.push([paths[i] + key, obj_a[i][key]]);
        if (obj_a[i][key] !== obj_b[i][key]) {
          if (anc_a.has(obj_a[i][key]) || anc_b.has(obj_b[i][key])) {
            // cycle detected
          } else {
            if (obj_a[i][key] && obj_b[i][key] && typeof obj_a[i][key] === 'object' && typeof obj_b[i][key] === 'object') {
              anc_a.add(obj_a[i][key]);
              anc_b.add(obj_b[i][key]);
              paths.push(paths[i] + key + '.');
              key_i.push(0);
              key_s.push(Array.from(new Set(Object.keys(obj_a[i][key]).concat(Object.keys(obj_b[i][key])))));
              obj_a.push(obj_a[i][key]);
              obj_b.push(obj_b[i][key]);
              length++;
              continue outer;
            } else {
              diffs.push([paths[i] + key, obj_b[i][key]]);
            }
          }
        }
      }
      anc_a.delete(obj_a[i]);
      anc_b.delete(obj_b[i]);
      paths.length--;
      key_i.length--;
      key_s.length--;
      obj_a.length--;
      obj_b.length--;
      length--;
    }
    return { lines, diffs };
  }

  /**
   *  @param {string} [name]
   */
  return function (name) {
    const instance = new CLASS_SUITE();
    instance.name = name ?? '';

    return {
      /**
       *  @param {Recursive<string, any>} api
       *  @param {Recursive<string, any>} [context]
       */
      PUBLIC_API(api, context) {
        const _context = context && typeof context === 'object' ? context : globalThis;
        /**
         *  @param {Recursive<string, any>} root
         *  @param {string} path
         */
        function get(root, path) {
          let current = root;
          const keys = path.split('.');
          if (keys.length > 0) {
            for (let i = 0; i < keys.length; i++) {
              if (current && typeof current === 'object' && keys[i] !== '') {
                current = current[keys[i]];
              } else {
                return;
              }
            }
            return current;
          }
        }
        /**
         *  @param {Optional<Recursive<string, any>>} nested_record
         *  @param {string} path
         */
        function traverse(nested_record, path) {
          if (nested_record && typeof nested_record === 'object') {
            for (const key of Object.keys(nested_record)) {
              const full_path = path ? path + '.' + key : key;
              const real_value = get(nested_record, key);
              if (typeof real_value === 'function') {
                const lookup_value = get(_context, full_path);
                if (lookup_value !== real_value) {
                  instance.missing_api_map.set(_context, full_path);
                }
                instance.api_map.set(real_value, full_path);
              } else {
                traverse(real_value, full_path);
              }
            }
          }
        }
        traverse(api, '');
      },
      /**
       *  @param {any} api_or_title
       *  @param {() => Optional<PromiseLike<void>>} callback
       */
      TEST(api_or_title, callback) {
        const test = new CLASS_TEST();
        switch (typeof api_or_title) {
          case 'function':
            test.name = instance.api_map.get(api_or_title) ?? '<???>';
            break;
          case 'string':
            test.name = api_or_title;
            break;
          default:
            test.name = '<???>';
        }
        test.callback = callback;
        test.error = new Error(`Test Case [${test.name}]`);
        instance.test_queue.push(test);
        if (instance.queued === false) {
          instance.queued = true;
          queueMicrotask(() => run_test(instance));
        }
      },
      /**
       *  @param {unknown} received
       *  @param {unknown} expected
       */
      ASSERT(received, expected) {
        if (received === expected) {
          return pass_assertion(instance, 'ASSERT');
        }
        return fail_assertion(instance, 'ASSERT', FAIL_ASSERT, {
          received,
          expected,
        });
      },
      /**
       *  @param {unknown} received
       *  @param {unknown} unwanted
       */
      ASSERT_NOT(received, unwanted) {
        if (received === unwanted) {
          return fail_assertion(instance, 'ASSERT_NOT', FAIL_ASSERT_NOT, {
            received,
            unwanted,
          });
        }
        return pass_assertion(instance, 'ASSERT_NOT');
      },
      /**
       *  @param {unknown} received
       *  @param {unknown} expected
       */
      ASSERT_DEEP(received, expected) {
        if (received === expected) {
          return pass_assertion(instance, 'ASSERT_DEEP');
        }
        if (received && expected && typeof received === 'object' && typeof expected === 'object') {
          const { lines, diffs } = deep_compare(received, expected);
          if (diffs.length === 0) {
            return pass_assertion(instance, 'ASSERT_DEEP');
          } else {
            return fail_assertion(instance, 'ASSERT_DEEP', FAIL_ASSERT_DEEP, {
              received: {
                type: received?.constructor?.name ?? typeof received,
                differences: lines.map(([path, obj]) => `${path} -> ${decorate_value(obj)}`),
              },
              expected: {
                type: expected?.constructor?.name ?? typeof expected,
                differences: diffs.map(([path, obj]) => `${path} -> ${decorate_value(obj)}`),
              },
            });
          }
        }
        return fail_assertion(instance, 'ASSERT_DEEP', FAIL_ASSERT_DEEP, {
          received: {
            type: received?.constructor?.name ?? typeof received,
            differences: [decorate_value(received)],
          },
          expected: {
            type: expected?.constructor?.name ?? typeof expected,
            differences: [decorate_value(expected)],
          },
        });
      },
      /**
       *  @param {() => void} callback
       */
      TO_THROW(callback) {
        try {
          callback();
          return fail_assertion(instance, 'TO_THROW', FAIL_TO_THROW, {});
        } catch {
          return pass_assertion(instance, 'TO_THROW');
        }
      },
      /**
       *  @param {() => void} callback
       */
      TO_NOT_THROW(callback) {
        try {
          callback();
          return pass_assertion(instance, 'TO_NOT_THROW');
        } catch (ex) {
          return fail_assertion(instance, 'TO_NOT_THROW', FAIL_TO_NOT_THROW, { exception: ex });
        }
      },
      /**
       *  @param {() => Optional<PromiseLike<void>>} callback
       */
      async ASYNC_TO_THROW(callback) {
        try {
          await callback();
          return fail_assertion(instance, 'TO_THROW', FAIL_TO_THROW, {});
        } catch {
          return pass_assertion(instance, 'TO_THROW');
        }
      },
      /**
       *  @param {() => Optional<PromiseLike<void>>} callback
       */
      async ASYNC_TO_NOT_THROW(callback) {
        try {
          await callback();
          return pass_assertion(instance, 'TO_NOT_THROW');
        } catch (ex) {
          return fail_assertion(instance, 'TO_NOT_THROW', FAIL_TO_NOT_THROW, { exception: ex });
        }
      },
    };
  };
})();
