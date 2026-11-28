import { useId } from 'react';

// Original vector artwork. Decorative only: this is not a playable game map.
function Building({ x, y, width = 90, depth = 54, height = 78, color = '#6d8f9e', roof = '#b8d9d0', name, windows = 3 }) {
  const right = width + depth;
  return <g transform={`translate(${x} ${y})`}>
    <polygon points={`0,0 ${width},${width / 2} ${width},${width / 2 + height} 0,${height}`} fill={color} />
    <polygon points={`${width},${width / 2} ${right},${(width - depth) / 2} ${right},${(width - depth) / 2 + height} ${width},${width / 2 + height}`} fill={color} style={{ filter: 'brightness(.7)' }} />
    <polygon points={`0,0 ${depth},${-depth / 2} ${right},${(width - depth) / 2} ${width},${width / 2}`} fill={roof} />
    <path d={`M0 0V7L${width} ${width / 2 + 7}L${right} ${(width - depth) / 2 + 7}V${(width - depth) / 2}`} fill="none" stroke="#111f2d" strokeWidth="3" opacity=".45" />
    {Array.from({ length: windows }, (_, i) => <g key={i} transform={`translate(${12 + i * (width - 18) / windows} ${21 + i * (width - 18) / windows / 2})`}>
      <path d="M0 0l12 6v20l-12-6z" fill="#142b39" />
      <path d="M2 2l8 4v15l-8-4z" fill="#f8d27d" opacity=".9" />
    </g>)}
    {height > 105 && Array.from({ length: windows }, (_, i) => <path key={i} transform={`translate(${12 + i * 25} ${65 + i * 12.5})`} d="M0 0l12 6v23l-12-6z" fill="#91e7d0" opacity=".7" />)}
    <path d={`M${width / 2 - 8} ${height - 28 + width / 4}l20 10v28l-20-10z`} fill="#182a36" />
    {name && <g transform={`translate(${width / 2} ${height - 35}) rotate(26.565)`}>
      <rect x="-35" y="-10" width="70" height="17" rx="2" fill="#112731" />
      <text y="2" textAnchor="middle" fill="#edf7e8" fontFamily="monospace" fontWeight="700" fontSize="9" letterSpacing="1">{name}</text>
    </g>}
  </g>;
}

