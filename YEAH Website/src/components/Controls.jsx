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
        <kbd className="key-single key-esc">Esc</kbd>
        <p><strong>Close a menu or pause.</strong></p>
      </div>
    </div>
    <p className="touch-controls">On a touchscreen, use the on-screen arrows and the Interact and Pause buttons.</p>
  </>;
}
