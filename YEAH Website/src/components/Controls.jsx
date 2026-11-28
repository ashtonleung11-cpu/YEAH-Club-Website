export default function Controls() {
  return <div className="controls-list">
    <div>
      <span className="key-group"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></span>
      <p><strong>Move around town</strong><span>Use WASD, the arrow keys, or the on-screen arrows.</span></p>
    </div>
    <div>
      <kbd className="key-single">E</kbd>
      <p><strong>Interact</strong><span>Press E or tap Interact near a person or place.</span></p>
    </div>
    <div>
      <kbd className="key-single key-esc">ESC</kbd>
      <p><strong>Pause or close a menu</strong><span>Press Esc or use the on-screen controls.</span></p>
    </div>
  </div>;
}
