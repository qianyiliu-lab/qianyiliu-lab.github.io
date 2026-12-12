// Render terrain heights (metres) from the USGS 3DEP ImageServer. No hazard scores.
const sharp = require('sharp');
const { terrain } = require('../_data/study_maps.json');
const slope = require('../_data/slope.json');
const renderSlope = process.argv.includes('--slope');
const { width, height, west, south, east, north, step } = terrain;
const url = new URL(terrain.source + '/exportImage');
url.search = new URLSearchParams({
  bbox: [west, south, east, north], bboxSR: 4326, imageSR: 4326, size: [width, height],
  adjustAspectRatio: false, format: 'tiff', pixelType: 'F32', interpolation: 'RSP_BilinearInterpolation',
  renderingRule: JSON.stringify({rasterFunction:'None'}), f: 'image'
});
const clamp = n => Math.min(1,Math.max(0,n));

async function render() {
  const raster = sharp(process.argv.slice(2).find(arg => arg !== '--slope') || await fetch(url).then(r => {
    if (!r.ok) throw new Error('USGS: '+r.status);
    return r.arrayBuffer();
  }));
  const meta = await raster.metadata();
  if (meta.width !== width || meta.height !== height || meta.channels !== 1 || meta.depth !== 'float') {
    throw new Error('Expected one Float32 elevation per grid cell');
  }
  const raw = await raster.toColourspace('b-w').raw({depth:'float'}).toBuffer();
  const z = new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
  const rgb = new Uint8ClampedArray(z.length*3);
  const interval = 50;
  const palette = slope.classes.map(c => Buffer.from(c.color.slice(1), 'hex'));
  for(let i=0; i<z.length; i++) {
    const h = z[i];
    if (!Number.isFinite(h) || h < -10 || h > 900) throw new Error('Unexpected elevation or nodata');
    const x = i%width;
    const gx = (z[x===width-1?i:i+1]-z[x===0?i:i-1])/(2*step);
    const gy = (z[i+width>=z.length?i:i+width]-z[i<width?i:i-width])/(2*step);
    if (renderSlope) {
      // Approximate 12 m spacing. Use one-sided differences at the raster boundary.
      const dx = x===0 || x===width-1 ? 2*gx : gx;
      const dy = i<width || i+width>=z.length ? 2*gy : gy;
      const angle = Math.atan(Math.hypot(dx,dy))*180/Math.PI;
      rgb.set(palette[slope.classes.findLastIndex(c => angle >= c.min)],3*i);
      continue;
    }
    // Northwest illumination and slope-dependent line width keep ridges crisp at small scales.
    const light = (.76*gx+.53*gy+.38)/Math.sqrt(1+gx*gx+gy*gy);
    const shade = .52+.85*clamp(light+.12);
    const t = clamp(h/475);
    const distance = Math.abs((h+interval/2)%interval-interval/2);
    const line = h<5 ? 0 : .62*clamp(1-distance/Math.max(.3,step*Math.hypot(gx,gy)*1.12));
    const tone = shade*(1-line);
    rgb[3*i]   = h<=1 ? 9 : (28+174*t*t)*tone + 204*line;
    rgb[3*i+1] = h<=1 ? 50 : (95+133*t)*tone + 235*line;
    rgb[3*i+2] = h<=1 ? 92 : (156+94*t)*tone + 255*line;
  }
  await sharp(rgb,{raw:{width,height,channels:3}})
    .webp(renderSlope ? {lossless:true,effort:6} : {quality:87,effort:6})
    .toFile('.'+(renderSlope ? slope.src : terrain.src));
}

render().catch(e=>{console.error(e.message);process.exitCode=1;});
