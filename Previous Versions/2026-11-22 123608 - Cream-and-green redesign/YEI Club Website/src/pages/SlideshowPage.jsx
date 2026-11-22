import { Download } from 'lucide-react';
import { PageIntro } from '../components/ui';
import { clubSlideshows } from '../content/slideshows';

export default function SlideshowPage() {
  return <div className="container page">
    <PageIntro title="Club slide show">Presentations from our club discussions.</PageIntro>

    <section className="section" aria-label="Club slideshow downloads">
      {clubSlideshows.length > 0 ? <ul className="download-list">
        {clubSlideshows.map(({ filename, url, title, format }) => <li key={filename}>
          <div><h2>{title}</h2><span>{format}</span></div>
          <a href={url} download={filename} className="button button-secondary" aria-label={`Download ${title}`}><Download size={17} aria-hidden="true" />Download</a>
        </li>)}
      </ul> : <div className="reading-copy">
        <h2>No slides are available yet.</h2>
        <p>Club presentations will appear here as downloads once they are available to share.</p>
      </div>}
    </section>
  </div>;
}
