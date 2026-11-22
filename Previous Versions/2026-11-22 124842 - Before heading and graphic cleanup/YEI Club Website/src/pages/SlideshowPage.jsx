import { Download, Presentation } from 'lucide-react';
import { PageIntro } from '../components/ui';
import { clubSlideshows } from '../content/slideshows';

export default function SlideshowPage() {
  return <div className="container slideshow-page">
    <PageIntro label="YEI CLUB RESOURCES" title={<>Club slide show<span className="mint-text">.</span></>}>Presentations from our club discussions.</PageIntro>
    <section className="slideshow-downloads" aria-label="Club slideshow downloads">
      {clubSlideshows.length > 0 ? <ul className="slideshow-download-list">{clubSlideshows.map(({ filename, url, title, format }) => <li key={filename}>
        <Presentation size={27} aria-hidden="true" />
        <div><h2>{title}</h2><span>{format}</span></div>
        <a href={url} download={filename} className="button button-ghost" aria-label={`Download ${title}`}><Download size={18} aria-hidden="true" />Download</a>
      </li>)}</ul> : <div className="author-placeholder"><Presentation size={23} aria-hidden="true" /><div><strong>No slides are available yet.</strong><p>Club presentations will appear here as downloads once they are available to share.</p></div></div>}
    </section>
  </div>;
}