function Tree({ x, y, scale = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="7" rx="19" ry="9" fill="#102e2d" opacity=".5" />
    <path d="M-3 0v-28h7V2z" fill="#8b7350" />
    <path d="M-25-22L0-64l26 42L0-8z" fill="#27766b" />
    <path d="M0-64v56l26-14z" fill="#1a574f" />
    <path d="M-20-36L0-73l21 37L0-24z" fill="#459580" />
    <path d="M0-73v49l21-12z" fill="#2d7364" />
  </g>;
}

export default function TownIllustration({ className = '', showLabels = true }) {
  const id = useId().replaceAll(':', '');
  return <svg className={`town-art ${className}`} viewBox="0 0 720 550" role="img" aria-label="An original isometric illustration of the future MONEYVERSE town, with a bank, café, stock exchange, trees, and streets.">
    <defs>
      <linearGradient id={`${id}-base`} x2="0" y2="1"><stop stopColor="#29505a" /><stop offset="1" stopColor="#122933" /></linearGradient>
      <radialGradient id={`${id}-glow`}><stop stopColor="#51dfbd" stopOpacity=".2" /><stop offset="1" stopColor="#51dfbd" stopOpacity="0" /></radialGradient>
      <pattern id={`${id}-grid`} width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .5 -1 .5 360 80)"><path d="M40 0H0V40" fill="none" stroke="#487b80" strokeWidth=".65" opacity=".23" /></pattern>
    </defs>
    <ellipse cx="365" cy="315" rx="345" ry="235" fill={`url(#${id}-glow)`} />
    <rect x="10" y="25" width="700" height="510" fill={`url(#${id}-grid)`} />
    <ellipse cx="360" cy="449" rx="275" ry="40" fill="#050b11" opacity=".65" />
    <path d="M43 280L360 441l317-161v29L360 471 43 309z" fill={`url(#${id}-base)`} stroke="#49706a" strokeWidth="1" />
    <path d="M43 280L360 119l317 161L360 441z" fill="#315b50" stroke="#6b9a7c" strokeWidth="1.5" />
    <path d="M286 156L600 318l-57 30L230 185z" fill="#557073" />
    <path d="M124 239l312 161-57 30L67 269z" fill="#557073" />
    <path d="M491 185L184 351l58 30 309-166z" fill="#557073" />
    <g fill="none" stroke="#b2c4b0" strokeWidth="2" strokeDasharray="12 10" opacity=".65"><path d="M264 172l306 160M95 254l311 160M518 202L211 365" /></g>
    <g stroke="#8daa8c" opacity=".35"><path d="M130 282l38-20M171 303l38-20M213 325l38-20M436 271l37-20M479 293l37-20" /></g>
    <path d="M285 142l59-30 123 63-60 31z" fill="#8ca695" />
    <Building x={295} y={103} width={91} depth={67} height={126} color="#7796a0" roof="#b4ceca" name="BANK" />
    <path d="M304 103l49-25 77 39-48 25z" fill="#c9ded6" />
    <path d="M324 101l30-15 52 26-30 16z" fill="#7f9b96" />
    <path d="M345 99l9-5 20 10-9 5z" fill="#f0cc70" />
    <Building x={477} y={171} width={61} depth={44} height={109} color="#326f83" roof="#78b7ba" windows={2} />
    <Building x={476} y={143} width={42} depth={31} height={28} color="#3e8493" roof="#8bd0cb" windows={0} />
    <path d="M499 128V92" stroke="#85b4b6" strokeWidth="3" /><circle cx="499" cy="92" r="3" fill="#6aebc3" />
    <Building x={125} y={209} width={91} depth={57} height={72} color="#b48b69" roof="#dfb674" name="CAFÉ" />
    <path d="M119 212l98 49 63-32v11l-63 32-98-49z" fill="#d66e5d" />
    <g fill="#ffe2a0"><path d="M132 219l12 6v11l-12-6zM158 232l12 6v11l-12-6zM184 245l12 6v11l-12-6zM220 260l12-6v11l-12 6zM245 247l12-6v11l-12 6z" /></g>
    <Building x={378} y={308} width={99} depth={63} height={61} color="#5d7b92" roof="#8ca6b8" name="EXCHANGE" windows={4} />
    <path d="M393 306l48-24 64 32-49 25z" fill="#243d4d" />
    <path d="M406 305l13 1 10-8 13 6 12-12 20 7" stroke="#62e0b0" strokeWidth="4" fill="none" />
    <Building x={227} y={340} width={48} depth={35} height={40} color="#a7a987" roof="#e4d497" windows={2} />
    <path d="M222 338l33-36 56 28-31 36z" fill="#5b95a2" />
    <path d="M255 302l56 28-5 7-51-26z" fill="#86bfbe" />
    <Tree x={91} y={281} scale={.85} /><Tree x={135} y={340} scale={.95} />
    <Tree x={228} y={186} scale={.85} /><Tree x={272} y={160} scale={.65} />
    <Tree x={598} y={290} scale={1} /><Tree x={566} y={346} scale={.75} />
    <Tree x={335} y={412} scale={.68} /><Tree x={630} y={310} scale={.65} />
    <g transform="translate(338 310)"><ellipse cy="16" rx="11" ry="5" fill="#193833" /><path d="M-6 6v13h5v-7h3v7h5V6" fill="#24313e" /><rect x="-7" y="-6" width="15" height="15" rx="3" fill="#e2b85e" /><rect x="-5" y="-16" width="11" height="11" rx="3" fill="#edc6a0" /><path d="M-6-13v-5H6v7H2v-3z" fill="#3f3d45" /><path d="M-9-4v12M10-4v12" stroke="#edc6a0" strokeWidth="4" /></g>
    <g stroke="#bbd5ba" strokeWidth="3"><path d="M292 285v-36l13-7M445 356v-35l13-7M180 321v-34l13-7" /></g>
    <g fill="#f9da8a"><path d="M299 239l9 4-6 4-9-4zM452 311l9 4-6 4-9-4zM187 277l9 4-6 4-9-4z" /></g>
    <g fill="#d7c99c" opacity=".8"><path d="M293 379l13 7-8 4-13-7zM572 272l13 7-8 4-13-7z" /></g>
    {showLabels && <>
      <g transform="translate(336 40)"><rect x="-44" y="-15" width="88" height="27" rx="6" fill="#172b35" stroke="#3c655f" /><circle cx="-27" cy="-1" r="3" fill="#63e7b7" /><text x="-17" y="3" fill="#c1e1d8" fontFamily="monospace" fontSize="10">YOUR TOWN</text><path d="M0 13v17" stroke="#5fa28e" strokeDasharray="3 3" /></g>
      <g transform="translate(545 389)"><rect x="-39" y="-14" width="103" height="28" rx="6" fill="#182b32" stroke="#476455" /><text x="12" y="4" fill="#efcf7e" textAnchor="middle" fontFamily="monospace" fontSize="10">BIG POSSIBILITIES</text></g>
    </>}
    <g fill="#7adac0"><path d="M81 158v12M75 164h12M612 126v10M607 131h10" opacity=".7" /><rect x="182" y="98" width="4" height="4" opacity=".6" /><rect x="610" y="410" width="4" height="4" opacity=".6" /></g>
  </svg>;
}
