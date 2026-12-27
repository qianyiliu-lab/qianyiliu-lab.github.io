// Build smaller delivery copies, always using the full geographic extent.
const sharp = require('sharp');
const grids = require('../_data/study_maps.json');

(async () => {
  for (const grid of Object.values(grids)) {
    const source = sharp('.' + grid.src);
    const meta = await source.metadata();
    if (meta.width !== grid.width || meta.height !== grid.height) {
      throw Error('Check the grid and scale for ' + grid.src);
    }
    if (grid.preview) {
      await source.clone().resize({width:768}).webp({quality:82, effort:6}).toFile('.' + grid.preview);
    }
    for (const width of [1120, 1680]) {
      const file = '.' + grid.src.replace('.webp', '-' + width + '.webp');
      const info = await source.clone().resize({width}).webp({quality:85, effort:6}).toFile(file);
      if (info.height * grid.width !== info.width * grid.height) throw Error('Aspect ratio changed');
      console.log(file, info.size);
    }
  }
  const profile = await sharp('images/qianyi-liu-profile.jpg')
    .rotate().resize({width:360}).webp({quality:90, effort:6}).toFile('images/qianyi-liu-profile-360.webp');
  console.log('Portrait', profile.size);
})().catch(error=>{ console.error(error.message); process.exitCode=1; });
