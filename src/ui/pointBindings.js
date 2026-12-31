/**
 * Tweakpane point2d / point3d bindings, matching GLOW's inline XY picker.
 * Proxy objects stay in sync with flat x/y/z params.
 */

export function bindPoint3(folder, params, keys, opts, onChange) {
  const proxy = {
    position: {
      x: Number(params[keys.x]) || 0,
      y: Number(params[keys.y]) || 0,
      z: Number(params[keys.z]) || 0,
    },
  };

  const binding = folder.addBinding(proxy, "position", {
    label: opts.label,
    picker: "inline",
    expanded: opts.expanded ?? true,
    x: opts.x,
    y: opts.y,
    z: opts.z,
  });

  binding.on("change", (ev) => {
    params[keys.x] = ev.value.x;
    params[keys.y] = ev.value.y;
    params[keys.z] = ev.value.z;
    onChange?.(ev);
  });

  return {
    binding,
    sync() {
      proxy.position.x = Number(params[keys.x]) || 0;
      proxy.position.y = Number(params[keys.y]) || 0;
      proxy.position.z = Number(params[keys.z]) || 0;
      binding.refresh();
    },
  };
}

export function bindPoint2(folder, params, keys, opts, onChange) {
  const proxy = {
    position: {
      x: Number(params[keys.x]) || 0,
      y: Number(params[keys.y]) || 0,
    },
  };

  const binding = folder.addBinding(proxy, "position", {
    label: opts.label,
    picker: "inline",
    expanded: opts.expanded ?? true,
    x: opts.x,
    y: opts.y,
  });

  binding.on("change", (ev) => {
    params[keys.x] = ev.value.x;
    params[keys.y] = ev.value.y;
    onChange?.(ev);
  });

  return {
    binding,
    sync() {
      proxy.position.x = Number(params[keys.x]) || 0;
      proxy.position.y = Number(params[keys.y]) || 0;
      binding.refresh();
    },
  };
}
