/** Four threads that move while the reciter does. */
export function Voice({ on }: { on: boolean }) {
  return (
    <span className={`voice ${on ? 'is-on' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
