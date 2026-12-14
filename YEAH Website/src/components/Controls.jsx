export default function Controls() {
  return <>
    <div className="controls-list">
      <div>
        <span className="key-group"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></span>
        <p><strong>Move around town</strong><span>WASD or arrow keys</span></p>
      </div>
      <div>
        <kbd className="key-single">E</kbd>
        <p><strong>Interact near a person, entrance, or sign.</strong></p>
      </div>
      <div>
        <kbd className="key-single">M</kbd>
        <p><strong>Open the map and choose a destination.</strong></p>
      </div>
      <div>
        <kbd className="key-single key-esc">Esc</kbd>
        <p><strong>Close a menu or pause.</strong></p>
      </div>
    </div>
    <p className="touch-controls">Open Guide for the tutorial and monthly missions. On a touchscreen, use the arrows and tap Interact, Map or Pause.</p>
  </>;
}
