import { Download, Presentation } from 'lucide-react';
import { PageIntro } from '../components/ui';
import { clubSlideshows } from '../content/slideshows';

export default function SlideshowPage() {
  return <div className="container slideshow-page">
    <PageIntro label="YEAH Club Resources" title="Club slide show">Find student presentations from YEAH meetings here. Use the slides to revisit a topic or start a discussion of your own.</PageIntro>
    <section className="slideshow-downloads" aria-label="Club slideshow downloads">
      {clubSlideshows.length > 0 ? <ul className="slideshow-download-list">{clubSlideshows.map(({ filename, url, title, format }) => <li key={filename}>
        <Presentation size={27} aria-hidden="true" />
        <div><h2>{title}</h2><span>{format}</span></div>
        <a href={url} download={filename} className="button button-ghost" aria-label={`Download slides for ${title}`}><Download size={18} aria-hidden="true" />Download slides</a>
      </li>)}</ul> : <div className="author-placeholder"><Presentation size={23} aria-hidden="true" /><div><strong>Slides coming soon</strong><p>Check back for slides from our club meetings.</p></div></div>}
    </section>
  </div>;
}
