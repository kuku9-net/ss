export function create(obj) {
  const state = {dirty: false};

  const proxy = new Proxy(obj, {
    set(target, key, value) {
      if (target[key] !== value) {
        target[key] = value;
        state.dirty = true;
      }
      return true;
    },
    get(target, key) {
      // `isDirty` で dirty 状態を取得できるようにする
      if (key === 'isDirty') return state.dirty;
      if (key === 'resetDirty') return () => { state.dirty = false; };
      if (key === 'setDirty') return () => { state.dirty = true; };
      if (key === 'toString') {
        return () => JSON.stringify(target, null, 2);
      }
      return target[key];
    }
  });

  return proxy;
}
