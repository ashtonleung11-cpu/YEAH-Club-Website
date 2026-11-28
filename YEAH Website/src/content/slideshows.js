// Files added here become downloadable presentations without changing the page.
// Keep this folder empty until the club's actual presentations are supplied.
const files = import.meta.glob('../assets/slides/*.{pdf,ppt,pptx,pps,ppsx,odp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const clubSlideshows = Object.entries(files).map(([path, url]) => {
  const filename = path.split('/').pop();
  const extension = filename.split('.').pop();
  const title = filename.slice(0, -(extension.length + 1))
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[\p{P}•‣◦]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Club presentation';
  return {
    filename,
    url,
    title,
    format: extension.toUpperCase(),
  };
}).sort((a, b) => a.title.localeCompare(b.title));
