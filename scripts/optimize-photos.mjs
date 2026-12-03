import sharp from 'sharp';
for (const name of ['cup', 'notebook', 'plant', 'music'])
  await sharp(`public/photos/${name}.jpg`)
    .resize(1200, 1200, { fit: 'inside' })
    .webp({ quality: 82 })
    .toFile(`public/photos/${name}.webp`);
console.log(
  'Optimized editorial photographs. Originals are ignored; retain their source/license manifest.',
);
