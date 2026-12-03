import {
  storageRows,
  colors,
  Configuration,
  Product,
  defaultConfig,
} from "../../../packages/domain";
export default function ProductVisual({
  product,
  configuration,
  dimensions = false,
}: {
  product?: Product;
  configuration?: Configuration;
  dimensions?: boolean;
}) {
  const c = configuration || (product ? defaultConfig(product) : null);
  if (!c) return null;
  const color = colors[c.colorId];
  const w = Math.min(330, c.dimensionsMm.width / 6),
    h = Math.min(250, c.dimensionsMm.height / 7),
    x = (420 - w) / 2,
    y = 290 - h;
  return (
    <svg
      viewBox="0 0 420 340"
      role="img"
      aria-label={`${product?.name || "Rancangan"} ${c.dimensionsMm.width / 10} × ${c.dimensionsMm.height / 10} × ${c.dimensionsMm.depth / 10} cm, warna ${c.colorId}`}
    >
      <ellipse cx="220" cy="300" rx="160" ry="10" fill="#000" opacity=".07" />
      {c.kind === "storage" ? (
        <g>
          <path d={`M${x} ${y}l20 -15h${w}v${h}l-20 15Z`} fill={color} />
          <rect
            x={x + 7}
            y={y + 5}
            width={w - 14}
            height={h - 10}
            fill={c.backPanel ? color : "#e7e3d9"}
          />
          <rect
            x={x + 7}
            y={y + 5}
            width={w - 14}
            height={h - 10}
            fill="#000"
            opacity=".18"
          />
          {Array.from({ length: c.sections + 1 }, (_, i) => (
            <g key={i}>
              <rect
                x={x + (i * w) / c.sections}
                y={y}
                width="6"
                height={h}
                fill={color}
              />
              {i < c.sections && c.compartments[i] !== "open" ? (
                <g>
                  <rect
                    x={x + (i * w) / c.sections + 7}
                    y={y + 6}
                    width={w / c.sections - 9}
                    height={h - 12}
                    fill={color}
                  />
                  <circle
                    cx={x + ((i + 1) * w) / c.sections - 7}
                    cy={y + h / 2}
                    r="2"
                    fill="#302c25"
                  />
                  {c.compartments[i] === "drawer" && (
                    <path
                      d={`M${x + (i * w) / c.sections + 8} ${y + h / 2}h${w / c.sections - 10}`}
                      stroke="#000"
                      opacity=".4"
                    />
                  )}
                </g>
              ) : null}
            </g>
          ))}
          {Array.from({ length: storageRows(c) + 1 }, (_, i) => (
            <rect
              key={i}
              x={x}
              y={y + (i * (h - 5)) / storageRows(c)}
              width={w + 5}
              height="6"
              fill={color}
            />
          ))}
          <path
            d={`M${x} ${y}l20 -15h${w}l-20 15Z`}
            fill="#fff"
            opacity=".17"
          />
          <path
            d={`M${x + w} ${y}l20 -15v${h}l-20 15Z`}
            fill="#000"
            opacity=".2"
          />
          <rect
            x={x + 10}
            y="290"
            width="7"
            height={c.base === "legs" ? 16 : 7}
            fill={color}
          />
          <rect
            x={x + w - 12}
            y="290"
            width="7"
            height={c.base === "legs" ? 16 : 7}
            fill={color}
          />
        </g>
      ) : c.kind === "sofa" ? (
        <g>
          {c.modules.map((m) => (
            <g
              key={m.id}
              transform={`translate(${50 + m.x * 80 + m.y * 12},${150 + m.y * 48})`}
            >
              <rect x="0" y="0" width="81" height="80" rx="14" fill={color} />
              <rect x="0" y="55" width="81" height="55" rx="12" fill={color} />
              <path d="M3 62h75M77 20v65" stroke="#000" opacity=".18" />
              <rect x="8" y="110" width="6" height="12" fill="#574a3a" />
              <rect x="68" y="110" width="6" height="12" fill="#574a3a" />
            </g>
          ))}
        </g>
      ) : c.kind === "sample" ? (
        <g transform="translate(110,85) rotate(-10 100 100)">
          {["#b58352", "#747b4b", "#d9cfb9"].map((f, i) => (
            <rect
              key={f}
              x={i * 25}
              y={i * 12}
              width="150"
              height="180"
              rx="4"
              fill={f}
              stroke="#fff"
            />
          ))}
        </g>
      ) : (
        <g>
          <rect x="55" y="85" width="310" height="180" rx="12" fill="#a54432" />
          <text x="80" y="140" fontSize="25" fill="#fff">
            Lancar Jaya
          </text>
          <text x="80" y="225" fontSize="15" fill="#fff">
            Ruang untuk hadiah.
          </text>
        </g>
      )}
      {dimensions && (
        <g fill="#555" fontSize="12">
          <path d={`M45 318H375M45 312v12M375 312v12`} stroke="#888" />
          <text x="210" y="335" textAnchor="middle">
            {c.dimensionsMm.width / 10} cm
          </text>
          <text x="10" y="70">
            {c.dimensionsMm.height / 10} cm tinggi
          </text>
        </g>
      )}
    </svg>
  );
}
