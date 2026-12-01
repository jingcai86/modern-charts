type CallbackBindings = () => Record<string, unknown>;

const callbacks = new WeakMap<Function, { source: string; bindings?: CallbackBindings }>();

export function getRememberedGuideCallback(callback: Function) {
  return callbacks.get(callback);
}

export function rememberGuideCallbackSource(
  callback: Function,
  source: string,
  bindings?: CallbackBindings
): void {
  callbacks.set(callback, { source, bindings });
}
