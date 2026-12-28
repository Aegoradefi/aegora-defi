// Only the new manual amount fields already designated as integer inputs.
// The existing amount validators remain authoritative, including server checks.
(() => {
  'use strict';
  const snapshots = new WeakMap();
  const digits = /^[0-9]*$/;
  const eligible = el => el?.tagName === 'INPUT' &&
    el.getAttribute('inputmode') === 'numeric' &&
    (el.id === 'amount' || el.id === 'source-amount' ||
      el.matches('[data-plan="paid"],[data-ot="amount"],[data-v="amount"]'));
  const remember = el => snapshots.set(el, {
    value: el.value, start: el.selectionStart, end: el.selectionEnd, direction: el.selectionDirection
  });
  const restore = (el, before) => {
    el.value = before.value;
    if (before.start !== null && before.end !== null) {
      el.setSelectionRange(before.start, before.end, before.direction || 'none');
    }
  };
  const insertion = event => String(event.inputType || '').startsWith('insert');
  const insertedText = event => event.data ?? event.dataTransfer?.getData('text/plain');
  // Report a rejected edit without copying its text or changing the prior
  // value. For rollback, identify the input event still in flight.
  const rejected = (el, input = null) => el.dispatchEvent(new CustomEvent(
    'aegora:whole-input-rejected', {bubbles: true, detail: input}
  ));
  const block = (el, event) => {
    event.preventDefault();
    if (event.defaultPrevented) rejected(el);
  };

  document.addEventListener('focusin', event => {
    if (eligible(event.target)) remember(event.target);
  }, true);
  document.addEventListener('keydown', event => {
    const el = event.target;
    if (!eligible(el)) return;
    remember(el);
    // Preserve navigation, deletion, Ctrl/Meta shortcuts, IME and accessibility keys.
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing &&
        event.key?.length === 1 && !digits.test(event.key)) block(el, event);
  }, true);
  document.addEventListener('beforeinput', event => {
    const el = event.target;
    if (!eligible(el)) return;
    remember(el);
    const text = insertedText(event);
    if (insertion(event) && text != null && !digits.test(text)) block(el, event);
  }, true);
  for (const [type, key] of [['paste','clipboardData'], ['drop','dataTransfer']]) {
    document.addEventListener(type, event => {
      const el = event.target;
      if (!eligible(el)) return;
      remember(el);
      const text = event[key]?.getData('text/plain');
      // Do not turn an invalid pasted amount such as 120.5 into 1205.
      if (text != null && !digits.test(text)) block(el, event);
    }, true);
  }
  document.addEventListener('input', event => {
    const el = event.target;
    if (!eligible(el)) return;
    // Some mobile keyboards send non-cancelable beforeinput or composition events.
    // Restore the exact previous selection/value, never strip characters or round.
    // Programmatic values still pass through the existing validation, including
    // restored fractional order snapshots and decimal withdrawal/earnings fields.
    const before = snapshots.get(el);
    const text = insertedText(event);
    if (event.isTrusted && before && insertion(event) &&
        (text != null ? !digits.test(text) : digits.test(before.value) && !digits.test(el.value))) {
      restore(el, before);
      rejected(el, event);
    }
    remember(el);
  }, true);
})();
